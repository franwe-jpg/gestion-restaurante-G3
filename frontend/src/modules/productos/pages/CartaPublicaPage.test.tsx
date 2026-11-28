import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { ToastProvider } from '../../../shared/components/ui/toast';
import { guardarArchivo } from '../../../shared/lib/guardarArchivo';
import { descargarCartaPdf } from '../../../shared/components/carta/api';
import { obtenerCartaPublica, urlDeImagen } from '../api';
import type { SeccionCartaPublica } from '../types';

import { CartaPublicaPage } from './CartaPublicaPage';

vi.mock('../api');
vi.mock('../../../shared/components/carta/api');
vi.mock('../../../shared/lib/guardarArchivo');

const SECCIONES: SeccionCartaPublica[] = [
  {
    id: 1,
    nombre: 'Entradas',
    productos: [
      {
        id: 10,
        nombre: 'Provoleta',
        categoria: 'PLATO',
        precio: '8500.00',
        descripcion: 'Con orégano y aceite de oliva',
        etiquetas: ['vegetariano'],
        imagen_url: null,
        precio_promocional: null,
        promociones: [],
      },
      {
        id: 12,
        nombre: 'Vacío',
        categoria: 'PLATO',
        precio: '18500.00',
        descripcion: null,
        etiquetas: [],
        imagen_url: null,
        precio_promocional: '16650.00',
        promociones: [{ nombre: 'Semana de la parrilla', descripcion: null, tipo: 'PORCENTAJE' }],
      },
      {
        id: 13,
        nombre: 'Pinta rubia',
        categoria: 'BEBIDA',
        precio: '5500.00',
        descripcion: null,
        etiquetas: [],
        imagen_url: null,
        precio_promocional: null,
        promociones: [
          { nombre: '2x1 en pintas', descripcion: 'Llevando dos, se paga una', tipo: 'NXM' },
        ],
      },
    ],
    menus_ejecutivos: [],
  },
  {
    id: 2,
    nombre: 'Menús',
    productos: [
      {
        id: 11,
        nombre: 'Guiso de lentejas',
        categoria: 'MENU_DEL_DIA',
        precio: '10500.00',
        descripcion: null,
        etiquetas: [],
        imagen_url: '/media/guiso.jpg',
        precio_promocional: null,
        promociones: [],
      },
    ],
    menus_ejecutivos: [
      {
        id: 1,
        nombre: 'Ejecutivo clásico',
        descripcion: 'Plato, bebida y postre',
        precio_fijo: '19500.00',
        productos: ['Milanesa napolitana', 'Flan casero'],
      },
    ],
  },
];

function abrir() {
  render(
    <ToastProvider>
      <CartaPublicaPage />
    </ToastProvider>,
  );
}

afterEach(() => {
  vi.resetAllMocks();
});

it('muestra la portada, la navegación y las secciones con sus productos', async () => {
  vi.mocked(obtenerCartaPublica).mockResolvedValue({ datos: SECCIONES, exito: true });
  abrir();

  expect(screen.getByRole('heading', { level: 1, name: 'Fogón del Valle' })).toBeInTheDocument();
  const entradas = await screen.findByRole('region', { name: 'Entradas' });
  expect(within(entradas).getByRole('heading', { name: 'Provoleta' })).toBeInTheDocument();
  expect(within(entradas).getByText('Con orégano y aceite de oliva')).toBeInTheDocument();
  expect(within(entradas).getByText('vegetariano')).toBeInTheDocument();
  expect(within(entradas).getByText(/^\$\s8\.500,00$/)).toBeInTheDocument();
  expect(within(entradas).queryByRole('img')).toBeNull();
  const navegacion = screen.getByRole('navigation', { name: 'Secciones de la carta' });
  expect(within(navegacion).getByRole('link', { name: 'Entradas' })).toHaveAttribute(
    'href',
    '#seccion-1',
  );
  expect(document.title).toBe('Nuestra carta · Fogón del Valle');
});

it('con promoción de precio tacha el anterior y muestra la insignia', async () => {
  vi.mocked(obtenerCartaPublica).mockResolvedValue({ datos: SECCIONES, exito: true });

  abrir();

  const vacio = (await screen.findByRole('heading', { name: 'Vacío' })).closest('article');
  if (!vacio) throw new Error('No se encontró el producto');
  expect(within(vacio).getByText(/16\.650,00/)).toBeInTheDocument();
  expect(within(vacio).getByText(/18\.500,00/).tagName).toBe('DEL');
  expect(within(vacio).getByRole('list', { name: 'Promociones' })).toHaveTextContent(
    'Semana de la parrilla',
  );
});

