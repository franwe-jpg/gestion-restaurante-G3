import { ChevronRight, LayoutGrid, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '../../../shared/components/EmptyState';
import { Button } from '../../../shared/components/ui/button';
import { ErrorState } from '../../../shared/components/ui/error-state';
import { Skeleton } from '../../../shared/components/ui/skeleton';
import { StatusBadge } from '../../../shared/components/ui/status-badge';
import { cn } from '../../../shared/lib/utils';
import type { Mesa, Sector } from '../types';

import { MesasTabla } from './MesasTabla';

/** Acciones sobre las mesas de un sector desplegado; las que faltan no se ofrecen. */
export interface AccionesDeMesas {
  cargando: boolean;
  error: string | null;
  onReintentar: () => void;
  onEditar?: (mesa: Mesa) => void;
  onEliminar?: (mesa: Mesa) => void;
  onAbrirComanda?: (mesa: Mesa) => void;
}

export interface SectoresConMesasProps {
  sectores: Sector[];
  mesas: Mesa[];
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => void;
  /** Sin `onEditar` y `onEliminar` (rol sin `SALON_GESTIONAR`) no hay acciones de sector. */
  onEditar?: (sector: Sector) => void;
  onEliminar?: (sector: Sector) => void;
  accionesMesas: AccionesDeMesas;
}

interface AccionesSectorProps {
  sector: Sector;
  onEditar: (sector: Sector) => void;
  onEliminar: (sector: Sector) => void;
}

function AccionesSector({ sector, onEditar, onEliminar }: AccionesSectorProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Editar «${sector.nombre}»`}
        title={`Editar «${sector.nombre}»`}
        onClick={() => onEditar(sector)}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </Button>
      {sector.estado === 'HABILITADO' && (
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Eliminar «${sector.nombre}»`}
          title={`Eliminar «${sector.nombre}»`}
          onClick={() => onEliminar(sector)}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

function textoCantidad(cantidad: number): string {
  return cantidad === 1 ? '1 mesa' : `${cantidad} mesas`;
}

interface SectorDesplegableProps extends Pick<SectoresConMesasProps, 'onEditar' | 'onEliminar'> {
  sector: Sector;
  mesas: Mesa[];
  abierto: boolean;
  onAlternar: () => void;
  accionesMesas: AccionesDeMesas;
}

function EncabezadoDelSector({
  sector,
  mesas,
  abierto,
  onAlternar,
}: Pick<SectorDesplegableProps, 'sector' | 'mesas' | 'abierto' | 'onAlternar'>) {
  return (
    <button
      type="button"
      aria-expanded={abierto}
      aria-controls={`mesas-del-sector-${sector.id}`}
      onClick={onAlternar}
      className="focus-visible:ring-primary flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-3 text-left focus-visible:ring-2 focus-visible:outline-none"
    >
      <ChevronRight
        aria-hidden="true"
        className={cn(
          'h-4 w-4 shrink-0 text-slate-500 transition-transform',
          abierto && 'rotate-90',
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-slate-900 uppercase">{sector.nombre}</span>
        {sector.descripcion && (
          <span className="block truncate text-sm text-slate-500">{sector.descripcion}</span>
        )}
      </span>
      <span className="shrink-0 text-sm text-slate-600">{textoCantidad(mesas.length)}</span>
      <StatusBadge estado={sector.estado} />
    </button>
  );
}

function SectorDesplegable(props: SectorDesplegableProps) {
  const { sector, mesas, abierto, accionesMesas, onEditar, onEliminar } = props;
  return (
    <li className="rounded-lg border border-slate-200">
      <div className="flex items-center gap-2 pr-2">
        <EncabezadoDelSector {...props} />
        {onEditar && onEliminar && (
          <AccionesSector sector={sector} onEditar={onEditar} onEliminar={onEliminar} />
        )}
      </div>
      {abierto && (
        <section
          id={`mesas-del-sector-${sector.id}`}
          aria-label={`Mesas de ${sector.nombre}`}
          className="border-t border-slate-200 px-4 pt-2 pb-4"
        >
          <MesasTabla
            mesas={mesas}
            mostrarSector={false}
            descripcionVacio="Este sector todavía no tiene mesas."
            cargando={accionesMesas.cargando}
            error={accionesMesas.error}
            onReintentar={accionesMesas.onReintentar}
            onEditar={accionesMesas.onEditar}
            onEliminar={accionesMesas.onEliminar}
            onAbrirComanda={accionesMesas.onAbrirComanda}
          />
        </section>
      )}
    </li>
  );
}

function useSectoresAbiertos() {
  const [abiertos, setAbiertos] = useState<ReadonlySet<number>>(new Set());
  const alternar = (id: number) =>
    setAbiertos((previos) => {
      const nuevos = new Set(previos);
      if (!nuevos.delete(id)) nuevos.add(id);
      return nuevos;
    });
  return { abiertos, alternar };
}

/** Sectores del local; al desplegar uno se ve el detalle de sus mesas con sus acciones. */
export function SectoresConMesas({
  sectores,
  mesas,
  cargando = false,
  error = null,
  onReintentar,
  onEditar,
  onEliminar,
  accionesMesas,
}: SectoresConMesasProps) {
  const { abiertos, alternar } = useSectoresAbiertos();
  if (error) return <ErrorState descripcion={error} onReintentar={onReintentar} />;
  if (cargando) {
    return (
      <div role="status" aria-label="Cargando sectores" className="space-y-2">
        {[0, 1, 2].map((indice) => (
          <Skeleton key={indice} className="h-14 w-full" />
        ))}
      </div>
    );
  }
  if (sectores.length === 0) {
    return (
      <EmptyState
        icono={LayoutGrid}
        titulo="No hay sectores disponibles"
        descripcion="Creá el primer sector para organizar las mesas del salón."
      />
    );
  }
  return (
    <ul aria-label="Listado de sectores y mesas" className="space-y-2">
      {sectores.map((sector) => (
        <SectorDesplegable
          key={sector.id}
          sector={sector}
          mesas={mesas.filter((mesa) => mesa.sector.id === sector.id)}
          abierto={abiertos.has(sector.id)}
          onAlternar={() => alternar(sector.id)}
          onEditar={onEditar}
          onEliminar={onEliminar}
          accionesMesas={accionesMesas}
        />
      ))}
    </ul>
  );
}
