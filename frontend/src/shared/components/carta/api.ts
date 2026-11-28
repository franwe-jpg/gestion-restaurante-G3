import { clienteHttp } from '../../api/client';
import type { RespuestaApi } from '../../types';

/** PDF de la carta pública (M1, EXT-01); lo usan la carta interna, la pública e Inicio. */
export function descargarCartaPdf(): Promise<RespuestaApi<Blob>> {
  return clienteHttp.obtenerArchivo('/carta/publica/pdf');
}
