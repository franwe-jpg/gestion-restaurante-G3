import { Ban, ClipboardList, FilterX, Pencil, RotateCcw, UserRoundCog } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { EmptyState } from '../../../shared/components/EmptyState';
import { Button } from '../../../shared/components/ui/button';
import { DataTable } from '../../../shared/components/ui/data-table';
import type { ColumnaTabla } from '../../../shared/components/ui/data-table';
import { Pagination } from '../../../shared/components/ui/pagination';
import { PaginationSummary } from '../../../shared/components/ui/pagination-summary';
import { Badge } from '../../../shared/components/ui/badge';
import { StatusBadge } from '../../../shared/components/ui/status-badge';
import { formatearFecha, formatearHora } from '../../../shared/lib/format';
import { cn } from '../../../shared/lib/utils';
import type { Pagina } from '../../../shared/types';
import type { ComandaResumen, MozoSeleccionable } from '../types';
import { nombreDeMozo } from './catalogoComanda';

interface Props {
  pagina: Pagina<ComandaResumen>;
  mozos: MozoSeleccionable[];
  hayFiltros: boolean;
  ocupado: boolean;
  /** Sin `COMANDAS_OPERAR` la fila solo permite ver el detalle. */
  puedeOperar: boolean;
  /** Sin `PAGOS_OPERAR` no se ofrece «Cobrar». */
  puedeFacturar: boolean;
  /** Avance de cocina (x/y listos): quien marca listo (chef y encargado). */
  verListos: boolean;
  /** Avance del servicio (x/y entregados sobre lo listo): quien entrega (mozo y encargado). */
  verEntregados: boolean;
  onCerrar: (id: number) => void;
  onEntregas: (id: number) => void;
  onModificar: (id: number) => void;
  onReabrir: (id: number) => void;
  onAnular: (id: number) => void;
  onFacturar: (id: number) => void;
  /** S4-04: el backend acepta el cambio de mozo en cualquier estado de la comanda. */
  onCambiarMozo: (id: number, mozoActual: MozoSeleccionable | null) => void;
  onPagina: (offset: number) => void;
}

type AccionesDeFila = Omit<
  Props,
  'pagina' | 'hayFiltros' | 'onPagina' | 'mozos' | 'verListos' | 'verEntregados'
> & { puedeMarcarListo: boolean };
type VistaDeAvance = Pick<Props, 'verListos' | 'verEntregados'>;

function columnaDeAvance(vista: VistaDeAvance): ColumnaTabla<ComandaResumen> {
  return {
    clave: 'avance',
    encabezado: 'Avance',
    className: 'whitespace-nowrap',
    render: (comanda) => <AvanceDeComanda comanda={comanda} {...vista} />,
  };
}

function columnasDeComandas(
  mozos: MozoSeleccionable[],
  vista: VistaDeAvance,
  acciones: AccionesDeFila,
): ColumnaTabla<ComandaResumen>[] {
  return [
    {
      clave: 'comanda',
      encabezado: 'Comanda',
      render: (comanda) => `Comanda #${comanda.id}`,
    },
    {
      clave: 'mesa',
      encabezado: 'Mesa',
      render: (comanda) => comanda.mesa_numero ?? comanda.mesa_id,
    },
    {
      clave: 'mozo',
      encabezado: 'Mozo',
      render: (comanda) => nombreDeMozo(mozos, comanda.mozo_id),
    },
    {
      clave: 'estado',
      encabezado: 'Estado',
      render: (comanda) => <StatusBadge estado={comanda.estado} />,
    },
    {
      clave: 'factura',
      encabezado: 'Factura',
      render: (comanda) => <EstadoDeFactura comanda={comanda} />,
    },
    {
      clave: 'fecha',
      encabezado: 'Fecha y hora',
      className: 'whitespace-nowrap',
      render: (comanda) =>
        `${formatearFecha(comanda.fecha_hora)} ${formatearHora(comanda.fecha_hora)}`,
    },
    columnaDeAvance(vista),
    {
      clave: 'acciones',
      encabezado: <span className="sr-only">Acciones</span>,
      render: (comanda) => {
        const mozoActual = mozos.find((mozo) => mozo.id === comanda.mozo_id) ?? null;
        return <AccionesComanda comanda={comanda} mozoActual={mozoActual} {...acciones} />;
      },
    },
  ];
}

/** Solo una comanda CERRADA se factura: para las demás no aplica. */
function EstadoDeFactura({ comanda }: { comanda: ComandaResumen }) {
  if (comanda.estado !== 'CERRADA') return <span className="text-slate-400">—</span>;
  return comanda.facturada ? (
    <Badge variant="success">Facturada</Badge>
  ) : (
    <Badge variant="warning">Sin facturar</Badge>
  );
}

