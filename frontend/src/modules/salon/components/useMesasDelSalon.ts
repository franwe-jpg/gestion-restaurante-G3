import { useApi } from '../../../shared/hooks/useApi';
import type { RespuestaApi } from '../../../shared/types';
import { listarMesas } from '../api';
import type { Mesa } from '../types';

/** Tamaño de cada página pedida al backend (su máximo es 100). */
export const LIMITE_MESAS = 100;

/** Recorre las páginas de `GET /mesas` hasta traer todas: cada sector muestra todas sus mesas. */
export async function listarTodasLasMesas(): Promise<RespuestaApi<Mesa[]>> {
  const mesas: Mesa[] = [];
  for (;;) {
    const respuesta = await listarMesas(LIMITE_MESAS, mesas.length);
    if (!respuesta.exito || respuesta.datos === null) {
      return { datos: null, exito: false, error: respuesta.error };
    }
    mesas.push(...respuesta.datos.items);
    if (respuesta.datos.items.length === 0 || mesas.length >= respuesta.datos.total) {
      return { datos: mesas, exito: true };
    }
  }
}

/** Todas las mesas con su sector (HU-M3-08). `refresco` fuerza otra consulta. */
export function useMesasDelSalon(refresco = 0): {
  mesas: Mesa[];
  cargando: boolean;
  error: string | null;
  recargar: () => void;
} {
  const consulta = useApi(listarTodasLasMesas, `mesas-${refresco}`);
  return {
    mesas: consulta.datos ?? [],
    cargando: consulta.cargando,
    error: consulta.error,
    recargar: consulta.recargar,
  };
}
