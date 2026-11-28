import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';

import { ConfirmContext } from '../ui/confirm-context';

import * as api from './api';
import { OpcionesDeMesaOcupada, type MesaConComanda } from './OpcionesDeMesaOcupada';

vi.mock('./api', () => ({ cerrarComanda: vi.fn() }));

const ELECCION: MesaConComanda = {
  mesa: {
    id: 6,
    numero: 6,
    capacidad: 4,
    sector: { id: 1, nombre: 'Salón principal' },
    estado: 'OCUPADA',
    estadoVisible: 'OCUPADA',
  },
  comandaId: 1513,
};

function Ubicacion() {
  const ubicacion = useLocation();
  return <p data-testid="ubicacion">{ubicacion.pathname + ubicacion.search}</p>;
}

interface Opciones {
  eleccion?: MesaConComanda | null;
  aceptar?: boolean;
  puedeOperar?: boolean;
  puedeFacturar?: boolean;
  onCerrar?: () => void;
}

function abrir({
  eleccion = ELECCION,
  aceptar = true,
  puedeOperar = true,
  puedeFacturar = true,
  onCerrar = vi.fn(),
}: Opciones = {}) {
  const confirmar = vi.fn().mockResolvedValue(aceptar);
  render(
    <MemoryRouter initialEntries={['/']}>
      <ConfirmContext.Provider value={confirmar}>
        <OpcionesDeMesaOcupada
          eleccion={eleccion}
          puedeOperar={puedeOperar}
          puedeFacturar={puedeFacturar}
          onVerDetalle={vi.fn()}
          onCerrar={onCerrar}
        />
      </ConfirmContext.Provider>
      <Ubicacion />
    </MemoryRouter>,
  );
  return confirmar;
}

const botonCerrarYFacturar = () => screen.getByRole('button', { name: /Cerrar y facturar/ });

beforeEach(() => {
  vi.resetAllMocks();
});

it('confirma, cierra completando las entregas y abre Pagos con la comanda', async () => {
  vi.mocked(api.cerrarComanda).mockResolvedValue({ exito: true, datos: { id: 1513 } });
  const confirmar = abrir();

  expect(screen.getByRole('dialog', { name: 'Mesa 6 · Comanda #1513' })).toBeInTheDocument();
  fireEvent.click(botonCerrarYFacturar());

  await waitFor(() =>
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/pagos?comanda=1513'),
  );
  expect(confirmar).toHaveBeenCalledWith(
    expect.objectContaining({
      descripcion:
        'Se marcará todo como listo y entregado, se cerrará la comanda #1513 y se liberará la mesa 6.',
    }),
  );
  expect(api.cerrarComanda).toHaveBeenCalledWith(1513);
});

it('si se cancela la confirmación no cierra ni navega', async () => {
  const confirmar = abrir({ aceptar: false });

  fireEvent.click(botonCerrarYFacturar());

  await waitFor(() => expect(confirmar).toHaveBeenCalled());
  expect(api.cerrarComanda).not.toHaveBeenCalled();
  expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/);
});

it('si el cierre falla muestra el error en el diálogo y no navega', async () => {
  vi.mocked(api.cerrarComanda).mockResolvedValue({
    exito: false,
    datos: null,
    error: 'Solo se puede cerrar una comanda ABIERTA',
  });
  abrir();

  fireEvent.click(botonCerrarYFacturar());

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Solo se puede cerrar una comanda ABIERTA',
  );
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/);
});

it('«Cerrar y facturar» exige operar comandas y pagos', () => {
  abrir({ puedeFacturar: false });

  expect(screen.getByRole('button', { name: /Entregas y servicio/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Cerrar y facturar/ })).toBeNull();
});

it('sin operar comandas no ofrece cerrar ni entregas, solo el detalle', () => {
  abrir({ puedeOperar: false });

  expect(
    screen.queryByRole('button', { name: /Cerrar y facturar|Entregas y servicio/ }),
  ).toBeNull();
  expect(screen.getByRole('button', { name: 'Ver detalle' })).toBeInTheDocument();
});

it('al cerrar avisa y sin elección no muestra nada', () => {
  const onCerrar = vi.fn();
  abrir({ onCerrar });
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal' }));
  expect(onCerrar).toHaveBeenCalled();
});

it('sin elección el diálogo no se muestra', () => {
  abrir({ eleccion: null });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
