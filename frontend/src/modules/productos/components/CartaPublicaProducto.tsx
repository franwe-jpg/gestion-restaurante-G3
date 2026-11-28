import { cn } from '../../../shared/lib/utils';
import { urlDeImagen } from '../api';
import type { ProductoCartaPublica } from '../types';

import { CartaPublicaPrecio } from './CartaPublicaPrecio';
import { CartaPublicaPromociones } from './CartaPublicaPromociones';
import { FUENTE_CARTA, TEXTO_SUAVE } from './estiloCartaPublica';

function Etiquetas({ etiquetas }: { etiquetas: string[] }) {
  if (etiquetas.length === 0) return null;
  return (
    <ul aria-label="Etiquetas" className="mt-2 flex flex-wrap gap-1.5">
      {etiquetas.map((etiqueta) => (
        <li
          key={etiqueta}
          className="rounded-full bg-[#fdf0dc] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#9a3412] uppercase ring-1 ring-[#f3d7ae] dark:bg-amber-300/10 dark:text-amber-200 dark:ring-amber-300/20"
        >
          {etiqueta}
        </li>
      ))}
    </ul>
  );
}

export function CartaPublicaProducto({ producto }: { producto: ProductoCartaPublica }) {
  const imagen = urlDeImagen(producto.imagen_url);
  return (
    <article className="flex gap-4">
      {imagen && (
        <img
          src={imagen}
          alt={producto.nombre}
          loading="lazy"
          className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-[#eadcc4] dark:ring-[#3a2e22]"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h3
            className={cn(
              FUENTE_CARTA,
              'text-lg leading-snug font-semibold text-stone-900 lining-nums dark:text-[#f5ead8]',
            )}
          >
            {producto.nombre}
          </h3>
          <span
            aria-hidden="true"
            className="min-w-4 flex-1 -translate-y-1 border-b-2 border-dotted border-[#dcc9a9] dark:border-[#4a3b2b]"
          />
          <CartaPublicaPrecio producto={producto} />
        </div>
        {producto.descripcion && (
          <p className={cn('mt-1 text-sm leading-relaxed italic', TEXTO_SUAVE)}>
            {producto.descripcion}
          </p>
        )}
        <Etiquetas etiquetas={producto.etiquetas} />
        <CartaPublicaPromociones promociones={producto.promociones} />
      </div>
    </article>
  );
}
