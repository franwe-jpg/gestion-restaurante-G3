import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card, CardContent } from '../../../shared/components/ui/card';
import { ExportButton } from '../../../shared/components/ui/export-button';
import { Pagination } from '../../../shared/components/ui/pagination';
import { PaginationSummary } from '../../../shared/components/ui/pagination-summary';
import { TableToolbar } from '../../../shared/components/ui/table-toolbar';
import { Tabs } from '../../../shared/components/ui/tabs';
import type { TabItem } from '../../../shared/components/ui/tabs';
import type { EstadoPaginacion } from '../../../shared/hooks/usePaginacion';
import type { Chef, Mesa, Mozo, Sector } from '../types';

import { ChefsTabla } from './ChefsTabla';
import { MozosTabla } from './MozosTabla';
import { SectoresConMesas } from './SectoresConMesas';
import { useBajaChef } from './useBajaChef';
import { useBajaMesa } from './useBajaMesa';
import { useBajaMozo } from './useBajaMozo';
import { useChefsDelSalon } from './useChefsDelSalon';
import { useMesasDelSalon } from './useMesasDelSalon';
import { useMozosDelSalon } from './useMozosDelSalon';

interface SeccionListadoProps {
  paginacion: EstadoPaginacion;
  filas: object[];
  nombreArchivo: string;
  etiqueta: string;
  etiquetaSingular: string;
  encabezado?: ReactNode;
  children: ReactNode;
}

