import type { ComandaPorFacturar } from '../types';

/** Aviso de lo que pasa al continuar con una comanda ABIERTA en «Facturar comanda». */
export function avisoComandaAbierta(comanda: ComandaPorFacturar): string {
  return `La comanda #${comanda.comanda_id} está abierta: al continuar se cerrará, se marcará todo como listo y entregado y se liberará la mesa ${comanda.mesa_numero}.`;
}
