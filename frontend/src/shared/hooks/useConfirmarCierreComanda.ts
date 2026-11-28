import { useCallback } from 'react';

import { useConfirm } from './useConfirm';

/** Lo que pasa al cerrar una comanda (M4): se usa en el listado de Atención y en el mapa de Inicio. */
export function descripcionCierreComanda(comandaId: number, mesa?: number): string {
  const laMesa = mesa === undefined ? 'su mesa' : `la mesa ${mesa}`;
  return `Se marcará todo como listo y entregado, se cerrará la comanda #${comandaId} y se liberará ${laMesa}.`;
}

export interface OpcionesCierreComanda {
  /** Texto del botón que confirma; por defecto «Cerrar comanda». */
  textoConfirmar?: string;
}

/** Confirmación única del cierre de una comanda; devuelve si la persona aceptó. */
export function useConfirmarCierreComanda() {
  const confirmar = useConfirm();
  return useCallback(
    (comandaId: number, mesa: number | undefined, opciones: OpcionesCierreComanda = {}) =>
      confirmar({
        titulo: `¿Cerrar la comanda #${comandaId}?`,
        descripcion: descripcionCierreComanda(comandaId, mesa),
        textoConfirmar: opciones.textoConfirmar ?? 'Cerrar comanda',
        textoCancelar: 'Cancelar',
      }),
    [confirmar],
  );
}
