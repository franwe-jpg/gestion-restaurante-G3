import { useEffect, useState } from 'react';

// Una sección queda activa cuando cruza la franja superior de la pantalla, bajo la barra fija.
const MARGEN_OBSERVADOR = '-20% 0px -70% 0px';

/** Id de la sección visible para resaltar su botón en la navegación (sin efecto en jsdom). */
export function useSeccionActiva(ids: string[]): string | null {
  const [activa, setActiva] = useState<string | null>(ids[0] ?? null);
  const clave = ids.join('|');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observador = new IntersectionObserver(
      (entradas) => {
        const visible = entradas.find((entrada) => entrada.isIntersecting);
        if (visible) setActiva(visible.target.id);
      },
      { rootMargin: MARGEN_OBSERVADOR },
    );
    clave.split('|').forEach((id) => {
      const elemento = document.getElementById(id);
      if (elemento) observador.observe(elemento);
    });
    return () => observador.disconnect();
  }, [clave]);

  return activa;
}
