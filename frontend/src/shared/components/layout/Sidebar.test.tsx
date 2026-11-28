import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';

import { usarRoles } from '../../../test/sesionDePrueba';

import { Sidebar } from './Sidebar';

function renderizar() {
  render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>,
  );
}

function nombresDelMenu(): string[] {
  const menu = screen.getByRole('navigation', { name: 'Módulos del restaurante' });
  return Array.from(menu.querySelectorAll('a')).map((enlace) => enlace.textContent ?? '');
}

function grupo(nombre: string): string[] {
  const lista = screen.getByRole('list', { name: nombre });
  return Array.from(lista.querySelectorAll('a')).map((enlace) => enlace.textContent ?? '');
}

it('el encargado ve Inicio primero y los módulos en Operación y Configuración', () => {
  usarRoles(['ENCARGADO']);
  renderizar();

  expect(nombresDelMenu()).toEqual([
    'Inicio',
    'Atención al Público',
    'Reservas',
    'Pagos',
    'Reportes',
    'Productos y Carta',
    'Menús y Promociones',
    'Salón, Mozos y Chefs',
  ]);
  expect(grupo('Operación')).toEqual([
    'Inicio',
    'Atención al Público',
    'Reservas',
    'Pagos',
    'Reportes',
  ]);
  expect(grupo('Configuración')).toEqual([
    'Productos y Carta',
    'Menús y Promociones',
    'Salón, Mozos y Chefs',
  ]);
  expect(screen.getByText('Operación')).toBeInTheDocument();
  expect(screen.getByText('Configuración')).toBeInTheDocument();
});

it('el mozo no ve Reportes', () => {
  usarRoles(['MOZO']);
  renderizar();

  expect(nombresDelMenu()).toEqual([
    'Inicio',
    'Atención al Público',
    'Reservas',
    'Pagos',
    'Productos y Carta',
    'Menús y Promociones',
    'Salón, Mozos y Chefs',
  ]);
});

it('el chef no ve Salón, Pagos ni Reportes', () => {
  usarRoles(['CHEF']);
  renderizar();

  expect(nombresDelMenu()).toEqual([
    'Inicio',
    'Atención al Público',
    'Reservas',
    'Productos y Carta',
    'Menús y Promociones',
  ]);
});

it('un usuario con dos roles ve la unión de los menús', () => {
  usarRoles(['MOZO', 'CHEF']);
  renderizar();

  expect(nombresDelMenu()).toContain('Pagos');
  expect(nombresDelMenu()).not.toContain('Reportes');
});

it('ya no muestra el grupo Ayuda: la guía y el estado del backend quedan solo como rutas', () => {
  usarRoles(['ENCARGADO']);
  renderizar();

  expect(screen.queryByText('Ayuda')).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Guía de componentes/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Estado del backend/ })).not.toBeInTheDocument();
});

it('muestra el nombre del restaurante y colapsada nombra cada enlace sin títulos de grupo', () => {
  usarRoles(['ENCARGADO']);
  render(
    <MemoryRouter>
      <Sidebar colapsada />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'Fogón del Valle · Ir al inicio' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/');
  expect(screen.queryByText('Operación')).not.toBeInTheDocument();
});

it('Inicio solo queda activo en la ruta raíz', () => {
  usarRoles(['ENCARGADO']);
  render(
    <MemoryRouter initialEntries={['/reservas']}>
      <Sidebar />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('link', { name: 'Reservas' })).toHaveAttribute('aria-current', 'page');
});
