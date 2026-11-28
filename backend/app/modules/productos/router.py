"""productos: endpoints HTTP. Solo delega al service (D-02)."""

from collections.abc import Callable
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile, status
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from app.database import get_db
from app.modules.productos import carta_publica, imagenes, service
from app.modules.productos.schemas import (
    BebidaCrear,
    BebidaModificar,
    FiltroCarta,
    FiltroProductos,
    FiltroSecciones,
    PlatoCrear,
    PlatoModificar,
    PostreCrear,
    PostreModificar,
    ProductoListado,
    ProductoSalida,
    ReporteProductosMasVendidos,
    SeccionCarta,
    SeccionCartaPublica,
    SeccionCrear,
    SeccionListado,
    SeccionModificar,
    SeccionSalida,
)
from app.shared.paginacion import Pagina
from app.shared.permisos import Permiso
from app.shared.seguridad import requiere

router = APIRouter()

Sesion = Annotated[Session, Depends(get_db)]


def datos_de[T: BaseModel](modelo: type[T]) -> Callable[..., T]:
    """Dependencia que lee la parte `datos` (JSON) de un multipart y la valida con `modelo`.

    Los errores salen como `RequestValidationError` con `loc` bajo `body`, para que el manejador
    de main.py los responda como 422 con `detalle` (B2, B3).
    """

    def dependencia(datos: Annotated[str, Form()]) -> T:
        try:
            return modelo.model_validate_json(datos)
        except ValidationError as error:
            fallas = [
                {**falla, "loc": ("body", *(falla["loc"] or ("datos",)))}
                for falla in error.errors(include_url=False, include_context=False)
            ]
            raise RequestValidationError(fallas) from error

    return dependencia


def leer_imagen(imagen: UploadFile | None) -> bytes | None:
    """Lee a lo sumo 5 MB + 1 byte: el service rechaza lo que supere el tope (protege la RAM)."""
    if imagen is None:
        return None
    return imagen.file.read(imagenes.TAMANO_MAXIMO_BYTES + 1)


@router.post(
    "/platos", status_code=status.HTTP_201_CREATED, dependencies=[requiere(Permiso.CARTA_GESTIONAR)]
)
def crear_plato(
    datos: Annotated[PlatoCrear, Depends(datos_de(PlatoCrear))],
    db: Sesion,
    imagen: Annotated[UploadFile | None, File()] = None,
) -> ProductoSalida:
    return service.crear_producto(db, datos, leer_imagen(imagen))


@router.get("/platos/{producto_id}", dependencies=[requiere(Permiso.CARTA_VER)])
def consultar_plato(producto_id: int, db: Sesion) -> ProductoSalida:
    return service.obtener_producto(db, PlatoCrear.CATEGORIA, producto_id)


