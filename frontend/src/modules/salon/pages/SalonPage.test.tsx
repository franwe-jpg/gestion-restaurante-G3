import { fireEvent, render as renderBase, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmContext } from '../../../shared/components/ui/confirm-context';
import { ToastProvider } from '../../../shared/components/ui/toast';
import {
  crearMesa,
  crearMozo,
  crearSector,
  eliminarMesa,
  eliminarMozo,
  eliminarSector,
  listarMesas,
  listarMozos,
  listarSectores,
  listarSectoresHabilitados,
  modificarMesa,
  modificarMozo,
  modificarSector,
} from '../api';
import type { Mesa, Mozo, Sector } from '../types';

import { SalonPage } from './SalonPage';

vi.mock('../api');

// SalonPage usa useNavigate (enlace Mesa → Comanda): toda prueba necesita un router.
function render(ui: ReactElement) {
  return renderBase(ui, { wrapper: MemoryRouter });
}

function UbicacionActual() {
  const ubicacion = useLocation();
  return <p data-testid="ubicacion">{ubicacion.pathname + ubicacion.search}</p>;
}

const SALON: Sector = {
  id: 1,
  nombre: 'Salón principal',
  descripcion: 'Planta baja',
  estado: 'HABILITADO',
};

const TERRAZA: Sector = {
  id: 2,
  nombre: 'Terraza',
  descripcion: 'Al aire libre',
  estado: 'HABILITADO',
};

const RESERVADO: Sector = {
  id: 3,
  nombre: 'Reservado',
  descripcion: null,
  estado: 'DESHABILITADO',
};

const MESA_SALON: Mesa = {
  id: 1,
  numero: 1,
  capacidad: 2,
  sector: { id: 1, nombre: 'Salón principal' },
  estado: 'LIBRE',
};

const MESA_TERRAZA: Mesa = {
  id: 2,
  numero: 1,
  capacidad: 6,
  sector: { id: 2, nombre: 'Terraza' },
  estado: 'OCUPADA',
};

const MESA_CREADA: Mesa = {
  id: 1,
  numero: 13,
  capacidad: 4,
  sector: { id: 1, nombre: 'Salón principal' },
  estado: 'LIBRE',
};

function listado(items: Sector[], total = items.length) {
  return { datos: { items, total, limit: 50, offset: 0 }, exito: true };
}

function paginaMesas(items: Mesa[], total = items.length) {
  return { datos: { items, total, limit: 50, offset: 0 }, exito: true };
}

function paginaMozos(items: Mozo[], total = items.length) {
  return { datos: { items, total, limit: 50, offset: 0 }, exito: true };
}

function renderConToasts() {
  return render(
    <ToastProvider>
      <SalonPage />
    </ToastProvider>,
  );
}

function renderConConfirmacion(aceptado = true) {
  const confirmar = vi.fn().mockResolvedValue(aceptado);
  render(
    <ToastProvider>
      <ConfirmContext.Provider value={confirmar}>
        <SalonPage />
      </ConfirmContext.Provider>
    </ToastProvider>,
  );
  return confirmar;
}

async function abrirMesa(sectoresHabilitados: Sector[] = [SALON]) {
  vi.mocked(listarSectoresHabilitados).mockResolvedValue({
    datos: { items: sectoresHabilitados, total: sectoresHabilitados.length, limit: 100, offset: 0 },
    exito: true,
  });
  fireEvent.click(screen.getByRole('button', { name: 'Nueva mesa' }));
  await screen.findByLabelText(/Número/);
}

async function abrirEdicion(nombre = 'Terraza') {
  render(<SalonPage />);
  fireEvent.click(await screen.findByRole('button', { name: `Editar «${nombre}»` }));
  return screen.findByRole('heading', { name: 'Editar sector' });
}

function prepararGuardadoExitoso() {
  const modificado = { ...TERRAZA, nombre: 'Salón central', descripcion: 'Planta alta' };
  vi.mocked(listarSectores)
    .mockResolvedValueOnce(listado([TERRAZA]))
    .mockResolvedValue(listado([modificado]));
  vi.mocked(modificarSector).mockResolvedValue({ datos: modificado, exito: true });
}