function SeccionListado({
  paginacion,
  filas,
  nombreArchivo,
  etiqueta,
  etiquetaSingular,
  encabezado,
  children,
}: SeccionListadoProps) {
  const { total } = paginacion;

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <TableToolbar acciones={<ExportButton filas={filas} nombreArchivo={nombreArchivo} />}>
          {encabezado}
        </TableToolbar>
        {children}
        {total > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PaginationSummary
              desde={paginacion.offset + 1}
              hasta={Math.min(paginacion.offset + filas.length, total)}
              total={total}
              etiqueta={etiqueta}
              etiquetaSingular={etiquetaSingular}
            />
            {paginacion.totalPaginas > 1 && (
              <Pagination
                pagina={paginacion.pagina}
                totalPaginas={paginacion.totalPaginas}
                onCambiarPagina={paginacion.irAPagina}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export interface SeccionSectoresProps {
  sectores: Sector[];
  cargando: boolean;
  error: string | null;
  paginacion: EstadoPaginacion;
  onReintentar: () => void;
  /** Sin `SALON_GESTIONAR` no se pasan `onEditar` ni `onEliminar`: la tabla es de solo lectura. */
  onEditar?: (sector: Sector) => void;
  onEliminar?: (sector: Sector) => void;
}

interface SeccionSectoresYMesasProps extends SeccionSectoresProps {
  refrescoMesas: number;
  gestiona: boolean;
  puedeAbrirComanda: boolean;
  onEditarMesa: (mesa: Mesa) => void;
}

/** Una sola pestaña: cada sector se despliega y muestra el detalle de sus mesas. */
function SeccionSectoresYMesas({
  paginacion,
  refrescoMesas,
  gestiona,
  puedeAbrirComanda,
  onEditarMesa,
  ...sectores
}: SeccionSectoresYMesasProps) {
  const mesas = useMesasDelSalon(refrescoMesas);
  const { eliminar } = useBajaMesa({ onEliminada: mesas.recargar });
  const navegar = useNavigate();
  return (
    <SeccionListado
      paginacion={paginacion}
      filas={sectores.sectores}
      nombreArchivo="sectores"
      etiqueta="sectores"
      etiquetaSingular="sector"
    >
      <SectoresConMesas
        {...sectores}
        mesas={mesas.mesas}
        accionesMesas={{
          cargando: mesas.cargando,
          error: mesas.error,
          onReintentar: mesas.recargar,
          onEditar: gestiona ? onEditarMesa : undefined,
          onEliminar: gestiona ? (mesa) => void eliminar(mesa) : undefined,
          onAbrirComanda: puedeAbrirComanda
            ? (mesa) => navegar(`/atencion?mesa=${mesa.id}`)
            : undefined,
        }}
      />
    </SeccionListado>
  );
}

function SeccionMozos({
  refresco,
  onEditar,
}: {
  refresco: number;
  onEditar: (mozo: Mozo) => void;
}) {
  const { mozos, cargando, error, recargar, paginacion } = useMozosDelSalon(refresco);
  const { eliminar } = useBajaMozo({ onEliminado: recargar });

  return (
    <SeccionListado
      paginacion={paginacion}
      filas={mozos}
      nombreArchivo="mozos"
      etiqueta="mozos"
      etiquetaSingular="mozo"
    >
      <MozosTabla
        mozos={mozos}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        onEditar={onEditar}
        onEliminar={(mozo) => void eliminar(mozo)}
      />
    </SeccionListado>
  );
}

function SeccionChefs({
  refresco,
  onEditar,
}: {
  refresco: number;
  onEditar: (chef: Chef) => void;
}) {
  const { chefs, cargando, error, recargar, paginacion } = useChefsDelSalon(refresco);
  const { eliminar } = useBajaChef({ onEliminado: recargar });

  return (
    <SeccionListado
      paginacion={paginacion}
      filas={chefs}
      nombreArchivo="chefs"
      etiqueta="chefs"
      etiquetaSingular="chef"
    >
      <ChefsTabla
        chefs={chefs}
        cargando={cargando}
        error={error}
        onReintentar={recargar}
        onEditar={onEditar}
        onEliminar={(chef) => void eliminar(chef)}
      />
    </SeccionListado>
  );
}

export interface SeccionesDelSalonProps extends Omit<SeccionSectoresProps, 'onEditar'> {
  /** Permiso `SALON_GESTIONAR`: habilita las pestañas «Mozos» y «Chefs» y todas las acciones. */
  gestiona: boolean;
  /** Permiso `COMANDAS_OPERAR`: ofrece «Abrir comanda» en las mesas libres. */
  puedeAbrirComanda: boolean;
  pestania: string;
  refrescoMesas: number;
  refrescoMozos: number;
  refrescoChefs: number;
  onCambiarPestania: (id: string) => void;
  onEditarSector: (sector: Sector) => void;
  onEditarMesa: (mesa: Mesa) => void;
  onEditarMozo: (mozo: Mozo) => void;
  onEditarChef: (chef: Chef) => void;
}

function construirPestanias(props: SeccionesDelSalonProps): TabItem[] {
  const base: TabItem[] = [
    {
      id: 'sectores',
      etiqueta: 'Sectores y mesas',
      contenido: (
        <SeccionSectoresYMesas
          sectores={props.sectores}
          cargando={props.cargando}
          error={props.error}
          paginacion={props.paginacion}
          onReintentar={props.onReintentar}
          onEditar={props.gestiona ? props.onEditarSector : undefined}
          onEliminar={props.gestiona ? props.onEliminar : undefined}
          refrescoMesas={props.refrescoMesas}
          gestiona={props.gestiona}
          puedeAbrirComanda={props.puedeAbrirComanda}
          onEditarMesa={props.onEditarMesa}
        />
      ),
    },
  ];
  if (!props.gestiona) return base;
  return [
    ...base,
    {
      id: 'mozos',
      etiqueta: 'Mozos',
      contenido: <SeccionMozos refresco={props.refrescoMozos} onEditar={props.onEditarMozo} />,
    },
    {
      id: 'chefs',
      etiqueta: 'Chefs',
      contenido: <SeccionChefs refresco={props.refrescoChefs} onEditar={props.onEditarChef} />,
    },
  ];
}

/** Pestañas del módulo: sectores y mesas para quien consulta; mozos y chefs solo para quien gestiona. */
export function SeccionesDelSalon(props: SeccionesDelSalonProps) {
  return (
    <Tabs
      valor={props.pestania}
      onCambiar={props.onCambiarPestania}
      items={construirPestanias(props)}
    />
  );
}
