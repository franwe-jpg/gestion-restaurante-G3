import { formatearMoneda } from '../../../shared/lib/format';
import type { ProductoCartaPublica } from '../types';

function moneda(valor: string): string {
  return formatearMoneda(Number(valor));
}

/** Precio del producto; con promoción, el nuevo resaltado y el anterior tachado debajo. */
export function CartaPublicaPrecio({ producto }: { producto: ProductoCartaPublica }) {
  if (producto.precio_promocional === null) {
    return (
      <p className="shrink-0 font-semibold text-[#9a3412] tabular-nums dark:text-[#f0c27b]">
        {moneda(producto.precio)}
      </p>
    );
  }
  return (
    <p className="flex shrink-0 flex-col items-end leading-tight tabular-nums">
      <span className="sr-only">Precio con promoción:</span>
      <span className="rounded-md bg-[#c2410c] px-1.5 py-0.5 font-bold text-[#fff7ed] dark:bg-[#f0c27b] dark:text-stone-900">
        {moneda(producto.precio_promocional)}
      </span>
      <span className="sr-only">Precio anterior:</span>
      <del className="mt-1 text-xs text-stone-500 decoration-[#c2410c]/70 dark:text-stone-400">
        {moneda(producto.precio)}
      </del>
    </p>
  );
}