function conSectores() {
  vi.mocked(listarSectores).mockResolvedValue(listado([SALON, TERRAZA]));
}

/** Despliega un sector de «Sectores y mesas» y devuelve el detalle de sus mesas. */
async function desplegar(sector: Sector = SALON) {
  fireEvent.click(
    await screen.findByRole('button', { name: new RegExp(sector.nombre), expanded: false }),
  );
  return screen.findByRole('region', { name: `Mesas de ${sector.nombre}` });
}

beforeEach(() => {
  vi.mocked(listarSectores).mockResolvedValue(listado([]));
  vi.mocked(listarMesas).mockResolvedValue(paginaMesas([]));
  vi.mocked(listarMozos).mockResolvedValue(paginaMozos([]));
});

afterEach(() => {
  vi.resetAllMocks();
});

describe('SalonPage: listado de sectores', () => {
  it('muestra la tabla con los datos de los sectores (CA 1 de #36)', async () => {
    vi.mocked(listarSectores).mockResolvedValue(listado([SALON, TERRAZA, RESERVADO]));

    render(<SalonPage />);

    expect(await screen.findByText('Salón principal')).toBeInTheDocument();
    expect(screen.getByText('Terraza')).toBeInTheDocument();
    expect(screen.getByText('Planta baja')).toBeInTheDocument();
    expect(screen.getByText('Al aire libre')).toBeInTheDocument();
    expect(screen.getByText('Reservado')).toBeInTheDocument();
    expect(screen.getByText('Deshabilitado')).toBeInTheDocument();
    expect(screen.getAllByText('0 mesas')).toHaveLength(3);
  });

  it('sin sectores informa «No hay sectores disponibles» (CA 2 de #36)', async () => {
    render(<SalonPage />);

    expect(await screen.findByText('No hay sectores disponibles')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar «/ })).toBeNull();
  });

  it('muestra los sectores ordenados por nombre (CA 3 de #36)', async () => {
    vi.mocked(listarSectores).mockResolvedValue(listado([RESERVADO, SALON, TERRAZA]));

    render(<SalonPage />);
    await screen.findByText('Reservado');

    const lista = screen.getByRole('list', { name: 'Listado de sectores y mesas' });
    const nombres = within(lista)
      .getAllByRole('button', { expanded: false })
      .map((boton) => boton.querySelector('.uppercase')?.textContent);

    expect(nombres).toEqual(['Reservado', 'Salón principal', 'Terraza']);
  });

  it('muestra el error de carga y permite reintentar', async () => {
    vi.mocked(listarSectores).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'No se pudo conectar con el backend',
    });

    render(<SalonPage />);

    expect(await screen.findByText('No se pudo conectar con el backend')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => expect(listarSectores).toHaveBeenCalledTimes(2));
  });
});

describe('SalonPage: paginación', () => {
  it('muestra los controles y pide la página siguiente con offset 50 (escenario Paginación)', async () => {
    vi.mocked(listarSectores).mockResolvedValue({
      datos: { items: [SALON], total: 120, limit: 50, offset: 0 },
      exito: true,
    });

    render(<SalonPage />);
    expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));

    await waitFor(() => expect(listarSectores).toHaveBeenCalledWith(50, 50));
  });
});

describe('SalonPage: edición de sector', () => {
  it('abre el diálogo precargado desde la fila (escenario Editar desde la fila)', async () => {
    vi.mocked(listarSectores).mockResolvedValue(listado([TERRAZA]));

    await abrirEdicion();

    expect(screen.getByLabelText(/Nombre/)).toHaveValue('Terraza');
    expect(screen.getByLabelText(/Descripción/)).toHaveValue('Al aire libre');
    expect(modificarSector).not.toHaveBeenCalled();
  });

  it('guarda la modificación, cierra el diálogo y recarga la tabla (CA 1 de #34)', async () => {
    prepararGuardadoExitoso();
    renderConToasts();
    fireEvent.click(await screen.findByRole('button', { name: 'Editar «Terraza»' }));
    await screen.findByRole('heading', { name: 'Editar sector' });
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'Salón central' } });
    fireEvent.change(screen.getByLabelText(/Descripción/), { target: { value: 'Planta alta' } });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Sector modificado')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(modificarSector).toHaveBeenCalledWith(2, {
      nombre: 'Salón central',
      descripcion: 'Planta alta',
    });
    expect(await screen.findByText('Salón central')).toBeInTheDocument();
    expect(listarSectores).toHaveBeenCalledTimes(2);
  });
});

