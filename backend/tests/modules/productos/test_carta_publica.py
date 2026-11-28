"""Carta pública con menús ejecutivos y promociones de M2 (EXT-01), con el reloj fijo."""

from datetime import UTC, date, datetime, time
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.modules.menus import service as menus_service
from app.modules.menus.schemas import MenuEjecutivoCrear, PromocionCrear
from app.modules.productos import carta_pdf, carta_publica
from app.shared.models import Categoria, Estado
from app.shared.pdf import ItemCartaPdf

from .conftest import FabricaProducto, FabricaSeccion

SABADO_21 = datetime(2026, 11, 29, 0, 0, tzinfo=UTC)  # sábado 21:00 en UTC-3
SABADO_11 = datetime(2026, 11, 28, 14, 0, tzinfo=UTC)  # sábado 11:00 en UTC-3


def _promocion(producto_ids: list[int], **cambios: object) -> PromocionCrear:
    base = {
        "nombre": "Sábados de postre",
        "tipo": "PORCENTAJE",
        "descripcion": "20 % en postres",
        "producto_ids": producto_ids,
        "fecha_desde": date(2026, 11, 1),
        "fecha_hasta": date(2026, 11, 30),
        "dias_semana": ["SABADO"],
        "descuento_porcentaje": 20,
    }
    return PromocionCrear.model_validate(base | cambios)


def _nxm(producto_ids: list[int]) -> PromocionCrear:
    return _promocion(
        producto_ids,
        nombre="2x1 en pintas",
        tipo="NXM",
        descripcion="Llevando dos pintas, se paga una",
        descuento_porcentaje=None,
        cant_lleva=2,
        cant_paga=1,
        hora_desde=time(20, 0),
        hora_hasta=time(23, 0),
    )


def _producto_de(secciones: list, nombre: str):
    return next(p for s in secciones for p in s.productos if p.nombre == nombre)


