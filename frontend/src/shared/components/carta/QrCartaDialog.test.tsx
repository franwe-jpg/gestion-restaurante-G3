import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { ToastProvider } from '../ui/toast';
import { guardarArchivo } from '../../lib/guardarArchivo';

import { crearFlyerQr } from './qrPng';

import { QrCartaDialog } from './QrCartaDialog';

vi.mock('./qrPng');
vi.mock('../../lib/guardarArchivo');

function abrir(onCerrar = vi.fn()) {
  render(
    <ToastProvider>
      <QrCartaDialog abierto onCerrar={onCerrar} url="https://resto.test/carta" />
    </ToastProvider>,
  );
  return onCerrar;
}

afterEach(() => {
  vi.resetAllMocks();
});

it('descarga el QR como PNG', async () => {
  const png = new Blob(['png'], { type: 'image/png' });
  vi.mocked(crearFlyerQr).mockResolvedValue(png);

  abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Descargar PNG' }));

  await vi.waitFor(() => expect(guardarArchivo).toHaveBeenCalledWith(png, 'carta-qr.png'));
  expect(crearFlyerQr).toHaveBeenCalledWith(expect.any(SVGSVGElement), 'https://resto.test/carta');
});

it('si no puede generar la imagen avisa con un toast', async () => {
  vi.mocked(crearFlyerQr).mockRejectedValue(new Error('sin canvas'));

  abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Descargar PNG' }));

  expect(await screen.findByText('No se pudo generar la imagen del QR.')).toBeInTheDocument();
  expect(guardarArchivo).not.toHaveBeenCalled();
});

it('Escape cierra el diálogo', () => {
  const onCerrar = abrir();

  fireEvent.keyDown(window, { key: 'Escape' });

  expect(onCerrar).toHaveBeenCalledTimes(1);
});
