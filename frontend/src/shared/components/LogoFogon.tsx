import { cn } from '../lib/utils';

/**
 * Logo de Fogón del Valle: un plato con fuego entre tenedor y cuchillo.
 * Usa `currentColor`, así que toma el color del texto que lo rodea.
 * El favicon (`public/favicon.svg`) repite el mismo dibujo.
 */
export function LogoFogon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('h-5 w-5', className)}
    >
      <path d="M12 2c2 2.4 3.5 4.8 3.5 7.6 0 1.6-1.6 2.9-3.5 2.9s-3.5-1.3-3.5-2.9c0-1.8.8-3.1 1.7-4.1.1 1.3.6 2.2 1.2 2.6-.2-2.2 0-4.1.6-6.1z" />
      <path d="M7 15h10M8 15c.5 2 2 3.5 4 3.5s3.5-1.5 4-3.5" />
      <path d="M1.5 9v2.5a1.5 1.5 0 0 0 3 0V9M3 9v10" />
      <path d="M22 15.5V9a2.5 3 0 0 0-2.5 3v2.5c0 .6.4 1 1 1H22Zm0 0v3.5" />
    </svg>
  );
}
