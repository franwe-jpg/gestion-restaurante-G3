import type { ReactNode } from 'react';

import { cn } from '../../../shared/lib/utils';
import { idSeccionPublica } from '../cartaPublica';
import type { ProductoCartaPublica, SeccionCartaPublica } from '../types';

import { CartaPublicaMenuEjecutivo } from './CartaPublicaMenuEjecutivo';
import { CartaPublicaProducto } from './CartaPublicaProducto';
import { FUENTE_CARTA } from './estiloCartaPublica';
import { Ornamento } from './Ornamento';

export interface CartaPublicaSeccionProps {
  seccion: SeccionCartaPublica;
  numero: number;
}

function Productos({ productos }: { productos: ProductoCartaPublica[] }) {
  return (
    <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
      {productos.map((producto) => (
        <CartaPublicaProducto key={producto.id} producto={producto} />
      ))}
    </div>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="space-y-5">
      <div className="flex items-center gap-3">
        <h3
          className={cn(FUENTE_CARTA, 'shrink-0 text-xl text-[#9a3412] italic dark:text-[#f0c27b]')}
        >
          {titulo}
        </h3>
        <span aria-hidden="true" className="h-px flex-1 bg-[#e8cfa6] dark:bg-[#3a2e22]" />
      </div>
      {children}
    </section>
  );
}

/** Con menús, la sección se divide en «Menú del día» y «Menú ejecutivo». */
function Contenido({ seccion }: { seccion: SeccionCartaPublica }) {
  const delDia = seccion.productos.filter((p) => p.categoria === 'MENU_DEL_DIA');
  const otros = seccion.productos.filter((p) => p.categoria !== 'MENU_DEL_DIA');
  const ejecutivos = seccion.menus_ejecutivos;
  if (delDia.length === 0 && ejecutivos.length === 0) return <Productos productos={otros} />;
  return (
    <div className="space-y-10">
      {otros.length > 0 && <Productos productos={otros} />}
      {delDia.length > 0 && (
        <Bloque titulo="Menú del día">
          <Productos productos={delDia} />
        </Bloque>
      )}
      {ejecutivos.length > 0 && (
        <Bloque titulo="Menú ejecutivo">
          <div className="grid gap-5 md:grid-cols-2">
            {ejecutivos.map((menu) => (
              <CartaPublicaMenuEjecutivo key={menu.id} menu={menu} />
            ))}
          </div>
        </Bloque>
      )}
    </div>
  );
}

export function CartaPublicaSeccion({ seccion, numero }: CartaPublicaSeccionProps) {
  const id = idSeccionPublica(seccion.id);
  return (
    <section id={id} aria-labelledby={`titulo-${id}`} className="scroll-mt-20">
      <div className="mb-6 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-[#c2410c]/80 dark:text-amber-300/70">
          {String(numero).padStart(2, '0')}
        </p>
        <h2
          id={`titulo-${id}`}
          className={cn(
            FUENTE_CARTA,
            'mt-1 text-3xl font-semibold text-stone-900 sm:text-4xl dark:text-[#f5ead8]',
          )}
        >
          {seccion.nombre}
        </h2>
        <Ornamento className="mt-3 w-28 text-[#c2410c]/50 dark:text-amber-300/50" />
      </div>
      <div className="rounded-3xl bg-[#fffdf8] px-5 py-7 shadow-[0_18px_40px_-28px_rgba(124,45,18,0.45)] ring-1 ring-[#eadcc4] sm:px-9 sm:py-9 dark:bg-[#1c1712] dark:shadow-none dark:ring-[#30271d]">
        <Contenido seccion={seccion} />
      </div>
    </section>
  );
}
