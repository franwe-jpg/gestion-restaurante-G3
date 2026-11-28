import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '../../../shared/components/ui/toast';
import {
  cerrarComanda,
  generarFactura,
  listarComandasPorFacturar,
  listarMediosPago,
  previsualizarFactura,
} from '../api';
import type { ComandaPorFacturar, Factura, FacturaPrevia, MedioPago } from '../types';

import { FacturarComandaDialog } from './FacturarComandaDialog';

vi.mock('../api');

const EFECTIVO: MedioPago = {
  id: 1,
  nombre: 'Efectivo',
  tipo: 'EFECTIVO',
  descripcion: null,
  estado: 'HABILITADO',
};

const PREVIA: FacturaPrevia = {
  comanda_id: 12,
  fecha_emision: '2026-11-05T15:00:00Z',
  total: '7101.00',
  detalles: [
    {
      producto_id: 3,
      menu_ejecutivo_id: null,
      descripcion: 'Milanesa',
      cantidad: 2,
      precio_unitario: '1500.50',
      descuento: '100.00',
      subtotal: '2901.00',
    },
  ],
};

const FACTURA = { id: 1, comanda_id: 12, total: '7101.00' } as Factura;

const CERRADA_12: ComandaPorFacturar = {
  comanda_id: 12,
  estado: 'CERRADA',
  mesa_id: 3,
  mesa_numero: 3,
  sector: 'Salón principal',
  total: '7101.00',
};

const ABIERTA_15: ComandaPorFacturar = {
  comanda_id: 15,
  estado: 'ABIERTA',
  mesa_id: 6,
  mesa_numero: 6,
  sector: 'Terraza',
  total: '3000.00',
};

const OPCION_12 = 'Mesa 3 · Salón principal — Comanda #12';
const OPCION_15 = 'Mesa 6 · Terraza — Comanda #15';

function abrir(comandaInicial?: string) {
  const onGenerada = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <ToastProvider>
      <FacturarComandaDialog
        onGenerada={onGenerada}
        onOpenChange={onOpenChange}
        comandaInicial={comandaInicial}
      />
    </ToastProvider>,
  );
  return { onGenerada, onOpenChange };
}

async function elegir(opcion: string) {
  fireEvent.click(await screen.findByRole('radio', { name: new RegExp(opcion) }));
}

async function verFactura() {
  await elegir(OPCION_12);
  fireEvent.click(screen.getByRole('button', { name: 'Ver factura' }));
  await screen.findByText(/Total a pagar/);
}

beforeEach(() => {
  vi.mocked(listarMediosPago).mockResolvedValue({
    datos: { items: [EFECTIVO], total: 1, limit: 50, offset: 0 },
    exito: true,
  });
  vi.mocked(previsualizarFactura).mockResolvedValue({ datos: PREVIA, exito: true });
  vi.mocked(listarComandasPorFacturar).mockResolvedValue({
    datos: [CERRADA_12, ABIERTA_15],
    exito: true,
  });
});