describe('SalonPage: edición de sector: validaciones', () => {
  it('con el nombre vacío no guarda y la fila conserva el nombre (CA 2 de #34)', async () => {
    vi.mocked(listarSectores).mockResolvedValue(listado([TERRAZA]));

    await abrirEdicion();
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(modificarSector).not.toHaveBeenCalled();
    expect(screen.getByText('Terraza')).toBeInTheDocument();
  });

  it('con el nombre de otro sector muestra el 409 bajo Nombre (CA 3 de #34)', async () => {
    vi.mocked(listarSectores).mockResolvedValue(listado([SALON, TERRAZA]));
    vi.mocked(modificarSector).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'El sector ya existe',
    });

    await abrirEdicion();
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'Salón principal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Ya existe un sector con ese nombre.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre/)).toHaveValue('Salón principal');
    expect(modificarSector).toHaveBeenCalledWith(2, {
      nombre: 'Salón principal',
      descripcion: 'Al aire libre',
    });
    expect(screen.getByRole('heading', { name: 'Editar sector' })).toBeInTheDocument();
  });

  it('al cancelar no envía nada y la fila mantiene sus datos (CA 4 de #34)', async () => {
    vi.mocked(listarSectores).mockResolvedValue(listado([TERRAZA]));

    await abrirEdicion();
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'Terraza norte' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(modificarSector).not.toHaveBeenCalled();
    expect(screen.getByText('Terraza')).toBeInTheDocument();
    expect(listarSectores).toHaveBeenCalledTimes(1);
  });
});

