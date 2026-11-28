import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { MemoryRouter } from 'react-router-dom';

import { guardarArchivo } from '../../lib/guardarArchivo';
import { ToastProvider } from '../ui/toast';

import { descargarCartaPdf } from './api';

import { AccionesCarta } from './AccionesCarta';

vi.mock('./api');
vi.mock('../../lib/guardarArchivo');

const URL_PUBLICA = `${window.location.origin}/carta`;
let escribir: ReturnType<typeof vi.fn>;

function abrir() {
  render(
    <ToastProvider>
      <AccionesCarta />
    </ToastProvider>,
  );
}

beforeEach(() => {
  escribir = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', {
    ...navigator,
    share: undefined,
    clipboard: { writeText: escribir },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it('sin menú de compartir, copia el link público y lo confirma', async () => {
  abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Compartir link' }));

  expect(await screen.findByText('Link copiado al portapapeles.')).toBeInTheDocument();
  expect(escribir).toHaveBeenCalledWith(URL_PUBLICA);
});

it('si no puede copiar, avisa y muestra el link para copiarlo a mano', async () => {
  escribir.mockRejectedValue(new Error('sin permiso'));

  abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Compartir link' }));

  expect(await screen.findByText('No se pudo copiar el link.')).toBeInTheDocument();
  expect(screen.getByText(URL_PUBLICA)).toBeInTheDocument();
});

it('con menú de compartir del dispositivo, lo usa y no muestra aviso', async () => {
  const compartir = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, share: compartir });

  abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Compartir link' }));

  await vi.waitFor(() =>
    expect(compartir).toHaveBeenCalledWith(expect.objectContaining({ url: URL_PUBLICA })),
  );
  expect(screen.queryByText('Link copiado al portapapeles.')).toBeNull();
});

it('Generar QR abre el diálogo con el QR y el link público', () => {
  abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Generar QR' }));

  const dialogo = screen.getByRole('dialog', { name: 'QR de la carta' });
  expect(within(dialogo).getByRole('img', { name: 'Código QR de la carta' })).toBeInTheDocument();
  expect(within(dialogo).getByText(URL_PUBLICA)).toBeInTheDocument();
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('Descargar PDF pide el archivo a la API y lo guarda', async () => {
  const archivo = new Blob(['%PDF-'], { type: 'application/pdf' });
  vi.mocked(descargarCartaPdf).mockResolvedValue({ datos: archivo, exito: true });

  abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Descargar PDF' }));

  await vi.waitFor(() => expect(guardarArchivo).toHaveBeenCalledWith(archivo, 'carta.pdf'));
});

it('Ver carta pública abre la página pública en otra pestaña', () => {
  abrir();

  const enlace = screen.getByRole('link', { name: 'Ver carta pública' });
  expect(enlace).toHaveAttribute('href', '/carta');
  expect(enlace).toHaveAttribute('target', '_blank');
});

it('en la variante lista agrega «Gestionar carta» hacia la ruta de gestión', () => {
  render(
    <MemoryRouter>
      <ToastProvider>
        <AccionesCarta variante="lista" rutaGestion="/productos" />
      </ToastProvider>
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'Gestionar carta' })).toHaveAttribute(
    'href',
    '/productos',
  );
  expect(screen.getByRole('button', { name: 'Compartir link' })).toHaveClass('w-full');
});

it('sin ruta de gestión no ofrece «Gestionar carta»', () => {
  abrir();

  expect(screen.queryByRole('link', { name: 'Gestionar carta' })).toBeNull();
});