// Desmonta antes de resetear: con una comanda inicial, el selector de medios se monta al llegar
// la vista previa y su efecto no debe llamar a un mock ya reseteado (`undefined`).
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('FacturarComandaDialog (HU-M6-01)', () => {
  it('muestra el detalle, la fecha y el total de la comanda (CA1)', async () => {
    abrir();

    await verFactura();

    expect(previsualizarFactura).toHaveBeenCalledWith(12);
    expect(screen.getByText('Milanesa')).toBeInTheDocument();
    expect(screen.getByText('$ 2.901,00')).toBeInTheDocument();
    expect(screen.getByText('Total a pagar: $ 7.101,00')).toBeInTheDocument();
    expect(screen.getByLabelText(/Importe/)).toHaveValue('7101.00');
  });

  it('confirma la factura con el primer cobro y avisa (CA2)', async () => {
    vi.mocked(generarFactura).mockResolvedValue({ datos: FACTURA, exito: true });
    const { onGenerada } = abrir();
    await verFactura();

    await screen.findByRole('option', { name: 'Efectivo' });
    fireEvent.change(screen.getByLabelText(/Medio de pago/), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText(/Importe/), { target: { value: '1000,5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(onGenerada).toHaveBeenCalled());
    expect(generarFactura).toHaveBeenCalledWith({
      comanda_id: 12,
      cobro: { medio_pago_id: 1, monto: '1000.50' },
    });
  });

  it('cierra con Cancelar sin generar nada', () => {
    const { onOpenChange } = abrir();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(generarFactura).not.toHaveBeenCalled();
  });
});

describe('FacturarComandaDialog: avisos y validaciones (HU-M6-01)', () => {
  it('muestra el aviso del servidor si la comanda no está cerrada (CA3)', async () => {
    vi.mocked(previsualizarFactura).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'La comanda no está cerrada',
    });
    abrir();

    await elegir(OPCION_12);
    fireEvent.click(screen.getByRole('button', { name: 'Ver factura' }));

    expect(await screen.findByText('La comanda no está cerrada')).toBeInTheDocument();
    expect(screen.queryByText(/Total a pagar/)).not.toBeInTheDocument();
  });

  it('muestra el aviso del servidor si la comanda ya fue facturada (CA5)', async () => {
    vi.mocked(generarFactura).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'La comanda ya fue facturada',
    });
    const { onGenerada } = abrir();
    await verFactura();

    await screen.findByRole('option', { name: 'Efectivo' });
    fireEvent.change(screen.getByLabelText(/Medio de pago/), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('La comanda ya fue facturada')).toBeInTheDocument();
    expect(onGenerada).not.toHaveBeenCalled();
  });

  it('pide elegir una comanda y no consulta sin elección', async () => {
    abrir();
    await screen.findByRole('radio', { name: new RegExp(OPCION_12) });

    fireEvent.click(screen.getByRole('button', { name: 'Ver factura' }));

    expect(await screen.findByText('Elegí una comanda.')).toBeInTheDocument();
    expect(previsualizarFactura).not.toHaveBeenCalled();
  });

  it('valida medio de pago e importe antes de enviar', async () => {
    abrir();
    await verFactura();

    fireEvent.change(screen.getByLabelText(/Importe/), { target: { value: '9999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(screen.getByText('Elegí un medio de pago.')).toBeInTheDocument();
    expect(
      screen.getByText('El importe no puede superar el total de la factura.'),
    ).toBeInTheDocument();
    expect(generarFactura).not.toHaveBeenCalled();
  });
});

describe('FacturarComandaDialog desde el enlace de Atención (S4-03)', () => {
  it('carga la vista previa de la comanda inicial sin pedir el número (E08)', async () => {
    abrir('12');
    expect(await screen.findByText(/Total a pagar/)).toBeInTheDocument();
    expect(previsualizarFactura).toHaveBeenCalledWith(12);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('una comanda inexistente muestra el 404 y permite elegir otra (E09)', async () => {
    vi.mocked(previsualizarFactura).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'Comanda no encontrada',
    });
    abrir('99');
    expect(await screen.findByRole('alert')).toHaveTextContent('Comanda no encontrada');
    expect(await screen.findByRole('radio', { name: new RegExp(OPCION_12) })).not.toBeChecked();
  });

  it('una comanda ya facturada muestra el error y no genera otra factura (E11)', async () => {
    vi.mocked(previsualizarFactura).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'La comanda ya tiene factura',
    });
    abrir('12');
    expect(await screen.findByRole('alert')).toHaveTextContent('La comanda ya tiene factura');
    expect(generarFactura).not.toHaveBeenCalled();
  });

  it('sin comanda inicial muestra la lista sin nada elegido (E14)', async () => {
    abrir();
    expect(await screen.findByRole('radio', { name: new RegExp(OPCION_12) })).not.toBeChecked();
    expect(previsualizarFactura).not.toHaveBeenCalled();
  });
});

describe('FacturarComandaDialog: lista de comandas por facturar', () => {
  it('muestra cada mesa con su sector, la comanda, el estado y el total', async () => {
    abrir();

    const opcion = await screen.findByRole('radio', { name: new RegExp(OPCION_15) });

    expect(opcion.closest('label')).toHaveTextContent('Abierta');
    expect(opcion.closest('label')).toHaveTextContent('$ 3.000,00');
    expect(
      screen.getByRole('radio', { name: new RegExp(OPCION_12) }).closest('label'),
    ).toHaveTextContent('Cerrada');
  });

  it('sin comandas pendientes informa «No hay comandas para facturar.»', async () => {
    vi.mocked(listarComandasPorFacturar).mockResolvedValue({ datos: [], exito: true });
    abrir();

    expect(await screen.findByText('No hay comandas para facturar.')).toBeInTheDocument();
  });
});

describe('FacturarComandaDialog: comanda abierta', () => {
  it('una comanda abierta avisa, se cierra al continuar y pasa al detalle', async () => {
    vi.mocked(cerrarComanda).mockResolvedValue({ datos: { id: 15 }, exito: true });
    vi.mocked(previsualizarFactura).mockResolvedValue({
      datos: { ...PREVIA, comanda_id: 15 },
      exito: true,
    });
    abrir();

    await elegir(OPCION_15);
    expect(
      screen.getByText(
        'La comanda #15 está abierta: al continuar se cerrará, se marcará todo como listo y entregado y se liberará la mesa 6.',
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar y ver factura' }));

    expect(await screen.findByText(/Total a pagar/)).toBeInTheDocument();
    expect(cerrarComanda).toHaveBeenCalledWith(15);
    expect(previsualizarFactura).toHaveBeenCalledWith(15);
  });

  it('si el cierre falla muestra el error y sigue en el paso 1', async () => {
    vi.mocked(cerrarComanda).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'Solo se puede cerrar una comanda ABIERTA',
    });
    abrir();

    await elegir(OPCION_15);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar y ver factura' }));

    expect(await screen.findByText('Solo se puede cerrar una comanda ABIERTA')).toBeInTheDocument();
    expect(previsualizarFactura).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: new RegExp(OPCION_15) })).toBeChecked();
  });

  it('una comanda cerrada no se vuelve a cerrar', async () => {
    abrir();

    await verFactura();

    expect(cerrarComanda).not.toHaveBeenCalled();
  });
});
