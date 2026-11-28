import { ClipboardList, Receipt } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useConfirmarCierreComanda } from '../../hooks/useConfirmarCierreComanda';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';

import { cerrarComanda } from './api';
import type { MesaDelMapa } from './types';

/** Mesa ocupada elegida en el mapa con su comanda abierta. */
export interface MesaConComanda {
  mesa: MesaDelMapa;
  comandaId: number;
}

export interface OpcionesDeMesaOcupadaProps {
  eleccion: MesaConComanda | null;
  /** `COMANDAS_OPERAR`: ofrece «Entregas y servicio». */
  puedeOperar: boolean;
  /** `PAGOS_OPERAR`: junto con `COMANDAS_OPERAR` ofrece «Cerrar y facturar». */
  puedeFacturar: boolean;
  onVerDetalle: (mesa: MesaDelMapa) => void;
  onCerrar: () => void;
}

/** Confirma, completa las entregas y cierra en el backend, y abre «Facturar» en Pagos. */
function useCerrarYFacturar({ mesa, comandaId }: MesaConComanda) {
  const confirmarCierre = useConfirmarCierreComanda();
  const navegar = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const cerrarYFacturar = async () => {
    const aceptado = await confirmarCierre(comandaId, mesa.numero, {
      textoConfirmar: 'Cerrar y facturar',
    });
    if (!aceptado) return;
    setEnviando(true);
    setError('');
    const respuesta = await cerrarComanda(comandaId);
    setEnviando(false);
    if (respuesta.exito) navegar(`/pagos?comanda=${comandaId}`);
    else setError(respuesta.error ?? 'No se pudo cerrar la comanda');
  };
  return { cerrarYFacturar, enviando, error };
}

function BotonCerrarYFacturar({ eleccion }: { eleccion: MesaConComanda }) {
  const { cerrarYFacturar, enviando, error } = useCerrarYFacturar(eleccion);
  return (
    <div className="space-y-2">
      <Button
        size="lg"
        className="w-full"
        disabled={enviando}
        onClick={() => void cerrarYFacturar()}
      >
        <Receipt className="h-5 w-5" aria-hidden="true" />
        {enviando ? 'Cerrando…' : 'Cerrar y facturar'}
      </Button>
      {error && (
        <p role="alert" className="text-center text-sm text-danger-strong">
          {error}
        </p>
      )}
    </div>
  );
}

function Opciones({
  eleccion,
  puedeOperar,
  puedeFacturar,
  onVerDetalle,
}: Omit<OpcionesDeMesaOcupadaProps, 'eleccion' | 'onCerrar'> & { eleccion: MesaConComanda }) {
  const navegar = useNavigate();
  return (
    <div className="space-y-3">
      {puedeOperar && (
        <Button
          size="lg"
          className="w-full"
          onClick={() => navegar(`/atencion?verComanda=${eleccion.comandaId}`)}
        >
          <ClipboardList className="h-5 w-5" aria-hidden="true" />
          Entregas y servicio
        </Button>
      )}
      {puedeOperar && puedeFacturar && <BotonCerrarYFacturar eleccion={eleccion} />}
      <Button variant="ghost" className="w-full" onClick={() => onVerDetalle(eleccion.mesa)}>
        Ver detalle
      </Button>
    </div>
  );
}

/** Qué hacer con una mesa ocupada: atender su comanda o cerrarla y facturarla, según el rol. */
export function OpcionesDeMesaOcupada({
  eleccion,
  onCerrar,
  ...props
}: OpcionesDeMesaOcupadaProps) {
  return (
    <Dialog
      open={eleccion !== null}
      size="sm"
      onOpenChange={(abierto) => {
        if (!abierto) onCerrar();
      }}
      title={
        eleccion === null ? '' : `Mesa ${eleccion.mesa.numero} · Comanda #${eleccion.comandaId}`
      }
      description={eleccion === null ? undefined : eleccion.mesa.sector.nombre}
    >
      {eleccion !== null && <Opciones key={eleccion.comandaId} eleccion={eleccion} {...props} />}
    </Dialog>
  );
}