/** Chef: lo que falta preparar (listos sobre lo pedido). Mozo: lo que falta servir (entregados sobre lo listo). */
function AvanceDeComanda({
  comanda,
  verListos,
  verEntregados,
}: VistaDeAvance & { comanda: ComandaResumen }) {
  const { unidades_total: total = 0, unidades_listas: listas = 0 } = comanda;
  const entregadas = comanda.unidades_entregadas ?? 0;
  if (comanda.estado === 'ANULADA' || total === 0) {
    return <span className="text-slate-400">—</span>;
  }
  return (
    <div className="flex flex-col items-start gap-1">
      {verListos && (
        <Badge
          variant={listas < total ? 'warning' : 'success'}
          title="Listos en cocina sobre lo pedido"
        >
          {listas}/{total} listos
        </Badge>
      )}
      {verEntregados && (
        <Badge
          variant={varianteDeServicio(entregadas, listas, total)}
          title="Entregados sobre lo listo en cocina"
        >
          {entregadas}/{listas} entregados
        </Badge>
      )}
    </div>
  );
}

/** Hay algo listo sin servir: resalta. Todo servido: éxito. Esperando a cocina: neutro. */
function varianteDeServicio(entregadas: number, listas: number, total: number) {
  if (entregadas < listas) return 'info';
  return entregadas === total ? 'success' : 'neutral';
}

function PieDeComandas({
  pagina,
  onPagina,
}: {
  pagina: Pagina<ComandaResumen>;
  onPagina: (offset: number) => void;
}) {
  const totalPaginas = Math.ceil(pagina.total / pagina.limit);
  const numeroPagina = Math.floor(pagina.offset / pagina.limit) + 1;
  if (pagina.total === 0) return null;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <PaginationSummary
        desde={pagina.offset + 1}
        hasta={Math.min(pagina.offset + pagina.items.length, pagina.total)}
        total={pagina.total}
        etiqueta="comandas"
      />
      {totalPaginas > 1 && (
        <Pagination
          pagina={numeroPagina}
          totalPaginas={totalPaginas}
          onCambiarPagina={(numero) => onPagina((numero - 1) * pagina.limit)}
        />
      )}
    </div>
  );
}

export function ComandasTabla({ pagina, hayFiltros, onPagina, ...fila }: Props) {
  const { mozos, verListos, verEntregados, ...acciones } = fila;
  return (
    <section aria-label="Listado de comandas" className="space-y-4">
      <DataTable
        columnas={columnasDeComandas(
          mozos,
          { verListos, verEntregados },
          { ...acciones, puedeMarcarListo: verListos },
        )}
        filas={pagina.items}
        obtenerClave={(comanda) => comanda.id}
        vacio={<ComandasVacias pagina={pagina} hayFiltros={hayFiltros} />}
      />
      <PieDeComandas pagina={pagina} onPagina={onPagina} />
    </section>
  );
}

function ComandasVacias({
  pagina,
  hayFiltros,
}: {
  pagina: Pagina<ComandaResumen>;
  hayFiltros: boolean;
}) {
  const sinRegistros = pagina.total === 0 && !hayFiltros;
  const titulo = sinRegistros
    ? 'No hay comandas registradas'
    : hayFiltros
      ? 'Sin coincidencias'
      : 'Página sin comandas';
  const descripcion = sinRegistros
    ? 'Las comandas registradas van a aparecer en este listado.'
    : hayFiltros
      ? 'No hay comandas que coincidan con los filtros seleccionados.'
      : 'No hay comandas en esta página; el total indica que existen en otras páginas.';
  return (
    <EmptyState
      icono={hayFiltros ? FilterX : ClipboardList}
      titulo={titulo}
      descripcion={descripcion}
    />
  );
}

interface AccionesProps {
  comanda: ComandaResumen;
  ocupado: boolean;
  puedeOperar: boolean;
  puedeFacturar: boolean;
  /** El chef no opera la comanda, pero en una ABIERTA marca listo desde «Entregas». */
  puedeMarcarListo: boolean;
  onCerrar: (id: number) => void;
  onEntregas: (id: number) => void;
  onModificar: (id: number) => void;
  onReabrir: (id: number) => void;
  onAnular: (id: number) => void;
  onFacturar: (id: number) => void;
  onCambiarMozo: (id: number, mozoActual: MozoSeleccionable | null) => void;
  mozoActual: MozoSeleccionable | null;
}

interface BotonIconoProps {
  etiqueta: string;
  title: string;
  icono: LucideIcon;
  className?: string;
  disabled?: boolean;
  onClick: () => void;
}

/** Acción secundaria: solo el icono, con `title` al pasar el mouse y `aria-label` para lectores. */
function BotonIcono({
  etiqueta,
  title,
  icono: Icono,
  className = 'px-2',
  disabled = false,
  onClick,
}: BotonIconoProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className={className}
      disabled={disabled}
      aria-label={etiqueta}
      title={title}
      onClick={onClick}
    >
      <Icono className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}

