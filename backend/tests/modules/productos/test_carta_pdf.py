"""Composición del PDF de la carta para el cliente (EXT-01), sin dibujar."""

from datetime import date
from decimal import Decimal

from app.modules.productos import carta_pdf
from app.modules.productos.schemas import (
    MenuEjecutivoCartaPublica,
    ProductoCartaPublica,
    SeccionCartaPublica,
)
from app.shared.models import Categoria


def _producto(nombre: str, categoria: Categoria = Categoria.PLATO) -> ProductoCartaPublica:
    return ProductoCartaPublica(
        id=1,
        nombre=nombre,
        categoria=categoria,
        precio=Decimal("12000"),
        descripcion="Con papas",
        etiquetas=["sin TACC"],
        imagen_url=None,
    )


def test_formatear_precio_usa_punto_de_miles_y_coma_decimal() -> None:
    assert carta_pdf.formatear_precio(Decimal("12000")) == "$ 12.000,00"
    assert carta_pdf.formatear_precio(Decimal("1234567.5")) == "$ 1.234.567,50"


def test_componer_conserva_secciones_y_productos_en_orden() -> None:
    secciones = [
        SeccionCartaPublica(id=1, nombre="Entradas", productos=[_producto("Provoleta")]),
        SeccionCartaPublica(id=2, nombre="Postres", productos=[_producto("Flan")]),
    ]

    carta = carta_pdf.componer(secciones, date(2026, 11, 28))

    assert carta.marca == carta_pdf.NOMBRE_RESTAURANTE
    assert carta.leyenda == "Precios vigentes al 28/11/2026"
    assert [s.nombre for s in carta.secciones] == ["Entradas", "Postres"]
    bloque = carta.secciones[0].bloques[0]
    assert bloque.titulo is None
    item = bloque.items[0]
    assert (item.nombre, item.precio, item.descripcion) == ("Provoleta", "$ 12.000,00", "Con papas")
    assert (item.etiquetas, item.precio_anterior, item.notas) == (["sin TACC"], None, [])


def test_componer_separa_menu_del_dia_y_menu_ejecutivo() -> None:
    ejecutivo = MenuEjecutivoCartaPublica(
        id=1,
        nombre="Ejecutivo",
        descripcion="Plato y postre",
        precio_fijo=Decimal("19500"),
        productos=["Milanesa", "Flan"],
    )
    seccion = SeccionCartaPublica(
        id=1,
        nombre="Menús",
        productos=[_producto("Guiso", Categoria.MENU_DEL_DIA)],
        menus_ejecutivos=[ejecutivo],
    )

    carta = carta_pdf.componer([seccion], date(2026, 11, 28))

    bloques = carta.secciones[0].bloques
    assert [b.titulo for b in bloques] == ["Menú del día", "Menú ejecutivo"]
    assert bloques[0].items[0].nombre == "Guiso"
    menu = bloques[1].items[0]
    assert (menu.precio, menu.detalle) == ("$ 19.500,00", "Incluye: Milanesa, Flan")
