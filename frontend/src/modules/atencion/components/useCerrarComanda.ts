import { useConfirmarCierreComanda } from '../../../shared/hooks/useConfirmarCierreComanda';
import { cerrarComanda } from '../api';

/**
 * «Cerrar» del listado: confirma con el mismo aviso que el mapa de Inicio y cierra. El backend
 * deja todas las líneas listas y entregadas y libera la mesa en la misma transacción.
 */
export function useCerrarComanda(
  recargar: () => void,
  avisar: (mensaje: string) => void,
  mesaDe: (id: number) => number | undefined,
) {
  const confirmarCierre = useConfirmarCierreComanda();
  return async (id: number) => {
    if (!(await confirmarCierre(id, mesaDe(id)))) return;
    const respuesta = await cerrarComanda(id);
    avisar(
      respuesta.exito ? 'Comanda cerrada' : (respuesta.error ?? 'No se pudo cerrar la comanda'),
    );
    recargar();
  };
}
