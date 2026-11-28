import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { StatusBadge } from './status-badge';

it('una comanda Cerrada se muestra en rojo (variante danger)', () => {
  render(<StatusBadge estado="CERRADA" />);

  expect(screen.getByText('Cerrada')).toHaveClass('bg-danger-subtle', 'text-danger-strong');
});

it('Abierta sigue en azul (info) y un estado desconocido usa neutral', () => {
  render(
    <>
      <StatusBadge estado="abierta" />
      <StatusBadge estado="OTRO_ESTADO" />
    </>,
  );

  expect(screen.getByText('Abierta')).toHaveClass('bg-info-subtle');
  expect(screen.getByText('OTRO ESTADO')).not.toHaveClass('bg-danger-subtle');
});

it('Anulada se muestra en gris (neutral) para no confundirse con Cerrada', () => {
  render(<StatusBadge estado="ANULADA" />);

  expect(screen.getByText('Anulada')).not.toHaveClass('bg-danger-subtle');
});
