import { NOMBRE_RESTAURANTE } from '../../shared/marca';

/** El nombre del restaurante es uno solo para todo el sistema (`shared/marca.ts`). */
export { NOMBRE_RESTAURANTE };

/** Ancla de cada sección en la página pública. */
export function idSeccionPublica(id: number): string {
  return `seccion-${id}`;
}
