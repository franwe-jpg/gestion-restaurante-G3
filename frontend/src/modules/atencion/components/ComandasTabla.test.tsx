import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { formatearFecha, formatearHora } from '../../../shared/lib/format';

import { ComandasTabla } from './ComandasTabla';

const props = {
  pagina: {
    items: [
      {
        id: 3,
        mesa_id: 7,
        mozo_id: 31,
        estado: 'ABIERTA' as const,
        fecha_hora: '2026-11-11T12:00:00Z',
        unidades_total: 5,
        unidades_listas: 3,
        unidades_entregadas: 1,
      },
      {
        id: 4,
        mesa_id: 8,
        mozo_id: null,
        estado: 'CERRADA' as const,
        fecha_hora: '2026-11-11T12:10:00Z',
      },
      {
        id: 5,
        mesa_id: 9,
        mozo_id: 32,
        estado: 'CERRADA' as const,
        fecha_hora: '2026-11-11T12:15:00Z',
        facturada: true,
        mesa_numero: 14,
      },
      {
        id: 6,
        mesa_id: 10,
        mozo_id: 31,
        estado: 'ANULADA' as const,
        fecha_hora: '2026-11-11T12:20:00Z',
      },
    ],
    total: 4,
    limit: 50,
    offset: 0,
  },
  mozos: [
    { id: 31, nombre: 'Lucía', apellido: 'Fernández', estado: 'HABILITADO' as const },
    { id: 32, nombre: 'Ana', apellido: 'Gómez', estado: 'DESHABILITADO' as const },
  ],
  hayFiltros: false,
  ocupado: false,
  puedeOperar: true,
  puedeFacturar: true,
  verListos: true,
  verEntregados: true,
  onCerrar: () => undefined,
  onEntregas: () => undefined,
  onModificar: () => undefined,
  onReabrir: () => undefined,
  onAnular: () => undefined,
  onFacturar: () => undefined,
  onCambiarMozo: () => undefined,
  onPagina: () => undefined,
};

