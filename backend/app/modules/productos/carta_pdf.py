"""productos: composición del PDF de la carta para el cliente (EXT-01). No dibuja nada."""

from datetime import date
from decimal import Decimal

from app.modules.productos.schemas import (
    MenuEjecutivoCartaPublica,
    ProductoCartaPublica,
    PromocionCartaPublica,
    SeccionCartaPublica,
)
from app.shared.models import Categoria
from app.shared.pdf import BloqueCartaPdf, CartaPdf, ItemCartaPdf, SeccionCartaPdf

# Nombre del restaurante en la carta pública y su PDF: se cambia solo acá.
NOMBRE_RESTAURANTE = "Fogón del Valle"
TITULO = "Nuestra carta"
AVISO_VACIA = "La carta no tiene productos disponibles por el momento."
TITULO_MENU_DEL_DIA = "Menú del día"
TITULO_MENU_EJECUTIVO = "Menú ejecutivo"


def formatear_precio(precio: Decimal) -> str:
    """`Decimal("12000")` → `"$ 12.000,00"`, como lo muestra la pantalla."""
    texto = f"{precio:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return f"$ {texto}"


def _nota(promocion: PromocionCartaPublica) -> str:
    """Las NxM no cambian el precio unitario: la nota lleva la descripción que las explica."""
    if promocion.tipo == "NXM" and promocion.descripcion:
        return f"{promocion.nombre}: {promocion.descripcion}"
    return f"Promoción: {promocion.nombre}"


def _item(producto: ProductoCartaPublica) -> ItemCartaPdf:
    promocional = producto.precio_promocional
    return ItemCartaPdf(
        nombre=producto.nombre,
        precio=formatear_precio(promocional if promocional is not None else producto.precio),
        precio_anterior=None if promocional is None else formatear_precio(producto.precio),
        descripcion=producto.descripcion,
        etiquetas=list(producto.etiquetas),
        notas=[_nota(promocion) for promocion in producto.promociones],
    )


def _item_ejecutivo(menu: MenuEjecutivoCartaPublica) -> ItemCartaPdf:
    incluye = f"Incluye: {', '.join(menu.productos)}" if menu.productos else None
    return ItemCartaPdf(
        nombre=menu.nombre,
        precio=formatear_precio(menu.precio_fijo),
        descripcion=menu.descripcion,
        detalle=incluye,
    )


def _bloques(seccion: SeccionCartaPublica) -> list[BloqueCartaPdf]:
    """Sin menús, un solo bloque sin título; con menús, «Menú del día» y «Menú ejecutivo»."""
    del_dia = [p for p in seccion.productos if p.categoria == Categoria.MENU_DEL_DIA]
    otros = [p for p in seccion.productos if p.categoria != Categoria.MENU_DEL_DIA]
    bloques = [BloqueCartaPdf(None, [_item(p) for p in otros])] if otros else []
    if del_dia:
        bloques.append(BloqueCartaPdf(TITULO_MENU_DEL_DIA, [_item(p) for p in del_dia]))
    if seccion.menus_ejecutivos:
        ejecutivos = [_item_ejecutivo(menu) for menu in seccion.menus_ejecutivos]
        bloques.append(BloqueCartaPdf(TITULO_MENU_EJECUTIVO, ejecutivos))
    return bloques


def componer(secciones: list[SeccionCartaPublica], vigencia: date) -> CartaPdf:
    """Arma la carta con las mismas secciones, productos y precios que la página pública."""
    return CartaPdf(
        marca=NOMBRE_RESTAURANTE,
        titulo=TITULO,
        leyenda=f"Precios vigentes al {vigencia:%d/%m/%Y}",
        secciones=[
            SeccionCartaPdf(nombre=seccion.nombre, bloques=_bloques(seccion))
            for seccion in secciones
        ],
        aviso_vacia=AVISO_VACIA,
    )
