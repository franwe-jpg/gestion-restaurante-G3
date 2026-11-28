import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Mesa, Sector } from '../types';

import { SectoresConMesas, type AccionesDeMesas } from './SectoresConMesas';

const SALON: Sector = {
  id: 1,
  nombre: 'Salón principal',
  descripcion: 'Planta baja',
  estado: 'HABILITADO',
};
const BARRA: Sector = { id: 2, nombre: 'Barra', descripcion: null, estado: 'DESHABILITADO' };

const MESA: Mesa = {
  id: 7,
  numero: 9,
  capacidad: 4,
  sector: { id: 1, nombre: 'Salón principal' },
  estado: 'LIBRE',
};

const SIN_ACCIONES: AccionesDeMesas = { cargando: false, error: null, onReintentar: vi.fn() };

describe('SectoresConMesas', () => {
  it('lista los sectores con su cantidad de mesas y estado, plegados', () => {
    render(
      <SectoresConMesas sectores={[SALON, BARRA]} mesas={[MESA]} accionesMesas={SIN_ACCIONES} />,
    );

    expect(screen.getByRole('button', { name: /Salón principal/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByText('1 mesa')).toBeInTheDocument();
    expect(screen.getByText('0 mesas')).toBeInTheDocument();
    expect(screen.getByText('Deshabilitado')).toBeInTheDocument();
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('al desplegar muestra las mesas del sector con sus acciones', () => {
    const onEditar = vi.fn();
    const onAbrirComanda = vi.fn();
    render(
      <SectoresConMesas
        sectores={[SALON]}
        mesas={[MESA]}
        accionesMesas={{ ...SIN_ACCIONES, onEditar, onEliminar: vi.fn(), onAbrirComanda }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Salón principal/ }));
    const detalle = screen.getByRole('region', { name: 'Mesas de Salón principal' });

    fireEvent.click(within(detalle).getByRole('button', { name: 'Editar la mesa 9' }));
    fireEvent.click(within(detalle).getByRole('button', { name: 'Abrir comanda en la mesa 9' }));
    expect(onEditar).toHaveBeenCalledWith(MESA);
    expect(onAbrirComanda).toHaveBeenCalledWith(MESA);
  });
});

describe('SectoresConMesas: acciones y estados', () => {
  it('las acciones de sector solo aparecen con onEditar y onEliminar; la baja solo si está habilitado', () => {
    const onEditar = vi.fn();
    const onEliminar = vi.fn();
    render(
      <SectoresConMesas
        sectores={[SALON, BARRA]}
        mesas={[]}
        onEditar={onEditar}
        onEliminar={onEliminar}
        accionesMesas={SIN_ACCIONES}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Editar «Barra»' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar «Salón principal»' }));
    expect(screen.queryByRole('button', { name: 'Eliminar «Barra»' })).toBeNull();
    expect(onEditar).toHaveBeenCalledWith(BARRA);
    expect(onEliminar).toHaveBeenCalledWith(SALON);
  });

  it('muestra carga, vacío y error con reintento', () => {
    const onReintentar = vi.fn();
    const { rerender } = render(
      <SectoresConMesas sectores={[]} mesas={[]} cargando accionesMesas={SIN_ACCIONES} />,
    );
    expect(screen.getByRole('status', { name: 'Cargando sectores' })).toBeInTheDocument();

    rerender(<SectoresConMesas sectores={[]} mesas={[]} accionesMesas={SIN_ACCIONES} />);
    expect(screen.getByText('No hay sectores disponibles')).toBeInTheDocument();

    rerender(
      <SectoresConMesas
        sectores={[]}
        mesas={[]}
        error="Sin conexión"
        onReintentar={onReintentar}
        accionesMesas={SIN_ACCIONES}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onReintentar).toHaveBeenCalled();
  });
});
