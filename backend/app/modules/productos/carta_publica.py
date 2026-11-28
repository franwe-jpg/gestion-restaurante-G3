"""productos: carta pública para el cliente (EXT-01), con menús ejecutivos y promociones.

Vive aparte de `service.py` porque `menus.service` ya importa `productos.service`: importarlo
desde ahí cerraría un ciclo. Solo lee; no usa FastAPI. De menus usa únicamente su `service`.
"""

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from decimal import Decimal
from typing import Protocol

from sqlalchemy.orm import Session

from app.modules.menus import service as menus_service
from app.modules.productos import carta_pdf, reporte, service
from app.modules.productos.schemas import (
    MenuEjecutivoCartaPublica,
    ProductoCarta,
    ProductoCartaPublica,
    PromocionCartaPublica,
    SeccionCarta,
    SeccionCartaPublica,
)
from app.shared.models import Estado
from app.shared.paginacion import LIMIT_MAXIMO, Pagina, ParametrosPaginacion
from app.shared.pdf import renderizar_carta

NXM = "NXM"


class _FiltroHabilitados(ParametrosPaginacion):
    """Misma forma que los filtros de listado de menus: paginación y estado."""

    estado: Estado | None = Estado.HABILITADO


class _ConId(Protocol):
    id: int


class _PromocionListada(Protocol):
    """Forma de lo que devuelve `menus.service.listar_promociones`; no se importa su schema."""

    id: int
    nombre: str
    descripcion: str | None
    tipo: str
    cant_lleva: int | None
    productos: list[_ConId]


@dataclass(frozen=True)
class _Promociones:
    por_id: dict[int, _PromocionListada] = field(default_factory=dict)
    nxm_por_producto: dict[int, list[_PromocionListada]] = field(default_factory=dict)


def ahora() -> datetime:
    """Reloj de la carta; las pruebas lo reemplazan para fijar el momento."""
    return datetime.now(UTC)


def _todas_las_paginas[T](listar: Callable[[_FiltroHabilitados], Pagina[T]]) -> list[T]:
    items: list[T] = []
    while True:
        pagina = listar(_FiltroHabilitados(limit=LIMIT_MAXIMO, offset=len(items)))
        items.extend(pagina.items)
        if not pagina.items or len(items) >= pagina.total:
            return items


def _promociones_habilitadas(db: Session) -> _Promociones:
    promociones = _todas_las_paginas(lambda filtro: menus_service.listar_promociones(db, filtro))
    indice = _Promociones(por_id={promocion.id: promocion for promocion in promociones})
    for promocion in promociones:
        if promocion.tipo == NXM:
            for producto in promocion.productos:
                indice.nxm_por_producto.setdefault(producto.id, []).append(promocion)
    return indice


def _a_promocion(promocion: _PromocionListada) -> PromocionCartaPublica:
    return PromocionCartaPublica(
        nombre=promocion.nombre, descripcion=promocion.descripcion, tipo=str(promocion.tipo)
    )


def _promocion_que_aplica(
    db: Session, producto: ProductoCarta, cantidad: int, momento: datetime
) -> tuple[int, Decimal] | None:
    """Lo mismo que cobraría la comanda: la regla de M2, sin repetirla acá."""
    aplicable = menus_service.promocion_para_linea(
        db,
        producto_id=producto.id,
        menu_ejecutivo_id=None,
        precio_unitario=producto.precio,
        cantidad=cantidad,
        momento=momento,
    )
    return None if aplicable is None else (aplicable.promocion_id, aplicable.descuento)


def _nxm_vigentes(
    db: Session, producto: ProductoCarta, momento: datetime, promociones: _Promociones
) -> list[PromocionCartaPublica]:
    """Una NxM no descuenta con una unidad: se prueba con las unidades que pide llevar.

    Se muestra solo si con esa cantidad la comanda aplicaría justamente esa promoción.
    """
    vigentes = []
    for promocion in promociones.nxm_por_producto.get(producto.id, []):
        aplica = _promocion_que_aplica(db, producto, promocion.cant_lleva or 1, momento)
        if aplica is not None and aplica[0] == promocion.id:
            vigentes.append(_a_promocion(promocion))
    return vigentes


def _a_producto(
    db: Session, producto: ProductoCarta, momento: datetime, promociones: _Promociones
) -> ProductoCartaPublica:
    publico = ProductoCartaPublica.model_validate(producto)
    aplica = _promocion_que_aplica(db, producto, 1, momento)
    if aplica is not None and aplica[0] in promociones.por_id:
        publico.precio_promocional = producto.precio - aplica[1]
        publico.promociones.append(_a_promocion(promociones.por_id[aplica[0]]))
    for promocion in _nxm_vigentes(db, producto, momento, promociones):
        if promocion not in publico.promociones:
            publico.promociones.append(promocion)
    return publico


def _ejecutivos_por_seccion(db: Session) -> dict[int, list[MenuEjecutivoCartaPublica]]:
    """Menús ejecutivos habilitados con los nombres de sus productos habilitados."""
    menus = _todas_las_paginas(lambda filtro: menus_service.listar_menus_ejecutivos(db, filtro))
    por_seccion: dict[int, list[MenuEjecutivoCartaPublica]] = {}
    for menu in menus:
        incluye = [p.nombre for p in menu.productos if p.estado == Estado.HABILITADO]
        publico = MenuEjecutivoCartaPublica(
            id=menu.id,
            nombre=menu.nombre,
            descripcion=menu.descripcion,
            precio_fijo=menu.precio_fijo,
            productos=incluye,
        )
        por_seccion.setdefault(menu.seccion.id, []).append(publico)
    return por_seccion


def listar_carta_publica(db: Session, momento: datetime | None = None) -> list[SeccionCartaPublica]:
    """Secciones habilitadas con productos o menús ejecutivos habilitados, en el orden de carta."""
    momento = momento or ahora()
    promociones = _promociones_habilitadas(db)
    ejecutivos = _ejecutivos_por_seccion(db)
    secciones = []
    for seccion in service.listar_carta_completa(db):
        publica = _a_seccion(db, seccion, momento, promociones, ejecutivos.get(seccion.id, []))
        if publica is not None:
            secciones.append(publica)
    return secciones


def _a_seccion(
    db: Session,
    seccion: SeccionCarta,
    momento: datetime,
    promociones: _Promociones,
    ejecutivos: list[MenuEjecutivoCartaPublica],
) -> SeccionCartaPublica | None:
    if seccion.estado != Estado.HABILITADO:
        return None
    productos = [
        _a_producto(db, producto, momento, promociones)
        for producto in seccion.productos
        if producto.estado == Estado.HABILITADO
    ]
    if not productos and not ejecutivos:
        return None
    return SeccionCartaPublica(
        id=seccion.id, nombre=seccion.nombre, productos=productos, menus_ejecutivos=ejecutivos
    )


def generar_pdf_carta(db: Session, momento: datetime | None = None) -> service.ArchivoPdf:
    """PDF de la carta pública; una carta vacía también se genera, con un aviso."""
    momento = momento or ahora()
    secciones = listar_carta_publica(db, momento)
    vigencia = momento.astimezone(reporte.ZONA_DEL_RESTAURANTE).date()
    documento = carta_pdf.componer(secciones, vigencia)
    return service.ArchivoPdf(contenido=renderizar_carta(documento), nombre="carta.pdf")
