import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usarRoles } from '../../test/sesionDePrueba';

import * as api from './inicio/api';
import { Inicio } from './Inicio';

vi.mock('./inicio/api', () => ({
  obtenerMapaDelLocal: vi.fn(),
  obtenerCajaDelDia: vi.fn(),
  hoyLocal: () => '2026-11-09',
}));

const CAJA = {
  fecha: '2026-11-09',
  por_medio_pago: [],
  total_cobrado: '0.00',
  adeudado: { cantidad_facturas: 0, monto: '0.00' },
};

function renderizar() {
  render(
    <MemoryRouter>
      <Inicio />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.obtenerMapaDelLocal).mockResolvedValue({ exito: true, datos: [] });
  vi.mocked(api.obtenerCajaDelDia).mockResolvedValue({ exito: true, datos: CAJA });
});

describe('Inicio: según el rol', () => {
  it('el encargado ve los dos accesos, el mapa y la caja', async () => {
    usarRoles(['ENCARGADO']);
    renderizar();

    expect(screen.getByRole('link', { name: 'Nueva comanda' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nueva reserva' })).toBeInTheDocument();
    expect(await screen.findByText('No hay mesas registradas')).toBeInTheDocument();
    expect(await screen.findByText('Todavía no hay cobros hoy')).toBeInTheDocument();
  });

  it('el mozo ve los accesos y el mapa, pero no la caja ni la solicita', async () => {
    usarRoles(['MOZO']);
    renderizar();

    expect(screen.getByRole('link', { name: 'Nueva comanda' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nueva reserva' })).toBeInTheDocument();
    expect(await screen.findByText('No hay mesas registradas')).toBeInTheDocument();
    expect(screen.queryByText('Todavía no hay cobros hoy')).not.toBeInTheDocument();
    expect(api.obtenerCajaDelDia).not.toHaveBeenCalled();
  });

  it('el chef no ve accesos de operación, ni mapa, ni caja y no solicita nada', async () => {
    usarRoles(['CHEF']);
    renderizar();

    expect(screen.getByRole('heading', { name: 'Panel de Administración' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nueva comanda' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nueva reserva' })).not.toBeInTheDocument();
    await waitFor(() => expect(api.obtenerMapaDelLocal).not.toHaveBeenCalled());
    expect(api.obtenerCajaDelDia).not.toHaveBeenCalled();
  });

  it('el chef ve Inicio con sus accesos (sin mapa) y la carta', () => {
    usarRoles(['CHEF']);
    renderizar();

    const accesos = screen.getByRole('heading', { name: 'Tus accesos' }).closest('div')
      ?.parentElement as HTMLElement;
    expect(within(accesos).getByRole('link', { name: /Atención al Público/ })).toHaveAttribute(
      'href',
      '/atencion',
    );
    expect(within(accesos).getByRole('link', { name: /Reservas/ })).toBeInTheDocument();
    expect(within(accesos).queryByRole('link', { name: /Pagos/ })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Plano del local' })).toBeNull();
  });

  it('el mozo ve el mapa y no la lista de accesos', async () => {
    usarRoles(['MOZO']);
    renderizar();

    expect(await screen.findByText('No hay mesas registradas')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tus accesos' })).toBeNull();
  });

  it('el chef ve la tarjeta «Carta» sin «Gestionar carta»', () => {
    usarRoles(['CHEF']);
    renderizar();

    const acciones = screen.getByRole('navigation', { name: 'Acciones de la carta' });
    expect(screen.getByRole('heading', { name: 'Carta' })).toBeInTheDocument();
    expect(acciones).toHaveTextContent('Compartir link');
    expect(screen.queryByRole('link', { name: 'Gestionar carta' })).not.toBeInTheDocument();
  });

  it('sin permiso de ver la carta no hay tarjeta y se invita a elegir un módulo', () => {
    usarRoles(['CHEF'], { puede: () => false });
    renderizar();

    expect(screen.queryByRole('heading', { name: 'Carta' })).not.toBeInTheDocument();
    expect(screen.getByText(/Elegí un módulo del menú lateral/)).toBeInTheDocument();
  });
});

describe('Inicio: columna de la derecha', () => {
  it('el encargado ve la caja y debajo la carta con todas sus acciones y «Gestionar carta»', async () => {
    usarRoles(['ENCARGADO']);
    renderizar();

    await screen.findByText('Todavía no hay cobros hoy');
    const columna = screen
      .getByRole('heading', { name: 'Estado de la caja' })
      .closest('.self-start');
    expect(columna).not.toBeNull();
    expect(columna).toContainElement(screen.getByRole('heading', { name: 'Carta' }));
    for (const nombre of ['Compartir link', 'Generar QR', 'Descargar PDF']) {
      expect(screen.getByRole('button', { name: nombre })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Ver carta pública' })).toHaveAttribute(
      'href',
      '/carta',
    );
    expect(screen.getByRole('link', { name: 'Gestionar carta' })).toHaveAttribute(
      'href',
      '/productos',
    );
  });

  it('el mozo ve la carta pero no «Gestionar carta»', () => {
    usarRoles(['MOZO']);
    renderizar();

    expect(screen.getByRole('heading', { name: 'Carta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gestionar carta' })).not.toBeInTheDocument();
  });
});