@router.put("/platos/{producto_id}", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def modificar_plato(
    producto_id: int,
    datos: Annotated[PlatoModificar, Depends(datos_de(PlatoModificar))],
    db: Sesion,
    imagen: Annotated[UploadFile | None, File()] = None,
) -> ProductoSalida:
    return service.modificar_producto(db, producto_id, datos, leer_imagen(imagen))


@router.post("/platos/{producto_id}/baja", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def dar_de_baja_plato(producto_id: int, db: Sesion) -> ProductoSalida:
    return service.dar_de_baja_producto(db, PlatoCrear.CATEGORIA, producto_id)


@router.post(
    "/postres",
    status_code=status.HTTP_201_CREATED,
    dependencies=[requiere(Permiso.CARTA_GESTIONAR)],
)
def crear_postre(
    datos: Annotated[PostreCrear, Depends(datos_de(PostreCrear))],
    db: Sesion,
    imagen: Annotated[UploadFile | None, File()] = None,
) -> ProductoSalida:
    return service.crear_producto(db, datos, leer_imagen(imagen))


@router.get("/postres/{producto_id}", dependencies=[requiere(Permiso.CARTA_VER)])
def consultar_postre(producto_id: int, db: Sesion) -> ProductoSalida:
    return service.obtener_producto(db, PostreCrear.CATEGORIA, producto_id)


@router.put("/postres/{producto_id}", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def modificar_postre(
    producto_id: int,
    datos: Annotated[PostreModificar, Depends(datos_de(PostreModificar))],
    db: Sesion,
    imagen: Annotated[UploadFile | None, File()] = None,
) -> ProductoSalida:
    return service.modificar_producto(db, producto_id, datos, leer_imagen(imagen))


@router.post("/postres/{producto_id}/baja", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def dar_de_baja_postre(producto_id: int, db: Sesion) -> ProductoSalida:
    return service.dar_de_baja_producto(db, PostreCrear.CATEGORIA, producto_id)


@router.post(
    "/bebidas",
    status_code=status.HTTP_201_CREATED,
    dependencies=[requiere(Permiso.CARTA_GESTIONAR)],
)
def crear_bebida(
    datos: Annotated[BebidaCrear, Depends(datos_de(BebidaCrear))],
    db: Sesion,
    imagen: Annotated[UploadFile | None, File()] = None,
) -> ProductoSalida:
    return service.crear_producto(db, datos, leer_imagen(imagen))


@router.get("/bebidas/{producto_id}", dependencies=[requiere(Permiso.CARTA_VER)])
def consultar_bebida(producto_id: int, db: Sesion) -> ProductoSalida:
    return service.obtener_producto(db, BebidaCrear.CATEGORIA, producto_id)


@router.put("/bebidas/{producto_id}", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def modificar_bebida(
    producto_id: int,
    datos: Annotated[BebidaModificar, Depends(datos_de(BebidaModificar))],
    db: Sesion,
    imagen: Annotated[UploadFile | None, File()] = None,
) -> ProductoSalida:
    return service.modificar_producto(db, producto_id, datos, leer_imagen(imagen))


@router.post("/bebidas/{producto_id}/baja", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def dar_de_baja_bebida(producto_id: int, db: Sesion) -> ProductoSalida:
    return service.dar_de_baja_producto(db, BebidaCrear.CATEGORIA, producto_id)


@router.post(
    "/secciones",
    status_code=status.HTTP_201_CREATED,
    dependencies=[requiere(Permiso.CARTA_GESTIONAR)],
)
def crear_seccion(datos: SeccionCrear, db: Sesion) -> SeccionSalida:
    return service.crear_seccion(db, datos)


@router.get("/secciones/{seccion_id}", dependencies=[requiere(Permiso.CARTA_VER)])
def consultar_seccion(seccion_id: int, db: Sesion) -> SeccionSalida:
    return service.obtener_seccion(db, seccion_id)


@router.put("/secciones/{seccion_id}", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def modificar_seccion(seccion_id: int, datos: SeccionModificar, db: Sesion) -> SeccionSalida:
    return service.modificar_seccion(db, seccion_id, datos)


@router.post("/secciones/{seccion_id}/baja", dependencies=[requiere(Permiso.CARTA_GESTIONAR)])
def dar_de_baja_seccion(seccion_id: int, db: Sesion) -> SeccionSalida:
    return service.dar_de_baja_seccion(db, seccion_id)


@router.get("/secciones", dependencies=[requiere(Permiso.CARTA_VER)])
def listar_secciones(
    db: Sesion, filtro: Annotated[FiltroSecciones, Query()]
) -> Pagina[SeccionListado]:
    return service.listar_secciones(db, filtro, filtro.estado)


@router.get("/productos", dependencies=[requiere(Permiso.CARTA_VER)])
def listar_productos(
    db: Sesion, filtro: Annotated[FiltroProductos, Query()]
) -> Pagina[ProductoListado]:
    return service.listar_productos(db, filtro, filtro.estado_elegido())


@router.get("/carta", dependencies=[requiere(Permiso.CARTA_VER)])
def listar_carta(db: Sesion, filtro: Annotated[FiltroCarta, Query()]) -> Pagina[SeccionCarta]:
    return service.listar_carta(db, filtro, filtro.estado_elegido())


# Carta para el cliente (EXT-01): rutas públicas a propósito, sin `requiere(...)`.
@router.get("/carta/publica")
def listar_carta_publica(db: Sesion) -> list[SeccionCartaPublica]:
    return carta_publica.listar_carta_publica(db)


@router.get("/carta/publica/pdf")
def descargar_carta_publica_pdf(db: Sesion) -> Response:
    archivo = carta_publica.generar_pdf_carta(db)
    return Response(
        content=archivo.contenido,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{archivo.nombre}"'},
    )


@router.get("/reportes/productos-mas-vendidos", dependencies=[requiere(Permiso.REPORTES_VER)])
def reporte_productos_mas_vendidos(
    db: Sesion, fecha_desde: date | None = None, fecha_hasta: date | None = None
) -> ReporteProductosMasVendidos:
    return service.generar_reporte_mas_vendidos(db, fecha_desde, fecha_hasta)


@router.get("/reportes/productos-mas-vendidos/pdf", dependencies=[requiere(Permiso.REPORTES_VER)])
def reporte_productos_mas_vendidos_pdf(
    db: Sesion, fecha_desde: date | None = None, fecha_hasta: date | None = None
) -> Response:
    archivo = service.generar_pdf(db, fecha_desde, fecha_hasta)
    return Response(
        content=archivo.contenido,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{archivo.nombre}"'},
    )
