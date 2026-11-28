import { afterEach, expect, it, vi } from 'vitest';

import { compartirCarta, urlCartaPublica } from './cartaPublica';

const URL_PUBLICA = 'https://resto.test/carta';

function conNavegador(share: unknown, writeText = vi.fn().mockResolvedValue(undefined)) {
  vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } });
  return writeText;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('urlCartaPublica arma la URL absoluta con el origen actual', () => {
  expect(urlCartaPublica()).toBe(`${window.location.origin}/carta`);
});

it('compartirCarta usa el menú del dispositivo cuando existe', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  const escribir = conNavegador(share);

  expect(await compartirCarta(URL_PUBLICA)).toBe('compartido');
  expect(escribir).not.toHaveBeenCalled();
});

it('compartirCarta no copia nada si la persona cancela el menú', async () => {
  const escribir = conNavegador(vi.fn().mockRejectedValue(new DOMException('', 'AbortError')));

  expect(await compartirCarta(URL_PUBLICA)).toBe('cancelado');
  expect(escribir).not.toHaveBeenCalled();
});

it('compartirCarta copia el link si el menú del dispositivo falla', async () => {
  const escribir = conNavegador(vi.fn().mockRejectedValue(new Error('no permitido')));

  expect(await compartirCarta(URL_PUBLICA)).toBe('copiado');
  expect(escribir).toHaveBeenCalledWith(URL_PUBLICA);
});

it('compartirCarta informa error si tampoco puede copiar', async () => {
  conNavegador(undefined, vi.fn().mockRejectedValue(new Error('sin permiso')));

  expect(await compartirCarta(URL_PUBLICA)).toBe('error');
});