describe('SalonPage: alta de sector', () => {
  it('muestra el encabezado, la acción de alta y el listado vacío', async () => {
    render(<SalonPage />);

    expect(screen.getByRole('heading', { name: 'Salón, Mozos y Chefs' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nuevo sector' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva mesa' })).toBeInTheDocument();
    expect(await screen.findByText('No hay sectores disponibles')).toBeInTheDocument();
  });

  it('abre el diálogo de alta y lo cierra sin crear nada al cancelar (CA 4)', () => {
    render(<SalonPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo sector' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nuevo sector' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(crearSector).not.toHaveBeenCalled();
  });

  it('cierra el diálogo y avisa cuando el sector se crea (CA 1)', async () => {
    vi.mocked(crearSector).mockResolvedValue({
      datos: { id: 1, nombre: 'Terraza', descripcion: null, estado: 'HABILITADO' },
      exito: true,
    });
    renderConToasts();

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo sector' }));
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'Terraza' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Sector creado')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('SalonPage: alta de mesa', () => {
  it('abre el diálogo de mesa sin abrir el de sector (CA 1)', async () => {
    render(<SalonPage />);

    await abrirMesa();

    expect(screen.getByRole('heading', { name: 'Nueva mesa' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Nuevo sector' })).toBeNull();
  });

  it('al cancelar el alta de mesa cierra sin crear nada (CA 4)', async () => {
    render(<SalonPage />);
    await abrirMesa();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(crearMesa).not.toHaveBeenCalled();
  });

  it('cierra el diálogo y avisa cuando la mesa se crea (CA 1)', async () => {
    vi.mocked(crearMesa).mockResolvedValue({ datos: MESA_CREADA, exito: true });
    renderConToasts();
    await abrirMesa();

    fireEvent.change(screen.getByLabelText(/Número/), { target: { value: '13' } });
    fireEvent.change(screen.getByLabelText(/Capacidad/), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText(/Sector/), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar mesa' }));

    expect(await screen.findByText('Mesa creada')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('desde el aviso sin sectores, «Crear sector» cierra mesa y abre el de sector', async () => {
    render(<SalonPage />);
    await abrirMesa([]);

    expect(screen.getByText('Primero creá un sector')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Crear sector' }));

    expect(screen.getByRole('heading', { name: 'Nuevo sector' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Nueva mesa' })).toBeNull();
  });
});

describe('SalonPage: baja de sector', () => {
  it('elimina el sector con confirmación y recarga el listado (CA 1 de #35)', async () => {
    vi.mocked(listarSectores)
      .mockResolvedValueOnce(listado([TERRAZA]))
      .mockResolvedValue(listado([{ ...TERRAZA, estado: 'DESHABILITADO' }]));
    vi.mocked(eliminarSector).mockResolvedValue({
      datos: { ...TERRAZA, estado: 'DESHABILITADO' },
      exito: true,
    });
    const confirmar = renderConConfirmacion();

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar «Terraza»' }));

    await waitFor(() => expect(eliminarSector).toHaveBeenCalledWith(2));
    expect(confirmar).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: '¿Eliminar el sector «Terraza»?', variante: 'danger' }),
    );
    expect(await screen.findByText('Sector eliminado')).toBeInTheDocument();
    expect(await screen.findByText('Deshabilitado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar «Terraza»' })).toBeNull();
    expect(listarSectores).toHaveBeenCalledTimes(2);
  });

  it('con mesas asociadas muestra el mensaje del backend y conserva la fila (CA 2 de #35)', async () => {
    const mensaje = 'No se puede eliminar el sector Terraza porque tiene mesas asociadas';
    vi.mocked(listarSectores).mockResolvedValue(listado([TERRAZA]));
    vi.mocked(eliminarSector).mockResolvedValue({ datos: null, exito: false, error: mensaje });
    renderConConfirmacion();

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar «Terraza»' }));

    expect(await screen.findByText(mensaje)).toBeInTheDocument();
    expect(screen.getByText('Habilitado')).toBeInTheDocument();
    expect(listarSectores).toHaveBeenCalledTimes(1);
  });

  it('al cancelar la confirmación no envía la baja', async () => {
    vi.mocked(listarSectores).mockResolvedValue(listado([TERRAZA]));
    renderConConfirmacion(false);

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar «Terraza»' }));

    await waitFor(() => expect(eliminarSector).not.toHaveBeenCalled());
    expect(listarSectores).toHaveBeenCalledTimes(1);
  });
});

describe('SalonPage: sectores y mesas', () => {
  beforeEach(() => conSectores());

  it('una sola pestaña «Sectores y mesas», activa por defecto, sin tarjetas de ocupación', async () => {
    render(<SalonPage />);

    expect(await screen.findByRole('tab', { name: 'Sectores y mesas' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByRole('tab', { name: 'Sectores' })).toBeNull();
    expect(screen.queryByRole('tab', { name: 'Mesas' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Estado del salón' })).toBeNull();
    expect(screen.queryByText('Mesas libres')).toBeNull();
  });

  it('al desplegar un sector muestra número, capacidad y estado de sus mesas (CA 1 y 3 de #41)', async () => {
    vi.mocked(listarMesas).mockResolvedValue(paginaMesas([MESA_SALON, MESA_TERRAZA]));
    render(<SalonPage />);
    expect(await screen.findAllByText('1 mesa')).toHaveLength(2);

    const detalle = await desplegar(TERRAZA);

    const filas = within(detalle).getAllByRole('row').slice(1);
    const celdas = filas.map((fila) =>
      within(fila)
        .getAllByRole('cell')
        .slice(0, 3)
        .map((celda) => celda.textContent),
    );
    expect(celdas).toEqual([['1', '6', 'Ocupada']]);
    expect(within(detalle).queryByRole('columnheader', { name: 'Sector' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Mesas de Salón principal' })).toBeNull();
  });

  it('al volver a hacer clic pliega el sector', async () => {
    render(<SalonPage />);
    await desplegar();

    fireEvent.click(screen.getByRole('button', { name: /Salón principal/, expanded: true }));

    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Mesas de Salón principal' })).toBeNull(),
    );
  });
});

describe('SalonPage: sectores y mesas, casos límite', () => {
  beforeEach(() => conSectores());

  it('un sector sin mesas lo informa al desplegarlo (CA 2 de #41)', async () => {
    render(<SalonPage />);

    const detalle = await desplegar();

    expect(within(detalle).getByText('No hay mesas disponibles')).toBeInTheDocument();
    expect(within(detalle).getByText('Este sector todavía no tiene mesas.')).toBeInTheDocument();
  });

  it('muestra el error de carga de las mesas y permite reintentar', async () => {
    vi.mocked(listarMesas).mockResolvedValue({ datos: null, exito: false, error: 'Sin conexión' });
    render(<SalonPage />);

    const detalle = await desplegar();
    fireEvent.click(within(detalle).getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => expect(listarMesas).toHaveBeenCalledTimes(2));
  });
});

describe('SalonPage: mesas después del alta', () => {
  beforeEach(() => conSectores());

  it('al crear una mesa queda en «Sectores y mesas» y refresca las mesas (escenario Mesa creada)', async () => {
    vi.mocked(crearMesa).mockResolvedValue({ datos: MESA_CREADA, exito: true });
    renderConToasts();
    await abrirMesa();

    fireEvent.change(screen.getByLabelText(/Número/), { target: { value: '13' } });
    fireEvent.change(screen.getByLabelText(/Capacidad/), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText(/Sector/), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar mesa' }));

    expect(await screen.findByText('Mesa creada')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Sectores y mesas' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await waitFor(() => expect(listarMesas).toHaveBeenCalledTimes(2));
  });
});

describe('SalonPage: baja de mesa', () => {
  beforeEach(() => conSectores());

  it('elimina la mesa con confirmación y recarga el listado (CA 1 de #37)', async () => {
    vi.mocked(listarMesas)
      .mockResolvedValueOnce(paginaMesas([MESA_SALON]))
      .mockResolvedValue(paginaMesas([]));
    vi.mocked(eliminarMesa).mockResolvedValue({ datos: null, exito: true });
    const confirmar = renderConConfirmacion();

    await desplegar();
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar la mesa 1' }));

    await waitFor(() => expect(eliminarMesa).toHaveBeenCalledWith(1));
    expect(confirmar).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: '¿Eliminar la mesa 1?', variante: 'danger' }),
    );
    expect(await screen.findByText('Mesa eliminada')).toBeInTheDocument();
    await waitFor(() => expect(listarMesas).toHaveBeenCalledTimes(2));
  });

  it('al cancelar la confirmación no envía la eliminación (CA 2 de #37)', async () => {
    vi.mocked(listarMesas).mockResolvedValue(paginaMesas([MESA_SALON]));
    renderConConfirmacion(false);

    await desplegar();
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar la mesa 1' }));

    await waitFor(() => expect(eliminarMesa).not.toHaveBeenCalled());
    expect(listarMesas).toHaveBeenCalledTimes(1);
  });

  it('si la mesa quedó ocupada muestra el mensaje del backend y la conserva (CA 3 de #37)', async () => {
    const mensaje = 'No se puede eliminar la mesa 1 porque está ocupada';
    vi.mocked(listarMesas).mockResolvedValue(paginaMesas([MESA_SALON]));
    vi.mocked(eliminarMesa).mockResolvedValue({ datos: null, exito: false, error: mensaje });
    renderConConfirmacion();

    await desplegar();
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar la mesa 1' }));

    expect(await screen.findByText(mensaje)).toBeInTheDocument();
    expect(screen.getAllByText('Libre').length).toBeGreaterThan(0);
    expect(listarMesas).toHaveBeenCalledTimes(1);
  });
});

function prepararMesasParaEdicion(mesa: Mesa = MESA_SALON) {
  vi.mocked(listarMesas).mockResolvedValue(paginaMesas([mesa]));
  vi.mocked(listarSectoresHabilitados).mockResolvedValue({
    datos: { items: [SALON], total: 1, limit: 100, offset: 0 },
    exito: true,
  });
}

async function abrirEdicionDeMesa(mesa: Mesa = MESA_SALON) {
  prepararMesasParaEdicion(mesa);
  await desplegar();
  fireEvent.click(await screen.findByRole('button', { name: `Editar la mesa ${mesa.numero}` }));
  return screen.findByRole('heading', { name: 'Editar mesa' });
}

describe('SalonPage: edición de mesa', () => {
  beforeEach(() => conSectores());

  it('abre el diálogo precargado desde la fila (CA 1 de #39)', async () => {
    prepararMesasParaEdicion();
    render(<SalonPage />);

    await abrirEdicionDeMesa();

    expect(screen.getByLabelText(/Número/)).toHaveValue('1');
    expect(screen.getByLabelText(/Capacidad/)).toHaveValue('2');
    expect(screen.getByLabelText(/Sector/)).toHaveValue('1');
    expect(modificarMesa).not.toHaveBeenCalled();
  });

  it('guarda la modificación, avisa y recarga el listado (CA 1 de #39)', async () => {
    const modificada: Mesa = { ...MESA_SALON, numero: 7, capacidad: 6 };
    vi.mocked(listarMesas)
      .mockResolvedValueOnce(paginaMesas([MESA_SALON]))
      .mockResolvedValue(paginaMesas([modificada]));
    vi.mocked(listarSectoresHabilitados).mockResolvedValue({
      datos: { items: [SALON], total: 1, limit: 100, offset: 0 },
      exito: true,
    });
    vi.mocked(modificarMesa).mockResolvedValue({ datos: modificada, exito: true });
    renderConToasts();

    await desplegar();
    fireEvent.click(await screen.findByRole('button', { name: 'Editar la mesa 1' }));
    await screen.findByRole('heading', { name: 'Editar mesa' });

    fireEvent.change(screen.getByLabelText(/Número/), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText(/Capacidad/), { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Mesa modificada')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(modificarMesa).toHaveBeenCalledWith(1, { numero: 7, capacidad: 6, sector_id: 1 });
    await waitFor(() => expect(listarMesas).toHaveBeenCalledTimes(2));
  });
});

describe('SalonPage: edición de mesa: validaciones', () => {
  beforeEach(() => conSectores());

  it('con un dato obligatorio vacío no guarda y lo informa (CA 2 de #39)', async () => {
    prepararMesasParaEdicion();
    render(<SalonPage />);
    await abrirEdicionDeMesa();

    fireEvent.change(screen.getByLabelText(/Número/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.getByText('El número es obligatorio.')).toBeInTheDocument();
    expect(modificarMesa).not.toHaveBeenCalled();
  });

  it('con un número repetido muestra el 409 bajo Número y conserva la fila (CA 3 de #39)', async () => {
    const mensaje = 'Ya existe una mesa con el número 2.';
    prepararMesasParaEdicion();
    render(<SalonPage />);
    await abrirEdicionDeMesa();
    vi.mocked(modificarMesa).mockResolvedValue({ datos: null, exito: false, error: mensaje });

    fireEvent.change(screen.getByLabelText(/Número/), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText(mensaje)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Editar mesa' })).toBeInTheDocument();
    expect(listarMesas).toHaveBeenCalledTimes(1);
  });

  it('al cancelar no envía la modificación (CA 4 de #39)', async () => {
    prepararMesasParaEdicion();
    render(<SalonPage />);
    await abrirEdicionDeMesa();

    fireEvent.change(screen.getByLabelText(/Número/), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(modificarMesa).not.toHaveBeenCalled();
    expect(listarMesas).toHaveBeenCalledTimes(1);
  });
});

const JUAN: Mozo = {
  id: 1,
  dni: '30123456',
  nombre: 'Juan',
  apellido: 'Fernández',
  telefono: '280 412-3456',
  estado: 'HABILITADO',
  correo: 'juan@resto.com',
};

const ANA: Mozo = {
  id: 2,
  dni: '35987654',
  nombre: 'Ana',
  apellido: 'Romero',
  telefono: null,
  estado: 'DESHABILITADO',
  correo: null,
};

const MOZO_CREADO: Mozo = {
  id: 3,
  dni: '40111222',
  nombre: 'Luis',
  apellido: 'Castro',
  telefono: null,
  estado: 'HABILITADO',
  correo: 'luis@resto.com',
};

async function abrirAltaDeMozo() {
  fireEvent.click(screen.getByRole('button', { name: 'Nuevo mozo' }));
  return screen.findByRole('heading', { name: 'Nuevo mozo' });
}

async function abrirEdicionDeMozo(mozo: Mozo = JUAN) {
  vi.mocked(listarMozos).mockResolvedValue(paginaMozos([mozo]));
  fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));
  fireEvent.click(await screen.findByRole('button', { name: `Editar el mozo ${mozo.dni}` }));
  return screen.findByRole('heading', { name: 'Editar mozo' });
}

function completarMozo(dni = '40111222', nombre = 'Luis', apellido = 'Castro') {
  fireEvent.change(screen.getByLabelText(/DNI/), { target: { value: dni } });
  fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: nombre } });
  fireEvent.change(screen.getByLabelText(/Apellido/), { target: { value: apellido } });
  fireEvent.change(screen.getByLabelText(/Correo/), { target: { value: 'luis@resto.com' } });
  fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: 'clave-1234' } });
}

describe('SalonPage: listado de mozos', () => {
  it('muestra las pestañas con «Mozos» disponible (CA 1 de #46)', async () => {
    render(<SalonPage />);

    expect(await screen.findByRole('tab', { name: 'Mozos' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('en «Mozos» muestra DNI, apellido y nombre, teléfono, correo y estado (CA 1 y 3 de #46)', async () => {
    vi.mocked(listarMozos).mockResolvedValue(paginaMozos([JUAN, ANA]));
    render(<SalonPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));
    await screen.findByText('Fernández, Juan');

    const filas = screen.getAllByRole('row').slice(1);
    const celdas = filas.map((fila) =>
      within(fila)
        .getAllByRole('cell')
        .slice(0, 5)
        .map((celda) => celda.textContent),
    );
    expect(celdas).toEqual([
      ['30123456', 'Fernández, Juan', '280 412-3456', 'juan@resto.com', 'Habilitado'],
      ['35987654', 'Romero, Ana', '—', 'Sin usuario', 'Deshabilitado'],
    ]);
  });

  it('sin mozos informa «No hay mozos disponibles» (CA 2 de #46)', async () => {
    render(<SalonPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));

    expect(await screen.findByText('No hay mozos disponibles')).toBeInTheDocument();
  });

  it('pagina los mozos de a 50', async () => {
    vi.mocked(listarMozos).mockResolvedValue(paginaMozos([JUAN], 120));
    render(<SalonPage />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));
    expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));

    await waitFor(() => expect(listarMozos).toHaveBeenCalledWith(50, 50));
  });
});

describe('SalonPage: alta de mozo', () => {
  it('abre el diálogo de alta y lo cierra sin crear nada al cancelar (CA 4 de #43)', async () => {
    render(<SalonPage />);

    await abrirAltaDeMozo();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(crearMozo).not.toHaveBeenCalled();
  });

  it('cierra el diálogo, avisa y activa «Mozos» cuando el mozo se crea (CA 1 de #43)', async () => {
    vi.mocked(crearMozo).mockResolvedValue({ datos: MOZO_CREADO, exito: true });
    renderConToasts();

    await abrirAltaDeMozo();
    completarMozo();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar mozo' }));

    expect(await screen.findByText('Mozo creado')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Mozos' })).toHaveAttribute('aria-selected', 'true'),
    );
    await waitFor(() => expect(listarMozos).toHaveBeenCalled());
  });
});

describe('SalonPage: edición de mozo', () => {
  it('abre el diálogo precargado desde la fila (CA 1 de #44)', async () => {
    render(<SalonPage />);

    await abrirEdicionDeMozo();

    expect(screen.getByLabelText(/DNI/)).toHaveValue('30123456');
    expect(screen.getByLabelText(/Nombre/)).toHaveValue('Juan');
    expect(screen.getByLabelText(/Apellido/)).toHaveValue('Fernández');
    expect(modificarMozo).not.toHaveBeenCalled();
  });

  it('guarda la modificación, avisa y recarga el listado (CA 1 de #44)', async () => {
    const modificado: Mozo = { ...JUAN, apellido: 'Gómez' };
    vi.mocked(listarMozos)
      .mockResolvedValueOnce(paginaMozos([JUAN]))
      .mockResolvedValue(paginaMozos([modificado]));
    vi.mocked(modificarMozo).mockResolvedValue({ datos: modificado, exito: true });
    renderConToasts();

    fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Editar el mozo 30123456' }));
    await screen.findByRole('heading', { name: 'Editar mozo' });

    fireEvent.change(screen.getByLabelText(/Apellido/), { target: { value: 'Gómez' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Mozo modificado')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(modificarMozo).toHaveBeenCalledWith(1, {
      dni: '30123456',
      nombre: 'Juan',
      apellido: 'Gómez',
      telefono: '280 412-3456',
      correo: 'juan@resto.com',
    });
    await waitFor(() => expect(listarMozos).toHaveBeenCalledTimes(2));
  });

  it('con un dato obligatorio vacío no guarda y lo informa (CA 2 de #44)', async () => {
    render(<SalonPage />);
    await abrirEdicionDeMozo();

    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(modificarMozo).not.toHaveBeenCalled();
  });

  it('al cancelar no envía la modificación (CA 4 de #44)', async () => {
    render(<SalonPage />);
    await abrirEdicionDeMozo();

    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'Juan Carlos' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(modificarMozo).not.toHaveBeenCalled();
    expect(listarMozos).toHaveBeenCalledTimes(1);
  });
});

describe('SalonPage: baja de mozo', () => {
  it('da de baja el mozo con confirmación y recarga el listado (CA 1 de #45)', async () => {
    vi.mocked(listarMozos)
      .mockResolvedValueOnce(paginaMozos([JUAN]))
      .mockResolvedValue(paginaMozos([{ ...JUAN, estado: 'DESHABILITADO' }]));
    vi.mocked(eliminarMozo).mockResolvedValue({
      datos: { ...JUAN, estado: 'DESHABILITADO' },
      exito: true,
    });
    const confirmar = renderConConfirmacion();

    fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Dar de baja al mozo 30123456' }));

    await waitFor(() => expect(eliminarMozo).toHaveBeenCalledWith(1));
    expect(confirmar).toHaveBeenCalledWith(
      expect.objectContaining({
        titulo: '¿Dar de baja a Fernández, Juan?',
        variante: 'danger',
      }),
    );
    expect(await screen.findByText('Mozo dado de baja')).toBeInTheDocument();
    expect(await screen.findByText('Deshabilitado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja al mozo 30123456' })).toBeNull();
    expect(listarMozos).toHaveBeenCalledTimes(2);
  });

  it('al cancelar la confirmación no envía la baja (CA 2 de #45)', async () => {
    vi.mocked(listarMozos).mockResolvedValue(paginaMozos([JUAN]));
    renderConConfirmacion(false);

    fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Dar de baja al mozo 30123456' }));

    await waitFor(() => expect(eliminarMozo).not.toHaveBeenCalled());
    expect(listarMozos).toHaveBeenCalledTimes(1);
  });

  it('si el mozo ya está dado de baja muestra el mensaje y lo conserva (CA 4 de #45)', async () => {
    const mensaje = 'El mozo ya está dado de baja';
    vi.mocked(listarMozos).mockResolvedValue(paginaMozos([JUAN]));
    vi.mocked(eliminarMozo).mockResolvedValue({ datos: null, exito: false, error: mensaje });
    renderConConfirmacion();

    fireEvent.click(await screen.findByRole('tab', { name: 'Mozos' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Dar de baja al mozo 30123456' }));

    expect(await screen.findByText(mensaje)).toBeInTheDocument();
    expect(screen.getByText('Habilitado')).toBeInTheDocument();
    expect(listarMozos).toHaveBeenCalledTimes(1);
  });
});

describe('SalonPage: enlace Mesa → Comanda', () => {
  beforeEach(() => conSectores());

  it('«Abrir comanda» navega a /atencion?mesa=<id> (E01)', async () => {
    vi.mocked(listarMesas).mockResolvedValue(paginaMesas([MESA_SALON]));
    renderBase(
      <MemoryRouter initialEntries={['/salon']}>
        <SalonPage />
        <UbicacionActual />
      </MemoryRouter>,
    );
    await desplegar();
    fireEvent.click(await screen.findByRole('button', { name: 'Abrir comanda en la mesa 1' }));
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/atencion?mesa=1');
  });
});
