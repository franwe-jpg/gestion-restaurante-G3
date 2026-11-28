import { Alert } from '../../../shared/components/ui/alert';
import { Button } from '../../../shared/components/ui/button';
import { Dialog } from '../../../shared/components/ui/dialog';
import { FormField } from '../../../shared/components/ui/form-field';
import { Input } from '../../../shared/components/ui/input';
import { Select } from '../../../shared/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../shared/components/ui/table';
import { useApi } from '../../../shared/hooks/useApi';
import { formatearFechaHora, formatearMoneda } from '../../../shared/lib/format';
import { listarComandasPorFacturar, listarMediosPago } from '../api';
import type { ComandaPorFacturar, FacturaPrevia } from '../types';

import { SelectorDeComanda } from './SelectorDeComanda';
import { useFacturarComanda } from './useFacturarComanda';

export interface FacturarComandaDialogProps {
  onGenerada: () => void;
  onOpenChange: (abierto: boolean) => void;
  /** Comanda recibida por el enlace desde Atención o el mapa (`?comanda=`): salta al paso 2. */
  comandaInicial?: string;
}

type Formulario = ReturnType<typeof useFacturarComanda>;

const LIMITE_MEDIOS = 50;

function DetalleDeLaFactura({ previa }: { previa: FacturaPrevia }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        Comanda {previa.comanda_id} · Emisión {formatearFechaHora(previa.fecha_emision)}
      </p>
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
        Paso 2 de 2 · Detalle de la factura
      </p>
      <div className="overflow-x-auto rounded-md border border-slate-100">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Detalle</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right">Descuento</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {previa.detalles.map((linea, indice) => (
              <TableRow key={indice}>
                <TableCell>{linea.descripcion}</TableCell>
                <TableCell className="text-right tabular-nums">{linea.cantidad}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatearMoneda(Number(linea.precio_unitario))}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatearMoneda(Number(linea.descuento))}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {formatearMoneda(Number(linea.subtotal))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p
        aria-live="polite"
        className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-right text-base font-bold text-slate-900 tabular-nums sm:text-lg"
      >
        Total a pagar: {formatearMoneda(Number(previa.total))}
      </p>
    </div>
  );
}

function CamposDelCobro({ formulario }: { formulario: Formulario }) {
  const medios = useApi(() => listarMediosPago(LIMITE_MEDIOS, 0, false), 'medios-pago-facturar');
  const { errores } = formulario;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField id="factura-medio" label="Medio de pago" required error={errores.medioPago}>
        <Select
          id="factura-medio"
          value={formulario.medioPagoId}
          onChange={(evento) => formulario.setMedioPagoId(evento.target.value)}
        >
          <option value="">Elegí un medio de pago</option>
          {(medios.datos?.items ?? []).map((medio) => (
            <option key={medio.id} value={medio.id}>
              {medio.nombre}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField
        id="factura-importe"
        label="Importe"
        required
        hint="Primer cobro de la factura."
        error={errores.importe}
      >
        <Input
          id="factura-importe"
          inputMode="decimal"
          value={formulario.importe}
          onChange={(evento) => formulario.setImporte(evento.target.value)}
        />
      </FormField>
    </div>
  );
}

type ListaDeComandas = ReturnType<typeof useApi<ComandaPorFacturar[]>>;

function Contenido({ formulario, lista }: { formulario: Formulario; lista: ListaDeComandas }) {
  return (
    <div className="space-y-4">
      {formulario.errores.general && <Alert variant="danger">{formulario.errores.general}</Alert>}
      {formulario.previa === null ? (
        <SelectorDeComanda
          comandas={lista.datos}
          cargando={lista.cargando}
          error={lista.error}
          valor={formulario.comanda}
          onElegir={formulario.setComanda}
          errorCampo={formulario.errores.comanda}
        />
      ) : (
        <>
          <DetalleDeLaFactura previa={formulario.previa} />
          <CamposDelCobro formulario={formulario} />
        </>
      )}
    </div>
  );
}

/** Se monta solo mientras está abierto: cada apertura empieza eligiendo la comanda. */
export function FacturarComandaDialog({
  onGenerada,
  onOpenChange,
  comandaInicial,
}: FacturarComandaDialogProps) {
  const formulario = useFacturarComanda({ onGenerada, comandaInicial });
  const lista = useApi(listarComandasPorFacturar, 'comandas-por-facturar');
  const enVistaPrevia = formulario.previa === null;
  const abierta =
    lista.datos?.find((c) => String(c.comanda_id) === formulario.comanda)?.estado === 'ABIERTA';

  return (
    <Dialog
      open
      size="lg"
      onOpenChange={onOpenChange}
      title="Facturar comanda"
      footer={
        <>
          <Button variant="brand-outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() =>
              void (enVistaPrevia ? formulario.verFactura(abierta) : formulario.confirmar())
            }
            disabled={formulario.enviando}
          >
            {enVistaPrevia ? (abierta ? 'Cerrar y ver factura' : 'Ver factura') : 'Confirmar'}
          </Button>
        </>
      }
    >
      <Contenido formulario={formulario} lista={lista} />
    </Dialog>
  );
}
