import { ChefHat, HandPlatter } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { Dialog } from '../../../shared/components/ui/dialog';
import { cn } from '../../../shared/lib/utils';
import type { DetalleEntrega, EntregasComanda } from '../types';
import { unidadesDeLinea, type UnidadesDeLinea } from './unidadesDeLinea';
import { useCatalogoComanda } from './useCatalogoComanda';
import { useEntregas } from './useEntregas';

interface Props {
  id: number;
  /** Muestra los botones para registrar entregas (permiso COMANDAS_OPERAR). */
  puedeEntregar: boolean;
  /** Muestra los botones para marcar unidades listas en cocina (COMANDAS_MARCAR_LISTO). */
  puedeMarcarListo: boolean;
  onSalir: () => void;
}

type Etiqueta = 'Entregado' | 'Listo para servir' | 'Pendiente';

/** Con unidades listas se muestra cada estado presente; si no, solo el dominante. */
function etiquetasDeLinea({ entregadas, listas, pendientes }: UnidadesDeLinea): Etiqueta[] {
  if (listas === 0) return [pendientes === 0 ? 'Entregado' : 'Pendiente'];
  const etiquetas: Etiqueta[] = [];
  if (entregadas > 0) etiquetas.push('Entregado');
  etiquetas.push('Listo para servir');
  if (pendientes > 0) etiquetas.push('Pendiente');
  return etiquetas;
}

const VARIANTE: Record<Etiqueta, 'success' | 'info' | 'warning'> = {
  Entregado: 'success',
  'Listo para servir': 'info',
  Pendiente: 'warning',
};

function InsigniasDeLinea({ unidades }: { unidades: UnidadesDeLinea }) {
  return (
    <span className="flex flex-wrap gap-1">
      {etiquetasDeLinea(unidades).map((etiqueta) => (
        <Badge key={etiqueta} variant={VARIANTE[etiqueta]}>
          {etiqueta}
        </Badge>
      ))}
    </span>
  );
}

interface EtapaProps {
  titulo: string;
  responsable: string;
  icono: LucideIcon;
  progreso: string;
  /** Hay botones: el panel se resalta para que se vea quién tiene que pulsar. */
  activa: boolean;
  children?: ReactNode;
}

/** Un paso de la línea (cocina o servicio): quién lo marca, cuánto va y, si corresponde, los botones. */
function Etapa({ titulo, responsable, icono: Icono, progreso, activa, children }: EtapaProps) {
  return (
    <section
      aria-label={titulo}
      className={cn(
        'min-w-0 space-y-2 rounded-md border p-2.5',
        activa ? 'border-brand-border bg-brand-subtle' : 'border-slate-200 bg-slate-50',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
          {titulo}
          <span className="text-xs font-normal text-slate-500">· {responsable}</span>
        </span>
        <span className="text-sm tabular-nums">{progreso}</span>
      </div>
      {children}
    </section>
  );
}

interface FilaProps {
  detalle: DetalleEntrega;
  nombre: string;
  bloqueado: boolean;
  puedeEntregar: boolean;
  puedeMarcarListo: boolean;
  onEntregar: (valor: number) => void;
  onMarcarListo: (valor: number) => void;
}

function EntregaFila(props: FilaProps) {
  const unidades = unidadesDeLinea(props.detalle);
  return (
    <li className="space-y-2 rounded-lg border border-slate-200 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="min-w-0 flex-1 break-words font-medium">{props.nombre}</span>
        <InsigniasDeLinea unidades={unidades} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <EtapaCocina {...props} unidades={unidades} />
        <EtapaServicio {...props} />
      </div>
    </li>
  );
}

/** Cocina: solo quien tiene `COMANDAS_MARCAR_LISTO` (chef y encargado) ve los botones. */
function EtapaCocina({
  detalle,
  nombre,
  bloqueado,
  puedeMarcarListo,
  onMarcarListo,
  unidades,
}: FilaProps & { unidades: UnidadesDeLinea }) {
  const { cantidad, cantidad_entregada: entregadas } = detalle;
  return (
    <Etapa
      titulo="Cocina"
      responsable="marca el chef"
      icono={ChefHat}
      progreso={`Listos: ${entregadas + unidades.listas} de ${cantidad}`}
      activa={puedeMarcarListo}
    >
      {puedeMarcarListo && (
        <BotonesDeListo
          nombre={nombre}
          cantidad={cantidad}
          unidades={unidades}
          bloqueado={bloqueado}
          onCambiar={onMarcarListo}
        />
      )}
    </Etapa>
  );
}

/** Servicio: solo quien tiene `COMANDAS_OPERAR` (mozo y encargado) ve los botones. */
function EtapaServicio({ detalle, nombre, bloqueado, puedeEntregar, onEntregar }: FilaProps) {
  const { cantidad, cantidad_entregada: entregadas } = detalle;
  return (
    <Etapa
      titulo="Servicio"
      responsable="marca el mozo"
      icono={HandPlatter}
      progreso={`Entregados: ${entregadas} de ${cantidad}`}
      activa={puedeEntregar}
    >
      {puedeEntregar && (
        <BotonesDeEntrega
          nombre={nombre}
          entregadas={entregadas}
          cantidad={cantidad}
          bloqueado={bloqueado}
          onCambiar={onEntregar}
        />
      )}
    </Etapa>
  );
}

interface Accion {
  texto: string;
  /** Texto accesible del botón. */
  etiqueta: string;
  deshabilitado: boolean;
  valor: number;
}

/** − y + de una unidad y el botón que completa la línea; se acomodan si el ancho no alcanza. */
function Botones({
  acciones,
  onCambiar,
}: {
  acciones: Accion[];
  onCambiar: (valor: number) => void;
}) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {acciones.map(({ texto, etiqueta, deshabilitado, valor }) => (
        <Button
          key={texto}
          variant="brand-outline"
          size="sm"
          className={texto.length === 1 ? 'w-9 px-0 text-base' : undefined}
          aria-label={etiqueta}
          disabled={deshabilitado}
          onClick={() => onCambiar(valor)}
        >
          {texto}
        </Button>
      ))}
    </span>
  );
}