def test_listar_carta_publica_aplica_promocion_porcentaje_vigente(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    flan = fabrica_producto(fabrica_seccion(), "Flan")
    menus_service.crear_promocion(db, _promocion([flan.id]))

    producto = _producto_de(carta_publica.listar_carta_publica(db, SABADO_11), "Flan")

    assert producto.precio == Decimal("1500.00")
    assert producto.precio_promocional == Decimal("1200.00")
    assert [(p.nombre, p.tipo) for p in producto.promociones] == [
        ("Sábados de postre", "PORCENTAJE")
    ]


def test_listar_carta_publica_aplica_precio_fijo(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    flan = fabrica_producto(fabrica_seccion(), "Flan")
    datos = _promocion(
        [flan.id], tipo="PRECIO_FIJO", descuento_porcentaje=None, precio_fijo=Decimal("1000")
    )
    menus_service.crear_promocion(db, datos)

    producto = _producto_de(carta_publica.listar_carta_publica(db, SABADO_11), "Flan")

    assert producto.precio_promocional == Decimal("1000.00")


def test_listar_carta_publica_ignora_promocion_no_vigente(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    flan = fabrica_producto(fabrica_seccion(), "Flan")
    menus_service.crear_promocion(db, _promocion([flan.id], dias_semana=["LUNES"]))

    producto = _producto_de(carta_publica.listar_carta_publica(db, SABADO_11), "Flan")

    assert producto.precio_promocional is None
    assert producto.promociones == []


def test_listar_carta_publica_nxm_vigente_muestra_insignia_sin_cambiar_precio(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    pinta = fabrica_producto(fabrica_seccion("Cervezas"), "Pinta", categoria=Categoria.BEBIDA)
    menus_service.crear_promocion(db, _nxm([pinta.id]))

    de_noche = _producto_de(carta_publica.listar_carta_publica(db, SABADO_21), "Pinta")
    de_dia = _producto_de(carta_publica.listar_carta_publica(db, SABADO_11), "Pinta")

    assert de_noche.precio_promocional is None
    assert [(p.nombre, p.tipo) for p in de_noche.promociones] == [("2x1 en pintas", "NXM")]
    assert de_dia.promociones == []


def test_listar_carta_publica_nxm_y_porcentaje_juntas(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    pinta = fabrica_producto(fabrica_seccion("Cervezas"), "Pinta", categoria=Categoria.BEBIDA)
    menus_service.crear_promocion(db, _nxm([pinta.id]))
    menus_service.crear_promocion(db, _promocion([pinta.id], descuento_porcentaje=10))

    producto = _producto_de(carta_publica.listar_carta_publica(db, SABADO_21), "Pinta")

    assert producto.precio_promocional == Decimal("1350.00")
    assert [p.tipo for p in producto.promociones] == ["PORCENTAJE", "NXM"]


def test_listar_carta_publica_lista_menus_ejecutivos_con_sus_productos(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    platos = fabrica_seccion("Platos", 1)
    menus = fabrica_seccion("Menús", 2)
    milanesa = fabrica_producto(platos, "Milanesa", categoria=Categoria.PLATO)
    flan = fabrica_producto(platos, "Flan")
    datos = MenuEjecutivoCrear(
        nombre="Ejecutivo clásico",
        precio_fijo=Decimal("19500"),
        producto_ids=[milanesa.id, flan.id],
        seccion_id=menus.id,
        descripcion="Plato y postre",
    )
    menus_service.crear_menu_ejecutivo(db, datos)

    secciones = carta_publica.listar_carta_publica(db, SABADO_11)

    assert [s.nombre for s in secciones] == ["Platos", "Menús"]
    solo_ejecutivos = secciones[1]
    assert solo_ejecutivos.productos == []
    menu = solo_ejecutivos.menus_ejecutivos[0]
    assert (menu.nombre, menu.precio_fijo, menu.descripcion) == (
        "Ejecutivo clásico",
        Decimal("19500.00"),
        "Plato y postre",
    )
    assert menu.productos == ["Milanesa", "Flan"]


def test_listar_carta_publica_omite_ejecutivos_dados_de_baja(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    menus = fabrica_seccion("Menús", 2)
    flan = fabrica_producto(fabrica_seccion("Postres", 1), "Flan")
    datos = MenuEjecutivoCrear(
        nombre="Ejecutivo", precio_fijo=Decimal("9000"), producto_ids=[flan.id], seccion_id=menus.id
    )
    creado = menus_service.crear_menu_ejecutivo(db, datos)
    menus_service.dar_de_baja_menu_ejecutivo(db, creado.id)

    secciones = carta_publica.listar_carta_publica(db, SABADO_11)

    assert [s.nombre for s in secciones] == ["Postres"]


def test_listar_carta_publica_usa_el_reloj_si_no_recibe_momento(
    db: Session,
    fabrica_seccion: FabricaSeccion,
    fabrica_producto: FabricaProducto,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    flan = fabrica_producto(fabrica_seccion(), "Flan")
    menus_service.crear_promocion(db, _promocion([flan.id]))
    monkeypatch.setattr(carta_publica, "ahora", lambda: SABADO_11)

    producto = _producto_de(carta_publica.listar_carta_publica(db), "Flan")

    assert producto.precio_promocional == Decimal("1200.00")


def test_generar_pdf_carta_devuelve_el_archivo(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    fabrica_producto(fabrica_seccion(), "Flan", estado=Estado.HABILITADO)

    archivo = carta_publica.generar_pdf_carta(db, SABADO_11)

    assert archivo.nombre == "carta.pdf"
    assert archivo.contenido.startswith(b"%PDF-")


def test_componer_pdf_tacha_el_precio_y_anota_las_promociones(
    db: Session, fabrica_seccion: FabricaSeccion, fabrica_producto: FabricaProducto
) -> None:
    pinta = fabrica_producto(fabrica_seccion("Cervezas"), "Pinta", categoria=Categoria.BEBIDA)
    menus_service.crear_promocion(db, _nxm([pinta.id]))
    menus_service.crear_promocion(db, _promocion([pinta.id], descuento_porcentaje=10))
    secciones = carta_publica.listar_carta_publica(db, SABADO_21)

    carta = carta_pdf.componer(secciones, date(2026, 11, 28))

    assert carta.secciones[0].bloques[0].items == [
        ItemCartaPdf(
            nombre="Pinta",
            precio="$ 1.350,00",
            precio_anterior="$ 1.500,00",
            notas=[
                "Promoción: Sábados de postre",
                "2x1 en pintas: Llevando dos pintas, se paga una",
            ],
        )
    ]
