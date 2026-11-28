"""Comandas que se pueden elegir en «Facturar comanda»: CERRADA sin factura y ABIERTA."""

from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.modules.pagos import service
from app.modules.pagos.models import EstadoFactura, Factura
from app.shared.contratos.comanda import EstadoComanda
from tests.modules.pagos.conftest import FabricaComanda

RUTA = "/api/v1/facturas/comandas-por-facturar"


def _facturar(db: Session, comanda_id: int) -> None:
    db.add(
        Factura(
            comanda_id=comanda_id,
            total=Decimal("7101.00"),
            saldo_pendiente=Decimal("7101.00"),
            estado=EstadoFactura.ADEUDADA,
        )
    )
    db.commit()


def test_listar_comandas_por_facturar_incluye_cerradas_sin_factura_y_abiertas(
    db: Session, fabrica_comanda: FabricaComanda
) -> None:
    abierta = fabrica_comanda(EstadoComanda.ABIERTA)
    cerrada = fabrica_comanda(EstadoComanda.CERRADA)
    facturada = fabrica_comanda(EstadoComanda.CERRADA)
    fabrica_comanda(EstadoComanda.ANULADA)
    _facturar(db, facturada)

    comandas = service.listar_comandas_por_facturar(db)

    assert [(c.comanda_id, c.estado) for c in comandas] == [
        (cerrada, EstadoComanda.CERRADA),
        (abierta, EstadoComanda.ABIERTA),
    ]
    assert comandas[0].total == Decimal("7101.00")
    assert (comandas[0].mesa_numero, comandas[0].sector) == (10, "Salon principal")


def test_listar_comandas_por_facturar_sin_pendientes_devuelve_vacio(
    db: Session, fabrica_comanda: FabricaComanda
) -> None:
    _facturar(db, fabrica_comanda(EstadoComanda.CERRADA))
    fabrica_comanda(EstadoComanda.ANULADA)

    assert service.listar_comandas_por_facturar(db) == []


def test_get_comandas_por_facturar_responde_la_lista_con_numero_de_mesa(
    cliente: TestClient, fabrica_comanda: FabricaComanda
) -> None:
    cerrada = fabrica_comanda(EstadoComanda.CERRADA)

    respuesta = cliente.get(RUTA)

    assert respuesta.status_code == 200
    assert respuesta.json() == [
        {
            "comanda_id": cerrada,
            "estado": "CERRADA",
            "mesa_id": respuesta.json()[0]["mesa_id"],
            "mesa_numero": 10,
            "sector": "Salon principal",
            "total": "7101.00",
        }
    ]


def test_ids_facturadas_devuelve_solo_las_pedidas_que_tienen_factura(
    db: Session, fabrica_comanda: FabricaComanda
) -> None:
    facturada = fabrica_comanda(EstadoComanda.CERRADA)
    sin_factura = fabrica_comanda(EstadoComanda.CERRADA)
    otra_facturada = fabrica_comanda(EstadoComanda.CERRADA)
    _facturar(db, facturada)
    _facturar(db, otra_facturada)

    assert service.ids_facturadas(db, [facturada, sin_factura]) == {facturada}
    assert service.ids_facturadas(db, []) == set()