function BotonesDeListo({
  nombre,
  cantidad,
  unidades,
  bloqueado,
  onCambiar,
}: {
  nombre: string;
  cantidad: number;
  unidades: UnidadesDeLinea;
  bloqueado: boolean;
  onCambiar: (valor: number) => void;
}) {
  const { entregadas, listas, pendientes } = unidades;
  const hechas = entregadas + listas;
  const sinPendientes = bloqueado || pendientes === 0;
  const acciones: Accion[] = [
    {
      texto: '−',
      etiqueta: `Quitar una unidad lista de ${nombre}`,
      deshabilitado: bloqueado || listas === 0,
      valor: hechas - 1,
    },
    {
      texto: '+',
      etiqueta: `Marcar una unidad lista de ${nombre}`,
      deshabilitado: sinPendientes,
      valor: hechas + 1,
    },
    {
      texto: 'Todo listo',
      etiqueta: `Marcar todo listo de ${nombre}`,
      deshabilitado: sinPendientes,
      valor: cantidad,
    },
  ];
  return <Botones acciones={acciones} onCambiar={onCambiar} />;
}

function BotonesDeEntrega({
  nombre,
  entregadas,
  cantidad,
  bloqueado,
  onCambiar,
}: {
  nombre: string;
  entregadas: number;
  cantidad: number;
  bloqueado: boolean;
  onCambiar: (valor: number) => void;
}) {
  const completa = bloqueado || entregadas === cantidad;
  const acciones: Accion[] = [
    {
      texto: '−',
      etiqueta: `Restar una unidad de ${nombre}`,
      deshabilitado: bloqueado || entregadas === 0,
      valor: entregadas - 1,
    },
    {
      texto: '+',
      etiqueta: `Sumar una unidad de ${nombre}`,
      deshabilitado: completa,
      valor: entregadas + 1,
    },
    {
      texto: 'Entregar todo',
      etiqueta: `Entregar todo de ${nombre}`,
      deshabilitado: completa,
      valor: cantidad,
    },
  ];
  return <Botones acciones={acciones} onCambiar={onCambiar} />;
}

function Avisos({
  datos,
  error,
  puedeCambiar,
}: {
  datos: EntregasComanda | null;
  error: string;
  puedeCambiar: boolean;
}) {
  const completa = datos !== null && datos.detalles.every((d) => d.estado_entrega === 'ENTREGADO');
  return (
    <>
      {!datos && !error && <p role="status">Cargando entregas…</p>}
      {error && <p role="alert">{error}</p>}
      {completa && <p>No falta servir nada</p>}
      {puedeCambiar && datos && datos.estado !== 'ABIERTA' && (
        <p className="text-sm text-slate-600">
          La comanda está {datos.estado}: se muestra solo para consulta.
        </p>
      )}
    </>
  );
}

/**
 * Entregas de una comanda ABIERTA. Si la comanda está CERRADA o ANULADA (o todavía no cargó),
 * es el detalle de solo lectura: las líneas sin ningún control.
 */
export function EntregasComandaDialog({ id, puedeEntregar, puedeMarcarListo, onSalir }: Props) {
  const { datos, error, enviando, registrar, marcarListo } = useEntregas(id);
  const { nombreDe } = useCatalogoComanda();
  const abierta = datos?.estado === 'ABIERTA';
  const soloLectura = datos !== null && !abierta;
  const bloqueado = enviando || !abierta;
  return (
    <Dialog
      open
      size="lg"
      title={`${(puedeEntregar || puedeMarcarListo) && !soloLectura ? 'Entregas' : 'Detalle'} de la comanda #${id}`}
      onOpenChange={(abierto) => {
        if (!abierto) onSalir();
      }}
    >
      <div className="space-y-4">
        <Avisos datos={datos} error={error} puedeCambiar={puedeEntregar || puedeMarcarListo} />
        {datos && (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {datos.detalles.map((detalle) => (
              <EntregaFila
                key={detalle.id}
                detalle={detalle}
                nombre={nombreDe(detalle)}
                bloqueado={bloqueado}
                puedeEntregar={puedeEntregar && abierta}
                puedeMarcarListo={puedeMarcarListo && abierta}
                onEntregar={(valor) => void registrar(detalle.id, valor)}
                onMarcarListo={(valor) => void marcarListo(detalle.id, valor)}
              />
            ))}
          </ul>
        )}
        <Button variant="brand-outline" onClick={onSalir}>
          Volver
        </Button>
      </div>
    </Dialog>
  );
}
