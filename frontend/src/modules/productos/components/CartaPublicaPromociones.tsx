import { BadgePercent } from 'lucide-react';

import type { PromocionCartaPublica } from '../types';

/** Insignias de las promociones vigentes; una NxM suma su descripción, porque no baja el precio. */
export function CartaPublicaPromociones({ promociones }: { promociones: PromocionCartaPublica[] }) {
  if (promociones.length === 0) return null;
  const explicaciones = promociones.filter((p) => p.tipo === 'NXM' && p.descripcion);
  return (
    <div className="mt-2 space-y-1">
      <ul aria-label="Promociones" className="flex flex-wrap gap-1.5">
        {promociones.map((promocion) => (
          <li
            key={promocion.nombre}
            className="inline-flex items-center gap-1 rounded-full bg-[#c2410c] px-2.5 py-0.5 text-[11px] font-semibold text-[#fff7ed] shadow-sm dark:bg-[#f0c27b] dark:text-stone-900"
          >
            <BadgePercent className="h-3.5 w-3.5" aria-hidden="true" />
            {promocion.nombre}
          </li>
        ))}
      </ul>
      {explicaciones.map((promocion) => (
        <p key={promocion.nombre} className="text-xs text-[#9a3412] italic dark:text-[#f0c27b]">
          {promocion.descripcion}
        </p>
      ))}
    </div>
  );
}
