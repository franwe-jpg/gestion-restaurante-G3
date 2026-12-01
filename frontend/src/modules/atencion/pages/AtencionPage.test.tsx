import { fireEvent, render as renderBase, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../api';
import { AtencionPage } from './AtencionPage';

vi.mock('../api', () => ({
  listarComandas: vi.fn(),
  crearComanda: vi.fn(),
  cerrarComanda: vi.fn(),
  anularComanda: vi.fn(),
  asignarMozoComanda: vi.fn(),
  consultarEntregas: vi.fn(),
  registrarEntrega: vi.fn(),
  listarClientes: vi.fn(),
  modificarCliente: vi.fn(),
  listarMesas: vi.fn(),
  listarMozosHabilitados: vi.fn(),
  listarTodosMozos: vi.fn(),
  listarProductos: vi.fn(),
  listarMenusEjecutivos: vi.fn(),
}));

// AtencionPage usa useNavigate y useSearchParams: toda prueba necesita un router.
function render(ui: ReactElement) {
  return renderBase(ui, { wrapper: MemoryRouter });
}

function UbicacionActual() {
  const ubicacion = useLocation();
  return <p data-testid="ubicacion">{ubicacion.pathname + ubicacion.search}</p>;
}

function renderEn(ruta: string) {
  return renderBase(
    <MemoryRouter initialEntries={[ruta]}>
      <AtencionPage />
      <UbicacionActual />
    </MemoryRouter>,
  );
}

const COMANDA = {
  id: 3,
  mesa_id: 7,
  mozo_id: 31,
  estado: 'ABIERTA' as const,
  fecha_hora: '2026-10-31T12:30:00Z',
};
const PAGINA = { items: [COMANDA], total: 1, limit: 50, offset: 0 };

const pagina = <T,>(items: T[]) => ({
  exito: true,
  datos: { items, total: items.length, limit: 100, offset: 0 },
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.listarMesas).mockResolvedValue(
    pagina([
      { id: 7, numero: 7, sector: { id: 1, nombre: 'Salón' }, estado: 'LIBRE' as const },
      { id: 8, numero: 8, sector: { id: 1, nombre: 'Salón' }, estado: 'OCUPADA' as const },
    ]),
  );
  vi.mocked(api.listarProductos).mockResolvedValue(
    pagina([{ id: 12, nombre: 'Milanesa', precio: '9000.00', estado: 'HABILITADO' as const }]),
  );
  vi.mocked(api.listarMenusEjecutivos).mockResolvedValue(
    pagina([
      { id: 5, nombre: 'Menú del día', precio_fijo: '12000.00', estado: 'HABILITADO' as const },
    ]),
  );
  vi.mocked(api.listarMozosHabilitados).mockResolvedValue({
    exito: true,
    datos: [{ id: 31, nombre: 'Lucía', apellido: 'Fernández', estado: 'HABILITADO' as const }],
  });
  vi.mocked(api.listarTodosMozos).mockResolvedValue({
    exito: true,
    datos: [{ id: 31, nombre: 'Lucía', apellido: 'Fernández', estado: 'HABILITADO' as const }],
  });
  vi.mocked(api.listarComandas).mockResolvedValue({ exito: true, datos: PAGINA });
  vi.mocked(api.listarClientes).mockResolvedValue({
    exito: true,
    datos: { items: [], total: 0, limit: 50, offset: 0 },
  });
});