it('muestra el nombre del mozo asignado y el estado claro del histórico sin asignación', () => {
  render(<ComandasTabla {...props} />);

  const asignada = screen.getByRole('row', { name: /Comanda #3/ });
  const historica = screen.getByRole('row', { name: /Comanda #4/ });
  const mozoDeshabilitado = screen.getByRole('row', { name: /Comanda #5/ });
  expect(within(asignada).getByText('Lucía Fernández')).toBeInTheDocument();
  expect(within(historica).getByText('Sin mozo asignado')).toBeInTheDocument();
  expect(within(mozoDeshabilitado).getByText('Ana Gómez')).toBeInTheDocument();
});

it('ofrece «Cambiar mozo» en cada comanda y entrega el mozo actual resuelto', () => {
  const onCambiarMozo = vi.fn();
  render(<ComandasTabla {...props} onCambiarMozo={onCambiarMozo} />);

  fireEvent.click(screen.getByRole('button', { name: 'Cambiar mozo de la comanda #3' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar mozo de la comanda #4' }));
  expect(screen.getByRole('button', { name: 'Cambiar mozo de la comanda #5' })).toBeEnabled();
  expect(onCambiarMozo).toHaveBeenNthCalledWith(1, 3, props.mozos[0]);
  expect(onCambiarMozo).toHaveBeenNthCalledWith(2, 4, null);
});

it('sin permiso de operación no ofrece «Cambiar mozo»', () => {
  render(<ComandasTabla {...props} puedeOperar={false} />);

  expect(screen.queryByRole('button', { name: /Cambiar mozo/ })).not.toBeInTheDocument();
});

it('junta fecha y hora en «Fecha y hora» y muestra el número real de la mesa', () => {
  render(<ComandasTabla {...props} />);

  expect(screen.getByRole('columnheader', { name: 'Fecha y hora' })).toBeInTheDocument();
  expect(screen.queryByRole('columnheader', { name: 'Hora' })).toBeNull();
  const fila = screen.getByRole('row', { name: /Comanda #3/ });
  const momento = '2026-11-11T12:00:00Z';
  expect(
    within(fila).getByText(`${formatearFecha(momento)} ${formatearHora(momento)}`),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('row', { name: /Comanda #5/ })).getByText('14'),
  ).toBeInTheDocument();
});

it('la columna «Factura» informa Facturada o Sin facturar solo en las CERRADA', () => {
  render(<ComandasTabla {...props} />);

  const columnas = screen.getAllByRole('columnheader').map((c) => c.textContent);
  expect(columnas.indexOf('Factura')).toBe(columnas.indexOf('Estado') + 1);
  expect(
    within(screen.getByRole('row', { name: /Comanda #4/ })).getByText('Sin facturar'),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('row', { name: /Comanda #5/ })).getByText('Facturada'),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('row', { name: /Comanda #3/ })).getByText('—'),
  ).toBeInTheDocument();
  // La ANULADA no tiene factura ni avance: las dos celdas muestran «—».
  expect(within(screen.getByRole('row', { name: /Comanda #6/ })).getAllByText('—')).toHaveLength(2);
});

it('ABIERTA: «Entregas» y «Cerrar»; CERRADA: «Ver detalle» y «Cobrar»; ANULADA: solo «Ver detalle»', () => {
  const onCerrar = vi.fn();
  const onFacturar = vi.fn();
  render(<ComandasTabla {...props} onCerrar={onCerrar} onFacturar={onFacturar} />);

  fireEvent.click(screen.getByRole('button', { name: 'Cerrar comanda #3' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cobrar comanda #4' }));
  expect(onCerrar).toHaveBeenCalledWith(3);
  expect(onFacturar).toHaveBeenCalledWith(4);
  expect(screen.getByRole('button', { name: 'Entregas de la comanda #3' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Ver detalle de la comanda #4' })).toBeInTheDocument();
  const anulada = screen.getByRole('row', { name: /Comanda #6/ });
  expect(
    within(anulada).getByRole('button', { name: 'Ver detalle de la comanda #6' }),
  ).toBeInTheDocument();
  expect(within(anulada).queryByRole('button', { name: /Cobrar|Cerrar comanda/ })).toBeNull();
});

it('una comanda facturada no se cobra ni se reabre de nuevo', () => {
  render(<ComandasTabla {...props} />);

  const cobrar = screen.getByRole('button', { name: 'Cobrar comanda #5' });
  expect(cobrar).toBeDisabled();
  expect(cobrar).toHaveAttribute('title', 'Ya está facturada');
  const reabrir = screen.getByRole('button', { name: 'Reabrir comanda #5' });
  expect(reabrir).toBeDisabled();
  expect(reabrir).toHaveAttribute('title', 'Ya está facturada');
  expect(screen.getByRole('button', { name: 'Reabrir comanda #4' })).toBeEnabled();
});

it('«Cerrar» pide operar comandas y «Cobrar», cobrar', () => {
  const { unmount } = render(<ComandasTabla {...props} puedeOperar={false} />);
  expect(screen.queryByRole('button', { name: 'Cerrar comanda #3' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Cobrar comanda #4' })).toBeInTheDocument();
  unmount();

  render(<ComandasTabla {...props} puedeFacturar={false} />);
  expect(screen.getByRole('button', { name: 'Cerrar comanda #3' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Cobrar/ })).toBeNull();
});

it('presenta las acciones secundarias como iconos con title y aria-label', () => {
  render(<ComandasTabla {...props} />);

  const entregas = screen.getByRole('button', { name: 'Entregas de la comanda #3' });
  expect(entregas).toHaveTextContent('Entregas');
  expect(entregas.parentElement).toHaveClass('flex', 'justify-end', 'whitespace-nowrap');
  expect(screen.getByRole('button', { name: 'Anular comanda #3' })).toHaveAttribute(
    'title',
    'Anular comanda',
  );
  expect(screen.getByRole('button', { name: 'Modificar comanda #3' })).toHaveAttribute(
    'title',
    'Modificar',
  );
  expect(screen.getByRole('button', { name: 'Cambiar mozo de la comanda #3' })).toHaveAttribute(
    'title',
    'Cambiar mozo',
  );
  expect(screen.queryByRole('button', { name: /Facturar comanda/ })).toBeNull();
});

it('el encargado ve en «Avance» lo listo sobre lo pedido y lo entregado sobre lo listo', () => {
  render(<ComandasTabla {...props} />);

  const fila = screen.getByRole('row', { name: /Comanda #3/ });
  expect(within(fila).getByText('3/5 listos')).toBeInTheDocument();
  expect(within(fila).getByText('1/3 entregados')).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: 'Avance' })).toBeInTheDocument();
});

it('el chef ve solo lo listo y el mozo solo lo entregado', () => {
  const { unmount } = render(<ComandasTabla {...props} verEntregados={false} />);
  const delChef = screen.getByRole('row', { name: /Comanda #3/ });
  expect(within(delChef).getByText('3/5 listos')).toBeInTheDocument();
  expect(within(delChef).queryByText(/entregados/)).toBeNull();
  unmount();

  render(<ComandasTabla {...props} verListos={false} />);
  const delMozo = screen.getByRole('row', { name: /Comanda #3/ });
  expect(within(delMozo).getByText('1/3 entregados')).toBeInTheDocument();
  expect(within(delMozo).queryByText(/listos/)).toBeNull();
});

it('una comanda anulada o sin unidades informadas no muestra avance', () => {
  render(<ComandasTabla {...props} />);

  for (const id of [4, 6]) {
    const fila = screen.getByRole('row', { name: new RegExp(`Comanda #${id}`) });
    expect(within(fila).queryByText(/listos|entregados/)).toBeNull();
  }
});

it('el chef abre «Entregas» en una ABIERTA y «Ver detalle» en las demás', () => {
  render(
    <ComandasTabla {...props} puedeOperar={false} puedeFacturar={false} verEntregados={false} />,
  );

  expect(screen.getByRole('button', { name: 'Entregas de la comanda #3' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Ver detalle de la comanda #4' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Cerrar comanda #3' })).toBeNull();
});