it('una promoción NxM muestra insignia y descripción sin tachar el precio', async () => {
  vi.mocked(obtenerCartaPublica).mockResolvedValue({ datos: SECCIONES, exito: true });

  abrir();

  const pinta = (await screen.findByRole('heading', { name: 'Pinta rubia' })).closest('article');
  if (!pinta) throw new Error('No se encontró el producto');
  expect(within(pinta).getByText('2x1 en pintas')).toBeInTheDocument();
  expect(within(pinta).getByText('Llevando dos, se paga una')).toBeInTheDocument();
  expect(within(pinta).queryByText(/5\.500,00/)?.tagName).not.toBe('DEL');
  expect(pinta.querySelector('del')).toBeNull();
});

it('la sección de menús se divide en menú del día y menú ejecutivo', async () => {
  vi.mocked(obtenerCartaPublica).mockResolvedValue({ datos: SECCIONES, exito: true });
  vi.mocked(urlDeImagen).mockImplementation((url) => (url ? `http://api${url}` : null));

  abrir();

  const menus = await screen.findByRole('region', { name: 'Menús' });
  const delDia = within(menus).getByRole('region', { name: 'Menú del día' });
  expect(within(delDia).getByRole('img', { name: 'Guiso de lentejas' })).toHaveAttribute(
    'src',
    'http://api/media/guiso.jpg',
  );
  const ejecutivos = within(menus).getByRole('region', { name: 'Menú ejecutivo' });
  const clasico = within(ejecutivos).getByRole('article', { name: 'Ejecutivo clásico' });
  expect(within(clasico).getByText(/19\.500,00/)).toBeInTheDocument();
  expect(within(clasico).getByText('Plato, bebida y postre')).toBeInTheDocument();
  expect(within(clasico).getByText('Incluye')).toBeInTheDocument();
  expect(within(clasico).getByText('Milanesa napolitana')).toBeInTheDocument();
  expect(within(clasico).getByText('Flan casero')).toBeInTheDocument();
});

it('sin productos disponibles muestra el aviso de carta vacía', async () => {
  vi.mocked(obtenerCartaPublica).mockResolvedValue({ datos: [], exito: true });

  abrir();

  expect(
    await screen.findByText('La carta no tiene productos disponibles por el momento.'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Secciones de la carta' })).toBeNull();
});

it('si falla la carga muestra el error y permite reintentar', async () => {
  vi.mocked(obtenerCartaPublica).mockResolvedValue({
    datos: null,
    exito: false,
    error: 'No se pudo conectar con el backend',
  });

  abrir();

  expect(await screen.findByText('No pudimos cargar la carta.')).toBeInTheDocument();
  expect(screen.getByText('No se pudo conectar con el backend')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(obtenerCartaPublica).toHaveBeenCalledTimes(2);
});

it('el botón de la portada descarga el PDF de la carta', async () => {
  const archivo = new Blob(['%PDF-'], { type: 'application/pdf' });
  vi.mocked(obtenerCartaPublica).mockResolvedValue({ datos: SECCIONES, exito: true });
  vi.mocked(descargarCartaPdf).mockResolvedValue({ datos: archivo, exito: true });

  abrir();
  fireEvent.click(
    within(screen.getByRole('banner')).getByRole('button', { name: 'Descargar carta (PDF)' }),
  );

  await vi.waitFor(() => expect(guardarArchivo).toHaveBeenCalledWith(archivo, 'carta.pdf'));
  expect(descargarCartaPdf).toHaveBeenCalledTimes(1);
});

it('si el PDF no se puede descargar avisa con un toast', async () => {
  vi.mocked(obtenerCartaPublica).mockResolvedValue({ datos: [], exito: true });
  vi.mocked(descargarCartaPdf).mockResolvedValue({ datos: null, exito: false, error: 'Caído' });

  abrir();
  fireEvent.click(
    within(screen.getByRole('banner')).getByRole('button', { name: 'Descargar carta (PDF)' }),
  );

  expect(await screen.findByText('No se pudo descargar la carta.')).toBeInTheDocument();
  expect(guardarArchivo).not.toHaveBeenCalled();
});
