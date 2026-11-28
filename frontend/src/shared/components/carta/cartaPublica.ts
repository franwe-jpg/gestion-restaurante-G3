import { NOMBRE_RESTAURANTE } from '../../marca';

/** Ruta de la carta para el cliente (EXT-01), fuera del menú y sin sesión. */
export const RUTA_CARTA_PUBLICA = '/carta';

export type ResultadoCompartir = 'compartido' | 'copiado' | 'cancelado' | 'error';

/** URL absoluta de la carta pública, la que se comparte y va en el QR. */
export function urlCartaPublica(): string {
  return `${window.location.origin}${RUTA_CARTA_PUBLICA}`;
}

function cancelado(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** Usa el menú de compartir del dispositivo si existe; si no, copia el link al portapapeles. */
export async function compartirCarta(url: string): Promise<ResultadoCompartir> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: `Nuestra carta · ${NOMBRE_RESTAURANTE}`, url });
      return 'compartido';
    } catch (error) {
      if (cancelado(error)) return 'cancelado';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copiado';
  } catch {
    return 'error';
  }
}