it('informa conjunto vacío y no ofrece cerrar comandas ya cerradas', async () => {
  vi.mocked(api.listarComandas).mockResolvedValueOnce({
    exito: true,
    datos: { ...PAGINA, items: [], total: 0 },
  });
  const vista = render(<AtencionPage />);
  expect(
    await screen.findByRole('heading', { name: 'No hay comandas registradas' }),
  ).toBeInTheDocument();
  vista.unmount();
  vi.mocked(api.listarComandas).mockResolvedValue({
    exito: true,
    datos: { ...PAGINA, items: [{ ...COMANDA, estado: 'CERRADA' }] },
  });
  render(<AtencionPage />);
  expect(
    await screen.findByRole('button', { name: 'Ver detalle de la comanda #3' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Cerrar comanda #3' })).toBeNull();
});

it('usa estados vacíos distintos para colección sin registros y filtros sin coincidencias', async () => {
  vi.mocked(api.listarComandas)
    .mockResolvedValueOnce({ exito: true, datos: PAGINA })
    .mockResolvedValueOnce({ exito: true, datos: { ...PAGINA, items: [], total: 0 } });
  render(<AtencionPage />);
  expect(await screen.findByText('Comanda #3')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'CERRADA' } });
  fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
  expect(await screen.findByRole('heading', { name: 'Sin coincidencias' })).toBeInTheDocument();
});

it('muestra error compartido en vez de tratar un fallo HTTP como lista vacía', async () => {
  vi.mocked(api.listarComandas).mockResolvedValue({
    exito: false,
    datos: null,
    error: 'HTTP 500',
  });
  render(<AtencionPage />);
  expect(
    await screen.findByRole('heading', { name: 'No se pudieron cargar los datos' }),
  ).toBeInTheDocument();
  expect(screen.getByText('HTTP 500')).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'No hay comandas registradas' }),
  ).not.toBeInTheDocument();
});

it('usa el indicador de carga compartido mientras espera el listado', async () => {
  let resolver: ((respuesta: Awaited<ReturnType<typeof api.listarComandas>>) => void) | undefined;
  vi.mocked(api.listarComandas).mockImplementation(
    () =>
      new Promise((resolve) => {
        resolver = resolve;
      }),
  );
  render(<AtencionPage />);
  const estadoComandas = screen.getByText('Cargando comandas…');
  expect(estadoComandas.parentElement).toHaveAttribute('role', 'status');
  resolver?.({ exito: true, datos: PAGINA });
  expect(await screen.findByText('Comanda #3')).toBeInTheDocument();
});

it('lista, filtra por mesa y estado y reinicia el desplazamiento', async () => {
  render(<AtencionPage />);
  expect(await screen.findByText('Comanda #3')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Filtrar por mesa (ID)'), { target: { value: '7' } });
  fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'CERRADA' } });
  fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
  await waitFor(() =>
    expect(api.listarComandas).toHaveBeenLastCalledWith({
      mesa_id: 7,
      estado: 'CERRADA',
      limit: 50,
      offset: 0,
    }),
  );
});

it('distingue una página desplazada vacía del conjunto sin comandas', async () => {
  vi.mocked(api.listarComandas).mockResolvedValue({
    exito: true,
    datos: { ...PAGINA, items: [], total: 4, offset: 50 },
  });
  render(<AtencionPage />);
  expect(await screen.findByRole('heading', { name: 'Página sin comandas' })).toBeInTheDocument();
  expect(screen.queryByText('No hay comandas para estos filtros.')).not.toBeInTheDocument();
});

