import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';

import { cn } from '../../../shared/lib/utils';
import { idSeccionPublica } from '../cartaPublica';
import type { SeccionCartaPublica } from '../types';

import { useSeccionActiva } from './useSeccionActiva';

const PILDORA =
  'block rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-700';
const PILDORA_INACTIVA =
  'bg-[#fffaf1] text-stone-700 ring-[#e8d9bf] hover:bg-[#fbeedb] hover:text-stone-900 dark:bg-[#1f1a14] dark:text-stone-300 dark:ring-[#3a2e22] dark:hover:bg-[#2a221a]';
const PILDORA_ACTIVA =
  'bg-[#9a3412] text-[#fff7ed] ring-[#9a3412] dark:bg-[#f0c27b] dark:text-stone-900 dark:ring-[#f0c27b]';

function irA(evento: MouseEvent<HTMLAnchorElement>, id: string) {
  const destino = document.getElementById(id);
  if (!destino?.scrollIntoView) return;
  evento.preventDefault();
  destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Mantiene a la vista, dentro de la barra deslizable, el botón de la sección activa. */
function useCentrarActiva(activa: string | null) {
  const listaRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const lista = listaRef.current;
    const boton = lista?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!lista || !boton || typeof lista.scrollTo !== 'function') return;
    const izquierda = boton.offsetLeft - lista.clientWidth / 2 + boton.clientWidth / 2;
    lista.scrollTo({ left: izquierda, behavior: 'smooth' });
  }, [activa]);
  return listaRef;
}

export function CartaPublicaNavegacion({ secciones }: { secciones: SeccionCartaPublica[] }) {
  const activa = useSeccionActiva(secciones.map((seccion) => idSeccionPublica(seccion.id)));
  const listaRef = useCentrarActiva(activa);
  return (
    <nav
      aria-label="Secciones de la carta"
      className="sticky top-0 z-20 border-b border-[#eadcc4]/80 bg-[#faf5ec]/90 backdrop-blur-md dark:border-[#2e251c] dark:bg-[#14100c]/90"
    >
      <ul
        ref={listaRef}
        className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:justify-center sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {secciones.map((seccion) => {
          const id = idSeccionPublica(seccion.id);
          const esActiva = activa === id;
          return (
            <li key={seccion.id} className="shrink-0">
              <a
                href={`#${id}`}
                aria-current={esActiva ? 'true' : undefined}
                onClick={(evento) => irA(evento, id)}
                className={cn(PILDORA, esActiva ? PILDORA_ACTIVA : PILDORA_INACTIVA)}
              >
                {seccion.nombre}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