function BotonEntregas({ id, onEntregas }: { id: number; onEntregas: (id: number) => void }) {
  return (
    <Button
      variant="brand-outline"
      size="sm"
      aria-label={`Entregas de la comanda #${id}`}
      title="Entregas"
      onClick={() => onEntregas(id)}
    >
      Entregas
    </Button>
  );
}

function BotonCambiarMozo({
  comanda,
  mozoActual,
  ocupado,
  onCambiarMozo,
}: Pick<AccionesProps, 'comanda' | 'mozoActual' | 'ocupado' | 'onCambiarMozo'>) {
  return (
    <BotonIcono
      etiqueta={`Cambiar mozo de la comanda #${comanda.id}`}
      title="Cambiar mozo"
      icono={UserRoundCog}
      disabled={ocupado}
      onClick={() => onCambiarMozo(comanda.id, mozoActual)}
    />
  );
}

/** Detalle de solo lectura: quien no entrega ni marca listo, o una comanda que ya no está ABIERTA. */
function BotonVerDetalle({ id, onEntregas }: { id: number; onEntregas: (id: number) => void }) {
  return (
    <Button
      variant="brand-outline"
      size="sm"
      aria-label={`Ver detalle de la comanda #${id}`}
      onClick={() => onEntregas(id)}
    >
      Ver detalle
    </Button>
  );
}

const ANCHO_SEGUNDO_BOTON = 'w-[4.5rem] justify-center';

/**
 * Segundo botón de texto: «Cerrar» en una ABIERTA (quien opera) y «Cobrar» en una CERRADA (quien
 * cobra; deshabilitado si ya está facturada). Sin acción, deja el lugar para que las filas alineen.
 */
function BotonSegundo({
  comanda,
  ocupado,
  puedeOperar,
  puedeFacturar,
  onCerrar,
  onFacturar,
}: AccionesProps) {
  const { id, estado, facturada = false } = comanda;
  if (estado === 'ABIERTA' && puedeOperar) {
    return (
      <Button
        variant="brand-outline"
        size="sm"
        className={ANCHO_SEGUNDO_BOTON}
        aria-label={`Cerrar comanda #${id}`}
        disabled={ocupado}
        onClick={() => onCerrar(id)}
      >
        Cerrar
      </Button>
    );
  }
  if (estado === 'CERRADA' && puedeFacturar) {
    return (
      <Button
        variant="brand-outline"
        size="sm"
        className={ANCHO_SEGUNDO_BOTON}
        aria-label={`Cobrar comanda #${id}`}
        title={facturada ? 'Ya está facturada' : 'Cobrar'}
        disabled={ocupado || facturada}
        onClick={() => onFacturar(id)}
      >
        Cobrar
      </Button>
    );
  }
  return <span aria-hidden="true" className={cn('inline-block', ANCHO_SEGUNDO_BOTON)} />;
}

function AccionesComanda(props: AccionesProps) {
  const { comanda, puedeOperar, puedeMarcarListo, onEntregas } = props;
  const actua = puedeOperar || puedeMarcarListo;
  return (
    <div className="flex items-center justify-end gap-1 whitespace-nowrap">
      {comanda.estado === 'ABIERTA' && actua ? (
        <BotonEntregas id={comanda.id} onEntregas={onEntregas} />
      ) : (
        <BotonVerDetalle id={comanda.id} onEntregas={onEntregas} />
      )}
      <BotonSegundo {...props} />
      {puedeOperar && <AccionesSecundarias {...props} />}
    </div>
  );
}

/** Íconos de quien opera: modificar, cambiar mozo, reabrir (no si ya se facturó) y anular. */
function AccionesSecundarias(props: AccionesProps) {
  const { comanda, ocupado, onModificar, onReabrir, onAnular } = props;
  const abierta = comanda.estado === 'ABIERTA';
  const facturada = comanda.facturada === true;
  return (
    <>
      <BotonIcono
        etiqueta={`Modificar comanda #${comanda.id}`}
        title="Modificar"
        icono={Pencil}
        disabled={ocupado || !abierta}
        onClick={() => onModificar(comanda.id)}
      />
      <BotonCambiarMozo
        comanda={comanda}
        mozoActual={props.mozoActual}
        ocupado={ocupado}
        onCambiarMozo={props.onCambiarMozo}
      />
      <BotonIcono
        etiqueta={`Reabrir comanda #${comanda.id}`}
        title={facturada ? 'Ya está facturada' : 'Reabrir'}
        icono={RotateCcw}
        disabled={ocupado || comanda.estado !== 'CERRADA' || facturada}
        onClick={() => onReabrir(comanda.id)}
      />
      {abierta ? (
        <BotonIcono
          etiqueta={`Anular comanda #${comanda.id}`}
          title="Anular comanda"
          icono={Ban}
          className="px-2 text-danger-strong hover:bg-danger-subtle"
          disabled={ocupado}
          onClick={() => onAnular(comanda.id)}
        />
      ) : (
        <span aria-hidden="true" className="inline-block w-8" />
      )}
    </>
  );
}
