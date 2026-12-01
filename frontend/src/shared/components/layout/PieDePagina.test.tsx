import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { DOCUMENTOS } from '../../documentos';

import { PieDePagina } from './PieDePagina';

it('muestra el nombre del restaurante, el año y la cursada', () => {
  render(<PieDePagina />);

  const pie = screen.getByRole('contentinfo');
  expect(pie).toHaveTextContent('© 2026 Fogón del Valle · ISFPP 2026 · Grupo 3 · UNPSJB');
  expect(pie).toHaveClass('fixed', 'bottom-0');
});

it('el Documento ISFPP abre el PDF en otra pestaña y lo descarga', () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  render(<PieDePagina />);

  const enlace = screen.getByRole('link', { name: 'Documento ISFPP' });
  expect(enlace).toHaveAttribute('href', '/Informe-final-ISFPP-G3.pdf');
  expect(enlace).toHaveAttribute('download', 'Informe-final-ISFPP-G3.pdf');
  expect(enlace).toHaveAttribute('target', '_blank');
  fireEvent.click(enlace);
  expect(click).toHaveBeenCalled();
  click.mockRestore();
});

it('la Infografía está disponible: abre el HTML en otra pestaña y lo descarga', () => {
  render(<PieDePagina />);

  const infografia = screen.getByRole('link', { name: 'Infografía' });
  expect(infografia).toHaveAttribute('href', '/infografia.html');
  expect(infografia).toHaveAttribute('download', 'infografia.html');
  expect(infografia).not.toHaveAttribute('aria-disabled');
  expect(DOCUMENTOS.find((d) => d.etiqueta === 'Infografía')?.disponible).toBe(true);
});
