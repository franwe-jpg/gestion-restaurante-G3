import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { listarMesas } from '../api';
import type { Mesa } from '../types';

import { useMesasDelSalon } from './useMesasDelSalon';

vi.mock('../api');

const MESA: Mesa = {
  id: 1,
  numero: 3,
  capacidad: 4,
  sector: { id: 1, nombre: 'Salón principal' },
  estado: 'LIBRE',
};

function pagina(items: Mesa[], total: number, offset = 0) {
  return { datos: { items, total, limit: 100, offset }, exito: true };
}

afterEach(() => {
  vi.resetAllMocks();
});

describe('useMesasDelSalon', () => {
  it('consulta la primera página con limit 100 y offset 0 (CA 1 de #41)', async () => {
    vi.mocked(listarMesas).mockResolvedValue(pagina([MESA], 1));

    const { result } = renderHook(() => useMesasDelSalon());

    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(listarMesas).toHaveBeenCalledWith(100, 0);
    expect(listarMesas).toHaveBeenCalledTimes(1);
    expect(result.current.mesas).toEqual([MESA]);
    expect(result.current.error).toBeNull();
  });

  it('recorre todas las páginas hasta juntar el total', async () => {
    const otra = { ...MESA, id: 2, numero: 4 };
    vi.mocked(listarMesas)
      .mockResolvedValueOnce(pagina([MESA], 2))
      .mockResolvedValueOnce(pagina([otra], 2, 1));

    const { result } = renderHook(() => useMesasDelSalon());

    await waitFor(() => expect(result.current.mesas).toEqual([MESA, otra]));
    expect(listarMesas).toHaveBeenLastCalledWith(100, 1);
  });

  it('una página vacía corta el recorrido aunque el total diga más', async () => {
    vi.mocked(listarMesas)
      .mockResolvedValueOnce(pagina([MESA], 5))
      .mockResolvedValueOnce(pagina([], 5, 1));

    const { result } = renderHook(() => useMesasDelSalon());

    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(result.current.mesas).toEqual([MESA]);
    expect(listarMesas).toHaveBeenCalledTimes(2);
  });
});

describe('useMesasDelSalon: recarga y errores', () => {
  it('recargar vuelve a consultar', async () => {
    vi.mocked(listarMesas).mockResolvedValue(pagina([MESA], 1));
    const { result } = renderHook(() => useMesasDelSalon());
    await waitFor(() => expect(result.current.cargando).toBe(false));

    act(() => result.current.recargar());

    await waitFor(() => expect(listarMesas).toHaveBeenCalledTimes(2));
  });

  it('con otro valor de refresco vuelve a consultar (escenario Mesa creada)', async () => {
    vi.mocked(listarMesas).mockResolvedValue(pagina([MESA], 1));
    const { result, rerender } = renderHook(({ refresco }) => useMesasDelSalon(refresco), {
      initialProps: { refresco: 0 },
    });
    await waitFor(() => expect(result.current.cargando).toBe(false));

    rerender({ refresco: 1 });

    await waitFor(() => expect(listarMesas).toHaveBeenCalledTimes(2));
  });

  it('expone el error de la consulta', async () => {
    vi.mocked(listarMesas).mockResolvedValue({
      datos: null,
      exito: false,
      error: 'No se pudo conectar con el backend',
    });

    const { result } = renderHook(() => useMesasDelSalon());

    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(result.current.error).toBe('No se pudo conectar con el backend');
    expect(result.current.mesas).toEqual([]);
  });
});