it('crea un pedido eligiendo mesa y producto de los selectores', async () => {
  vi.mocked(api.crearComanda).mockResolvedValue({
    exito: true,
    datos: { ...COMANDA, detalles: [] },
  });
  render(<AtencionPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Nueva comanda' }));
  await screen.findByRole('option', { name: 'Mesa 7 · Salón' });
  const selectorMozo = screen.getByRole('combobox', { name: /^Mozo/ });
  fireEvent.change(selectorMozo, { target: { value: 'Lucía' } });
  fireEvent.click(await screen.findByRole('option', { name: 'Lucía Fernández' }));
  fireEvent.change(screen.getByLabelText('Mesa'), { target: { value: '7' } });
  fireEvent.change(screen.getByLabelText('Producto 1'), { target: { value: '12' } });
  fireEvent.change(screen.getByLabelText('Cantidad 1'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar comanda' }));
  await waitFor(() =>
    expect(api.crearComanda).toHaveBeenCalledWith({
      mesa_id: 7,
      mozo_id: 31,
      observaciones: null,
      detalles: [{ producto_id: 12, menu_ejecutivo_id: null, cantidad: 2 }],
    }),
  );
  expect(await screen.findByText('Comanda creada')).toBeInTheDocument();
});

it('informa integración no disponible sin simular una creación', async () => {
  vi.mocked(api.crearComanda).mockResolvedValue({
    exito: false,
    datos: null,
    error: 'Alta pendiente de integración',
  });
  render(<AtencionPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Nueva comanda' }));
  await screen.findByRole('option', { name: 'Mesa 7 · Salón' });
  const selectorMozo = screen.getByRole('combobox', { name: /^Mozo/ });
  fireEvent.change(selectorMozo, { target: { value: 'Lucía' } });
  fireEvent.click(await screen.findByRole('option', { name: 'Lucía Fernández' }));
  fireEvent.change(screen.getByLabelText('Mesa'), { target: { value: '7' } });
  fireEvent.change(screen.getByLabelText('Producto 1'), { target: { value: '12' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar comanda' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Alta pendiente de integración');
  expect(screen.queryByText('Comanda creada')).not.toBeInTheDocument();
});

const PENDIENTE_81 = { id: 81, producto_id: 12, menu_ejecutivo_id: null, cantidad: 2 };

function entregas(entregada: number, estado: 'ABIERTA' | 'CERRADA' = 'ABIERTA') {
  return {
    comanda_id: 3,
    estado,
    detalles: [
      {
        ...PENDIENTE_81,
        cantidad_entregada: entregada,
        cantidad_lista: 0,
        estado_entrega: entregada === 2 ? ('ENTREGADO' as const) : ('PENDIENTE' as const),
      },
    ],
  };
}

it('?verComanda=<id> abre las entregas de esa comanda y quita el parámetro (mapa del local)', async () => {
  vi.mocked(api.consultarEntregas).mockResolvedValue({ exito: true, datos: entregas(1) });
  renderEn('/atencion?verComanda=3');
  const dialogo = await screen.findByRole('dialog', { name: /Entregas de la comanda #3/ });
  expect(api.consultarEntregas).toHaveBeenCalledWith(3);
  expect(await within(dialogo).findByText('Entregados: 1 de 2')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/atencion$/));
});

it('al cerrar «Entregas» actualiza el listado y «Avance» muestra lo marcado', async () => {
  const conAvance = (entregadas: number) => ({
    exito: true,
    datos: {
      ...PAGINA,
      items: [
        { ...COMANDA, unidades_total: 2, unidades_listas: 2, unidades_entregadas: entregadas },
      ],
    },
  });
  vi.mocked(api.listarComandas).mockResolvedValue(conAvance(1));
  vi.mocked(api.consultarEntregas).mockResolvedValue({ exito: true, datos: entregas(1) });
  renderEn('/atencion');
  fireEvent.click(await screen.findByRole('button', { name: 'Entregas de la comanda #3' }));
  await screen.findByRole('dialog', { name: /Entregas de la comanda #3/ });
  vi.mocked(api.listarComandas).mockResolvedValue(conAvance(2));

  fireEvent.click(screen.getByRole('button', { name: 'Volver' }));

  expect(await screen.findByText('2/2 entregados')).toBeInTheDocument();
  expect(screen.queryByText('1/2 entregados')).toBeNull();
});

it('?verComanda= con un valor inválido no abre nada y se quita de la URL', async () => {
  renderEn('/atencion?verComanda=abc');
  await screen.findByText('Comanda #3');
  await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/atencion$/));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(api.consultarEntregas).not.toHaveBeenCalled();
});

it('una comanda ABIERTA ofrece «Entregas»; una CERRADA o ANULADA, «Ver detalle»', async () => {
  vi.mocked(api.listarComandas).mockResolvedValue({
    exito: true,
    datos: {
      ...PAGINA,
      items: [
        COMANDA,
        { ...COMANDA, id: 4, estado: 'CERRADA' },
        { ...COMANDA, id: 5, estado: 'ANULADA' },
      ],
      total: 3,
    },
  });
  render(<AtencionPage />);
  expect(
    await screen.findByRole('button', { name: 'Entregas de la comanda #3' }),
  ).toBeInTheDocument();
  for (const id of [4, 5]) {
    expect(
      screen.getByRole('button', { name: `Ver detalle de la comanda #${id}` }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: `Entregas de la comanda #${id}` })).toBeNull();
  }
});

it('?verComanda=<id> de una comanda cerrada abre el detalle de solo lectura', async () => {
  vi.mocked(api.consultarEntregas).mockResolvedValue({
    exito: true,
    datos: entregas(1, 'CERRADA'),
  });
  renderEn('/atencion?verComanda=3');
  const dialogo = await screen.findByRole('dialog', { name: /Detalle de la comanda #3/ });
  expect(await within(dialogo).findByText('Entregados: 1 de 2')).toBeInTheDocument();
  expect(within(dialogo).queryByRole('button', { name: /unidad|todo/ })).toBeNull();
});

it('abre el detalle desde la fila de una comanda cerrada', async () => {
  vi.mocked(api.listarComandas).mockResolvedValue({
    exito: true,
    datos: { ...PAGINA, items: [{ ...COMANDA, estado: 'CERRADA' }] },
  });
  vi.mocked(api.consultarEntregas).mockResolvedValue({
    exito: true,
    datos: entregas(2, 'CERRADA'),
  });
  render(<AtencionPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ver detalle de la comanda #3' }));
  const dialogo = await screen.findByRole('dialog');
  expect(api.consultarEntregas).toHaveBeenCalledWith(3);
  expect(await within(dialogo).findByText('Entregados: 2 de 2')).toBeInTheDocument();
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Volver' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

async function renderConConfirmacion() {
  const { ConfirmProvider } = await import('../../../shared/components/ui/confirm-dialog');
  render(
    <ConfirmProvider>
      <AtencionPage />
    </ConfirmProvider>,
  );
}

it('«Cerrar» confirma que se entrega todo y libera la mesa, cierra y actualiza el listado', async () => {
  vi.mocked(api.cerrarComanda).mockResolvedValue({
    exito: true,
    datos: { ...COMANDA, estado: 'CERRADA', detalles: [] },
  });
  await renderConConfirmacion();
  fireEvent.click(await screen.findByRole('button', { name: 'Cerrar comanda #3' }));
  const confirmacion = await screen.findByRole('dialog', { name: '¿Cerrar la comanda #3?' });
  expect(confirmacion).toHaveTextContent(
    'Se marcará todo como listo y entregado, se cerrará la comanda #3 y se liberará la mesa 7.',
  );
  fireEvent.click(within(confirmacion).getByRole('button', { name: 'Cerrar comanda' }));
  await waitFor(() => expect(api.cerrarComanda).toHaveBeenCalledWith(3));
  expect(await screen.findByText('Comanda cerrada')).toBeInTheDocument();
  await waitFor(() => expect(api.listarComandas).toHaveBeenCalledTimes(2));
});

it('la confirmación nombra el número real de la mesa que trae el listado', async () => {
  vi.mocked(api.listarComandas).mockResolvedValue({
    exito: true,
    datos: { ...PAGINA, items: [{ ...COMANDA, mesa_numero: 12 }] },
  });
  await renderConConfirmacion();
  fireEvent.click(await screen.findByRole('button', { name: 'Cerrar comanda #3' }));
  const confirmacion = await screen.findByRole('dialog', { name: '¿Cerrar la comanda #3?' });
  expect(confirmacion).toHaveTextContent('se liberará la mesa 12.');
});

it('al cancelar la confirmación no cierra', async () => {
  await renderConConfirmacion();
  fireEvent.click(await screen.findByRole('button', { name: 'Cerrar comanda #3' }));
  const confirmacion = await screen.findByRole('dialog', { name: '¿Cerrar la comanda #3?' });
  fireEvent.click(within(confirmacion).getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(api.cerrarComanda).not.toHaveBeenCalled();
});

it('si el cierre falla muestra el error y no anuncia el cierre', async () => {
  vi.mocked(api.cerrarComanda).mockResolvedValue({
    exito: false,
    datos: null,
    error: 'Solo se puede cerrar una comanda ABIERTA',
  });
  await renderConConfirmacion();
  fireEvent.click(await screen.findByRole('button', { name: 'Cerrar comanda #3' }));
  const confirmacion = await screen.findByRole('dialog', { name: '¿Cerrar la comanda #3?' });
  fireEvent.click(within(confirmacion).getByRole('button', { name: 'Cerrar comanda' }));
  expect(await screen.findByText('Solo se puede cerrar una comanda ABIERTA')).toBeInTheDocument();
  expect(screen.queryByText('Comanda cerrada')).not.toBeInTheDocument();
});

it('ofrece anular solo para comandas ABIERTA y cancela sin solicitar la operación', async () => {
  const { ConfirmProvider } = await import('../../../shared/components/ui/confirm-dialog');
  render(
    <ConfirmProvider>
      <AtencionPage />
    </ConfirmProvider>,
  );
  expect(await screen.findByRole('button', { name: 'Anular comanda #3' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Anular comanda #3' }));
  expect(await screen.findByRole('dialog')).toHaveTextContent(
    '¿Confirmás que querés anular la comanda #3?',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(api.anularComanda).not.toHaveBeenCalled();
});

it('confirma anulación, informa éxito y recarga conservando la fila histórica', async () => {
  const { ConfirmProvider } = await import('../../../shared/components/ui/confirm-dialog');
  vi.mocked(api.anularComanda).mockResolvedValue({
    exito: true,
    datos: { ...COMANDA, estado: 'ANULADA', detalles: [] },
  });
  render(
    <ConfirmProvider>
      <AtencionPage />
    </ConfirmProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Anular comanda #3' }));
  fireEvent.click(screen.getByRole('button', { name: 'Anular comanda' }));
  await waitFor(() => expect(api.anularComanda).toHaveBeenCalledWith(3));
  expect(await screen.findByText('Comanda anulada')).toBeInTheDocument();
  expect(await screen.findByText('Comanda #3')).toBeInTheDocument();
  await waitFor(() => expect(api.listarComandas).toHaveBeenCalledTimes(2));
});

it('cambia el mozo desde la fila, informa éxito y recarga el listado', async () => {
  const pedro = { id: 33, nombre: 'Pedro', apellido: 'Ruiz', estado: 'HABILITADO' as const };
  vi.mocked(api.listarMozosHabilitados).mockResolvedValue({
    exito: true,
    datos: [{ id: 31, nombre: 'Lucía', apellido: 'Fernández', estado: 'HABILITADO' }, pedro],
  });
  vi.mocked(api.asignarMozoComanda).mockResolvedValue({
    exito: true,
    datos: { ...COMANDA, mozo_id: 33, detalles: [] },
  });
  render(<AtencionPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Cambiar mozo de la comanda #3' }));
  const dialogo = screen.getByRole('dialog', { name: 'Cambiar mozo de la comanda #3' });
  await waitFor(() =>
    expect(within(dialogo).getByRole('combobox', { name: /^Mozo/ })).toHaveValue('Lucía Fernández'),
  );
  fireEvent.focus(within(dialogo).getByRole('combobox', { name: /^Mozo/ }));
  fireEvent.click(await within(dialogo).findByRole('option', { name: 'Pedro Ruiz' }));
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar mozo' }));
  await waitFor(() => expect(api.asignarMozoComanda).toHaveBeenCalledWith(3, 33));
  expect(await screen.findByText('Mozo de la comanda actualizado')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() => expect(api.listarComandas).toHaveBeenCalledTimes(2));
});

it('muestra el motivo de rechazo al anular y recarga el estado actual', async () => {
  const { ConfirmProvider } = await import('../../../shared/components/ui/confirm-dialog');
  vi.mocked(api.anularComanda).mockResolvedValue({
    exito: false,
    datos: null,
    error: 'No se puede anular porque está facturada',
  });
  render(
    <ConfirmProvider>
      <AtencionPage />
    </ConfirmProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Anular comanda #3' }));
  fireEvent.click(screen.getByRole('button', { name: 'Anular comanda' }));
  expect(await screen.findByText('No se puede anular porque está facturada')).toBeInTheDocument();
  expect(screen.queryByText('Comanda anulada')).not.toBeInTheDocument();
  await waitFor(() => expect(api.listarComandas).toHaveBeenCalledTimes(2));
});

it('pagina conservando los filtros y muestra errores de listado con reintento', async () => {
  vi.mocked(api.listarComandas)
    .mockResolvedValueOnce({ exito: false, datos: null, error: 'Sin conexión' })
    .mockResolvedValue({ exito: true, datos: { ...PAGINA, total: 60 } });
  render(<AtencionPage />);
  expect(
    await screen.findByRole('heading', { name: 'No se pudieron cargar los datos' }),
  ).toBeInTheDocument();
  expect(screen.getByText('Sin conexión')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  await screen.findByText('Comanda #3');
  fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
  await waitFor(() =>
    expect(api.listarComandas).toHaveBeenLastCalledWith({ limit: 50, offset: 50 }),
  );
});

it('impide cantidades fraccionarias y admite varias líneas de producto y menú', async () => {
  vi.mocked(api.crearComanda).mockResolvedValue({
    exito: true,
    datos: { ...COMANDA, detalles: [] },
  });
  render(<AtencionPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Nueva comanda' }));
  await screen.findByRole('option', { name: 'Mesa 7 · Salón' });
  const selectorMozo = screen.getByRole('combobox', { name: /^Mozo/ });
  fireEvent.change(selectorMozo, { target: { value: 'Lucía' } });
  fireEvent.click(await screen.findByRole('option', { name: 'Lucía Fernández' }));
  fireEvent.change(screen.getByLabelText('Mesa'), { target: { value: '7' } });
  fireEvent.change(screen.getByLabelText('Producto 1'), { target: { value: '12' } });
  fireEvent.change(screen.getByLabelText('Cantidad 1'), { target: { value: '1.5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar comanda' }));
  expect(api.crearComanda).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Cantidad 1'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar línea' }));
  fireEvent.change(screen.getByLabelText('Tipo 2'), { target: { value: 'menu' } });
  fireEvent.change(screen.getByLabelText('Menú 2'), { target: { value: '5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar comanda' }));
  await waitFor(() =>
    expect(api.crearComanda).toHaveBeenCalledWith({
      mesa_id: 7,
      mozo_id: 31,
      observaciones: null,
      detalles: [
        { producto_id: 12, menu_ejecutivo_id: null, cantidad: 2 },
        { producto_id: null, menu_ejecutivo_id: 5, cantidad: 1 },
      ],
    }),
  );
});

describe('AtencionPage · alta desde la página de inicio (S4-06)', () => {
  it('?nueva=1 abre el alta y deja la URL sin el parámetro (N01)', async () => {
    renderEn('/atencion?nueva=1');
    expect(await screen.findByRole('heading', { name: 'Nueva comanda' })).toBeInTheDocument();
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/atencion$/);
  });

  it('sin parámetro no abre el alta (N02)', async () => {
    renderEn('/atencion');
    await screen.findByText('Comanda #3');
    expect(screen.queryByRole('heading', { name: 'Nueva comanda' })).not.toBeInTheDocument();
  });

  it('ignora nueva=abc: no abre el alta ni muestra error (N03)', async () => {
    renderEn('/atencion?nueva=abc');
    await screen.findByText('Comanda #3');
    expect(screen.queryByRole('heading', { name: 'Nueva comanda' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('?nueva=1&mesa=7 abre el alta con la mesa elegida y limpia la URL (N04)', async () => {
    renderEn('/atencion?nueva=1&mesa=7');
    expect(await screen.findByRole('heading', { name: 'Nueva comanda' })).toBeInTheDocument();
    await screen.findByRole('option', { name: 'Mesa 7 · Salón' });
    expect(screen.getByLabelText('Mesa')).toHaveValue('7');
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/atencion$/));
  });

  it('no vuelve a abrir el alta una vez cerrada (N05)', async () => {
    renderEn('/atencion?nueva=1');
    await screen.findByRole('heading', { name: 'Nueva comanda' });

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Nueva comanda' })).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/atencion$/);
  });
});

describe('AtencionPage · enlace Mesa → Comanda (S4-03)', () => {
  it('?mesa=7 abre «Nueva comanda» con la mesa elegida y limpia el parámetro (E02)', async () => {
    renderEn('/atencion?mesa=7');
    expect(await screen.findByRole('heading', { name: 'Nueva comanda' })).toBeInTheDocument();
    await screen.findByRole('option', { name: 'Mesa 7 · Salón' });
    expect(screen.getByLabelText('Mesa')).toHaveValue('7');
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/atencion$/);
  });

  it('?mesa=8 (ocupada) abre el formulario sin preselección ni error (E04)', async () => {
    renderEn('/atencion?mesa=8');
    await screen.findByRole('option', { name: 'Mesa 7 · Salón' });
    await waitFor(() => expect(screen.getByLabelText('Mesa')).toHaveValue(''));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('?mesa=99 (inexistente) abre el formulario sin preselección ni error (E04)', async () => {
    renderEn('/atencion?mesa=99');
    await screen.findByRole('option', { name: 'Mesa 7 · Salón' });
    expect(screen.getByLabelText('Mesa')).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each(['abc', '0', '-3'])(
    '?mesa=%s se ignora y el formulario no se abre (E05)',
    async (valor) => {
      renderEn(`/atencion?mesa=${valor}`);
      await screen.findByText('Comanda #3');
      expect(screen.queryByRole('heading', { name: 'Nueva comanda' })).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    },
  );

  it('sin parámetro el formulario permanece cerrado (E06)', async () => {
    renderEn('/atencion');
    await screen.findByText('Comanda #3');
    expect(screen.queryByRole('heading', { name: 'Nueva comanda' })).not.toBeInTheDocument();
  });
});

describe('AtencionPage · enlace Comanda → Factura (S4-03)', () => {
  const CERRADA = { ...COMANDA, id: 4, estado: 'CERRADA' as const };
  const ANULADA = { ...COMANDA, id: 5, estado: 'ANULADA' as const };

  it('ofrece «Cobrar» solo en comandas CERRADA (E12)', async () => {
    vi.mocked(api.listarComandas).mockResolvedValue({
      exito: true,
      datos: { ...PAGINA, items: [COMANDA, CERRADA, ANULADA], total: 3 },
    });
    render(<AtencionPage />);
    await screen.findByText('Comanda #4');
    expect(screen.getAllByRole('button', { name: /^Cobrar comanda/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Cobrar comanda #4' })).toBeEnabled();
  });

  it('«Cobrar» navega a /pagos?comanda=<id> (E07)', async () => {
    vi.mocked(api.listarComandas).mockResolvedValue({
      exito: true,
      datos: { ...PAGINA, items: [CERRADA], total: 1 },
    });
    renderEn('/atencion');
    fireEvent.click(await screen.findByRole('button', { name: 'Cobrar comanda #4' }));
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/pagos?comanda=4');
  });

  it('sin comandas no hay acciones (E13)', async () => {
    vi.mocked(api.listarComandas).mockResolvedValue({
      exito: true,
      datos: { ...PAGINA, items: [], total: 0 },
    });
    render(<AtencionPage />);
    await screen.findByRole('heading', { name: 'No hay comandas registradas' });
    expect(screen.queryByRole('button', { name: /Cobrar comanda/ })).not.toBeInTheDocument();
  });
});
