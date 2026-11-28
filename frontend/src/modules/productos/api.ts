import { clienteHttp, urlDelBackend } from '../../shared/api/client';
import type { Pagina, RespuestaApi } from '../../shared/types';
import type { CategoriaAlta, CategoriaEdicion } from './categorias';
import type {
  FiltroEstado,
  ProductoCrear,
  ProductoListado,
  ProductoModificar,
  ProductoSalida,
  ProductoSeleccionable,
  ReporteProductosMasVendidos,
  Seccion,
  SeccionCarta,
  SeccionCartaPublica,
  SeccionCrear,
  SeccionListado,
  SeccionModificar,
} from './types';

const LIMITE_SELECTOR = 100;
const LIMITE_CARTA = 100;

const ENDPOINTS: Record<CategoriaAlta, string> = {
  PLATO: '/platos',
  POSTRE: '/postres',
  BEBIDA: '/bebidas',
};

export function listarSecciones(
  limit: number,
  offset: number,
): Promise<RespuestaApi<Pagina<SeccionListado>>> {
  return clienteHttp.get<Pagina<SeccionListado>>(`/secciones?limit=${limit}&offset=${offset}`);
}

export function crearSeccion(datos: SeccionCrear): Promise<RespuestaApi<Seccion>> {
  return clienteHttp.post<Seccion, SeccionCrear>('/secciones', datos);
}

export function modificarSeccion(
  id: number,
  datos: SeccionModificar,
): Promise<RespuestaApi<Seccion>> {
  return clienteHttp.put<Seccion, SeccionModificar>(`/secciones/${id}`, datos);
}

export function darDeBajaSeccion(id: number): Promise<RespuestaApi<Seccion>> {
  return clienteHttp.post<Seccion, Record<string, never>>(`/secciones/${id}/baja`, {});
}

export function listarProductosHabilitados(): Promise<RespuestaApi<Pagina<ProductoSeleccionable>>> {
  return clienteHttp.get<Pagina<ProductoSeleccionable>>(
    `/productos?limit=${LIMITE_SELECTOR}&offset=0`,
  );
}

export function listarProductos(
  estado: FiltroEstado,
  limit: number,
  offset: number,
): Promise<RespuestaApi<Pagina<ProductoListado>>> {
  return clienteHttp.get<Pagina<ProductoListado>>(
    `/productos?estado=${estado}&limit=${limit}&offset=${offset}`,
  );
}

export function listarSeccionesHabilitadas(): Promise<RespuestaApi<Pagina<SeccionListado>>> {
  return clienteHttp.get<Pagina<SeccionListado>>(
    `/secciones?estado=HABILITADO&limit=${LIMITE_SELECTOR}&offset=0`,
  );
}

/** Una sola solicitud multipart: la parte `datos` lleva el JSON y `imagen` el archivo opcional. */
export function crearProducto(
  categoria: CategoriaAlta,
  datos: ProductoCrear,
  imagen: File | null,
): Promise<RespuestaApi<ProductoSalida>> {
  const formulario = new FormData();
  formulario.append('datos', JSON.stringify(datos));
  if (imagen) formulario.append('imagen', imagen);
  return clienteHttp.postFormulario<ProductoSalida>(ENDPOINTS[categoria], formulario);
}

export function obtenerProducto(
  categoria: CategoriaEdicion,
  id: number,
): Promise<RespuestaApi<ProductoSalida>> {
  return clienteHttp.get<ProductoSalida>(`${ENDPOINTS[categoria]}/${id}`);
}

/** Una sola solicitud multipart `PUT`: `datos` lleva el JSON e `imagen` el archivo nuevo opcional. */
export function modificarProducto(
  categoria: CategoriaEdicion,
  id: number,
  datos: ProductoModificar,
  imagen: File | null,
): Promise<RespuestaApi<ProductoSalida>> {
  const formulario = new FormData();
  formulario.append('datos', JSON.stringify(datos));
  if (imagen) formulario.append('imagen', imagen);
  return clienteHttp.putFormulario<ProductoSalida>(`${ENDPOINTS[categoria]}/${id}`, formulario);
}

export function darDeBajaProducto(
  categoria: CategoriaEdicion,
  id: number,
): Promise<RespuestaApi<ProductoSalida>> {
  return clienteHttp.post<ProductoSalida, Record<string, never>>(
    `${ENDPOINTS[categoria]}/${id}/baja`,
    {},
  );
}

/** `imagen_url` es relativa al backend; el navegador necesita la URL absoluta. */
export function urlDeImagen(imagenUrl: string | null): string | null {
  return imagenUrl === null ? null : urlDelBackend(imagenUrl);
}

/** Pide todas las páginas de la carta (D-27) y las concatena; un fallo en cualquiera las descarta. */
export async function obtenerCarta(estado: FiltroEstado): Promise<RespuestaApi<SeccionCarta[]>> {
  const secciones: SeccionCarta[] = [];
  let total = Number.POSITIVE_INFINITY;
  while (secciones.length < total) {
    const ruta = `/carta?estado=${estado}&limit=${LIMITE_CARTA}&offset=${secciones.length}`;
    const respuesta = await clienteHttp.get<Pagina<SeccionCarta>>(ruta);
    if (!respuesta.exito || respuesta.datos === null) {
      return { datos: null, exito: false, error: respuesta.error };
    }
    if (respuesta.datos.items.length === 0) break;
    secciones.push(...respuesta.datos.items);
    total = respuesta.datos.total;
  }
  return { datos: secciones, exito: true };
}

function consultaPeriodo(fechaDesde: string, fechaHasta: string): string {
  return `fecha_desde=${encodeURIComponent(fechaDesde)}&fecha_hasta=${encodeURIComponent(fechaHasta)}`;
}

export function obtenerReporteMasVendidos(
  fechaDesde: string,
  fechaHasta: string,
): Promise<RespuestaApi<ReporteProductosMasVendidos>> {
  return clienteHttp.get<ReporteProductosMasVendidos>(
    `/reportes/productos-mas-vendidos?${consultaPeriodo(fechaDesde, fechaHasta)}`,
  );
}

export function descargarReportePdf(
  fechaDesde: string,
  fechaHasta: string,
): Promise<RespuestaApi<Blob>> {
  return clienteHttp.obtenerArchivo(
    `/reportes/productos-mas-vendidos/pdf?${consultaPeriodo(fechaDesde, fechaHasta)}`,
  );
}

/** Carta para el cliente (EXT-01): ruta pública, funciona sin sesión. */
export function obtenerCartaPublica(): Promise<RespuestaApi<SeccionCartaPublica[]>> {
  return clienteHttp.get<SeccionCartaPublica[]>('/carta/publica');
}
