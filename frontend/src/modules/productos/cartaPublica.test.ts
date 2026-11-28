import { expect, it } from 'vitest';

import { idSeccionPublica, NOMBRE_RESTAURANTE } from './cartaPublica';

it('idSeccionPublica arma el ancla de cada sección y el nombre es el compartido', () => {
  expect(idSeccionPublica(3)).toBe('seccion-3');
  expect(NOMBRE_RESTAURANTE).toBe('Fogón del Valle');
});
