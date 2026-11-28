import { cn } from '../../../shared/lib/utils';

export interface OrnamentoProps {
  className?: string;
}

/** Filete decorativo: línea, puntos y un rombo al centro. Toma el color del texto. */
export function Ornamento({ className }: OrnamentoProps) {
  return (
    <svg
      viewBox="0 0 160 14"
      aria-hidden="true"
      focusable="false"
      className={cn('mx-auto h-3.5 w-40', className)}
    >
      <path d="M2 7h58M100 7h58" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <circle cx="66" cy="7" r="1.6" fill="currentColor" />
      <circle cx="94" cy="7" r="1.6" fill="currentColor" />
      <path d="M80 1.5 85.5 7 80 12.5 74.5 7Z" fill="currentColor" />
    </svg>
  );
}
