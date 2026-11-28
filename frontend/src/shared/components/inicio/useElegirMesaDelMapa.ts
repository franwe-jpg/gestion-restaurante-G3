import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { obtenerIdComandaAbierta } from './api';
import type { MesaConComanda } from './OpcionesDeMesaOcupada';
import type { MesaDelMapa } from './types';

/** Permisos que deciden adónde lleva el clic en una mesa del mapa. */
export interface PermisosDelMapa {
  /** `COMANDAS_OPERAR`: una mesa libre abre «Nueva comanda»; una ocupada ofrece sus entregas. */
  puedeOperarComandas?: boolean;
  /** `COMANDAS_VER`: sin otras opciones, una mesa ocupada abre su comanda en Atención. */
  puedeVerComandas?: boolean;
  /** `PAGOS_OPERAR`: con `COMANDAS_OPERAR`, una mesa ocupada ofrece «Cerrar y facturar». */
  puedeFacturar?: boolean;
}

function useAccionMesaOcupada(
  permisos: PermisosDelMapa,
  abrirDetalle: (mesa: MesaDelMapa) => void,
  setEleccion: (eleccion: MesaConComanda) => void,
) {
  const navegar = useNavigate();
  const { puedeOperarComandas, puedeVerComandas } = permisos;
  // Las opciones (entregas, cerrar y facturar) exigen operar comandas.
  const conOpciones = Boolean(puedeOperarComandas);
  return useCallback(
    (mesa: MesaDelMapa) => {
      void obtenerIdComandaAbierta(mesa.id).then((respuesta) => {
        const comandaId = respuesta.exito ? respuesta.datos : null;
        if (comandaId === null) abrirDetalle(mesa);
        else if (conOpciones) setEleccion({ mesa, comandaId });
        else if (puedeVerComandas) navegar(`/atencion?verComanda=${comandaId}`);
        else abrirDetalle(mesa);
      });
    },
    [navegar, conOpciones, puedeVerComandas, abrirDetalle, setEleccion],
  );
}

/**
 * Clic en una mesa: si está libre y sin reserva va a «Nueva comanda» con la mesa elegida
 * (`/atencion?mesa=<id>`, S4-03); si está ocupada ofrece entregas o cerrar y facturar (o abre
 * su comanda si solo puede verla). En los demás casos, o si no hay comanda, abre el detalle.
 */
export function useElegirMesaDelMapa(
  permisos: PermisosDelMapa,
  abrirDetalle: (mesa: MesaDelMapa) => void,
) {
  const navegar = useNavigate();
  const [eleccion, setEleccion] = useState<MesaConComanda | null>(null);
  const accionOcupada = useAccionMesaOcupada(permisos, abrirDetalle, setEleccion);
  const puedeOperar = Boolean(permisos.puedeOperarComandas);
  const ocupadaConAccion = Boolean(permisos.puedeOperarComandas || permisos.puedeVerComandas);
  const elegir = useCallback(
    (mesa: MesaDelMapa) => {
      if (mesa.estadoVisible === 'LIBRE' && puedeOperar) navegar(`/atencion?mesa=${mesa.id}`);
      else if (mesa.estadoVisible === 'OCUPADA' && ocupadaConAccion) accionOcupada(mesa);
      else abrirDetalle(mesa);
    },
    [navegar, puedeOperar, ocupadaConAccion, accionOcupada, abrirDetalle],
  );
  const cerrarOpciones = useCallback(() => setEleccion(null), []);
  return { elegir, eleccion, cerrarOpciones };
}
