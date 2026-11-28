"""Carta pública para el cliente (EXT-01): JSON y PDF sin sesión."""

import pytest
from fastapi.testclient import TestClient

from app.modules.productos import service
from app.shared.models import Categoria, Estado

from .conftest import FabricaProducto, FabricaSeccion

RUTA = "/api/v1/carta/publica"
RUTA_PDF = f"{RUTA}/pdf"


def test_listar_carta_publica_sin_sesion_devuelve_solo_lo_habilitado(
    cliente_sin_sesion: TestClient,
    fabrica_seccion: FabricaSeccion,
    fabrica_producto: FabricaProducto,
) -> None:
    postres = fabrica_seccion("Postres", 2)
    entradas = fabrica_seccion("Entradas", 1)
    baja = fabrica_seccion("Vinos", 3, estado=Estado.DESHABILITADO)
    fabrica_seccion("Sin productos", 4)
    fabrica_producto(postres, "Flan")
    fabrica_producto(postres, "Budín", estado=Estado.DESHABILITADO)
    fabrica_producto(entradas, "Provoleta", categoria=Categoria.PLATO)
    fabrica_producto(baja, "Malbec", categoria=Categoria.BEBIDA)

    respuesta = cliente_sin_sesion.get(RUTA)

    assert respuesta.status_code == 200
    nombres = [(s["nombre"], [p["nombre"] for p in s["productos"]]) for s in respuesta.json()]
    assert nombres == [("Entradas", ["Provoleta"]), ("Postres", ["Flan"])]


def test_listar_carta_publica_no_expone_estados_ni_orden(
    cliente_sin_sesion: TestClient,
    fabrica_seccion: FabricaSeccion,
    fabrica_producto: FabricaProducto,
) -> None:
    fabrica_producto(fabrica_seccion(), "Flan")

    seccion = cliente_sin_sesion.get(RUTA).json()[0]

    assert set(seccion) == {"id", "nombre", "productos", "menus_ejecutivos"}
    assert seccion["productos"][0] == {
        "id": seccion["productos"][0]["id"],
        "nombre": "Flan",
        "categoria": "POSTRE",
        "precio": "1500.00",
        "descripcion": None,
        "etiquetas": [],
        "imagen_url": None,
        "precio_promocional": None,
        "promociones": [],
    }


def test_listar_carta_publica_sin_productos_devuelve_lista_vacia(
    cliente_sin_sesion: TestClient,
) -> None:
    respuesta = cliente_sin_sesion.get(RUTA)

    assert respuesta.status_code == 200
    assert respuesta.json() == []


def test_listar_carta_publica_recorre_todas_las_paginas(
    cliente_sin_sesion: TestClient,
    fabrica_seccion: FabricaSeccion,
    fabrica_producto: FabricaProducto,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(service, "LIMIT_MAXIMO", 2)
    for orden in range(1, 6):
        fabrica_producto(fabrica_seccion(f"Sección {orden}", orden), f"Producto {orden}")

    secciones = cliente_sin_sesion.get(RUTA).json()

    assert [s["nombre"] for s in secciones] == [f"Sección {n}" for n in range(1, 6)]


def test_descargar_carta_publica_pdf_sin_sesion_responde_pdf_adjunto(
    cliente_sin_sesion: TestClient,
    fabrica_seccion: FabricaSeccion,
    fabrica_producto: FabricaProducto,
) -> None:
    fabrica_producto(fabrica_seccion(), "Flan")

    respuesta = cliente_sin_sesion.get(RUTA_PDF)

    assert respuesta.status_code == 200
    assert respuesta.headers["content-type"] == "application/pdf"
    assert respuesta.headers["content-disposition"] == 'attachment; filename="carta.pdf"'
    assert respuesta.content.startswith(b"%PDF-")


def test_descargar_carta_publica_pdf_vacia_tambien_responde_pdf(
    cliente_sin_sesion: TestClient,
) -> None:
    respuesta = cliente_sin_sesion.get(RUTA_PDF)

    assert respuesta.status_code == 200
    assert respuesta.content.startswith(b"%PDF-")
