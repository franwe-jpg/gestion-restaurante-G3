import { formatearMoneda } from '../../../shared/lib/format';
import { cn } from '../../../shared/lib/utils';
import type { MenuEjecutivoCartaPublica } from '../types';

import { FUENTE_CARTA, TEXTO_SUAVE } from './estiloCartaPublica';

function Incluye({ productos }: { productos: string[] }) {
  if (productos.length === 0) return null;
  return (
    <div className="mt-4 border-t border-dashed border-[#e8cfa6] pt-3 dark:border-[#4a3b2b]">
      <p className="text-[11px] font-semibold tracking-[0.25em] text-[#9a3412] uppercase dark:text-[#f0c27b]">
        Incluye
      </p>
      <ul className="mt-2 space-y-1 text-sm text-stone-700 dark:text-stone-300">
        {productos.map((producto) => (
          <li key={producto} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#c2410c]/70" />
            {producto}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Menú ejecutivo de M2: precio fijo y lo que incluye. Nunca tiene promociones. */
export function CartaPublicaMenuEjecutivo({ menu }: { menu: MenuEjecutivoCartaPublica }) {
  return (
    <article
      aria-label={menu.nombre}
      className="rounded-2xl bg-[#fff6e8] p-5 ring-1 ring-[#e8cfa6] dark:bg-[#231c15] dark:ring-[#3a2e22]"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h4
          className={cn(
            FUENTE_CARTA,
            'text-xl font-semibold text-stone-900 lining-nums dark:text-[#f5ead8]',
          )}
        >
          {menu.nombre}
        </h4>
        <p
          className={cn(
            FUENTE_CARTA,
            'shrink-0 text-xl font-semibold text-[#9a3412] lining-nums tabular-nums dark:text-[#f0c27b]',
          )}
        >
          {formatearMoneda(Number(menu.precio_fijo))}
        </p>
      </div>
      {menu.descripcion && (
        <p className={cn('mt-1 text-sm leading-relaxed italic', TEXTO_SUAVE)}>{menu.descripcion}</p>
      )}
      <Incluye productos={menu.productos} />
    </article>
  );
}
