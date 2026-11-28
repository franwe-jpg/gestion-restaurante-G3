import { Alert } from '../../../shared/components/ui/alert';
import { Spinner } from '../../../shared/components/ui/spinner';
import { StatusBadge } from '../../../shared/components/ui/status-badge';
import { formatearMoneda } from '../../../shared/lib/format';
import { cn } from '../../../shared/lib/utils';
import type { ComandaPorFacturar } from '../types';

import { avisoComandaAbierta } from './avisoComandaAbierta';

export interface SelectorDeComandaProps {
  comandas: ComandaPorFacturar[] | null;
  cargando: boolean;
  error: string | null;
  /** Id de la comanda elegida, como texto ('' sin elegir). */
  valor: string;
  onElegir: (comandaId: string) => void;
  errorCampo?: string;
}

function OpcionDeComanda({
  comanda,
  elegida,
  onElegir,
}: {
  comanda: ComandaPorFacturar;
  elegida: boolean;
  onElegir: (comandaId: string) => void;
}) {
  return (
    <li>
      <label
        className={cn(
          'flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors',
          elegida ? 'border-brand bg-brand/10' : 'border-slate-200 hover:bg-slate-50',
        )}
      >
        <input
          type="radio"
          name="comanda-a-facturar"
          value={comanda.comanda_id}
          checked={elegida}
          onChange={() => onElegir(String(comanda.comanda_id))}
        />
        <span className="min-w-0 flex-1">
          Mesa {comanda.mesa_numero} · {comanda.sector} — Comanda #{comanda.comanda_id}
        </span>
        <StatusBadge estado={comanda.estado} />
        <span className="w-28 text-right font-medium tabular-nums">
          {formatearMoneda(Number(comanda.total))}
        </span>
      </label>
    </li>
  );
}

/** Paso 1: elegir la comanda de una mesa en lugar de escribir su número. */
export function SelectorDeComanda(props: SelectorDeComandaProps) {
  const { comandas, cargando, error, valor, onElegir, errorCampo } = props;
  if (cargando) return <Spinner />;
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!comandas || comandas.length === 0) {
    return <p className="text-sm text-slate-600">No hay comandas para facturar.</p>;
  }
  const elegida = comandas.find((comanda) => String(comanda.comanda_id) === valor);
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-slate-700">Comanda a facturar</legend>
      <ul className="max-h-72 space-y-2 overflow-y-auto">
        {comandas.map((comanda) => (
          <OpcionDeComanda
            key={comanda.comanda_id}
            comanda={comanda}
            elegida={comanda === elegida}
            onElegir={onElegir}
          />
        ))}
      </ul>
      {errorCampo && <p className="text-sm text-danger-strong">{errorCampo}</p>}
      {elegida?.estado === 'ABIERTA' && (
        <Alert variant="warning">{avisoComandaAbierta(elegida)}</Alert>
      )}
    </fieldset>
  );
}
