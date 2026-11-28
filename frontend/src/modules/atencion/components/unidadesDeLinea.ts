import type { DetalleEntrega } from '../types';

export interface UnidadesDeLinea {
  entregadas: number;
  listas: number;
  pendientes: number;
}

/**
 * Reparte las unidades de una línea en tres estados (HU-M4-12, L7). Lo entregado también
 * está listo: el servidor mantiene `cantidad_lista >= cantidad_entregada`, y si un dato
 * viejo no lo cumple, lo entregado igual cuenta como listo.
 */
export function unidadesDeLinea(
  detalle: Pick<DetalleEntrega, 'cantidad' | 'cantidad_entregada' | 'cantidad_lista'>,
): UnidadesDeLinea {
  const { cantidad, cantidad_entregada: entregadas, cantidad_lista: lista } = detalle;
  return {
    entregadas,
    listas: Math.max(lista - entregadas, 0),
    pendientes: cantidad - Math.max(lista, entregadas),
  };
}
