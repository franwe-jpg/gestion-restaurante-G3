import { Download } from 'lucide-react';

import { LogoFogon } from '../../../shared/components/LogoFogon';
import { Button } from '../../../shared/components/ui/button';
import { cn } from '../../../shared/lib/utils';
import { NOMBRE_RESTAURANTE } from '../cartaPublica';

import { FONDO_PORTADA, FUENTE_CARTA } from './estiloCartaPublica';
import { Ornamento } from './Ornamento';

export interface BotonPdfCartaProps {
  descargando: boolean;
  onDescargar: () => void;
  className?: string;
}

/** Botón claro sobre el fondo oscuro de la portada y del pie. */
export function BotonPdfCarta({ descargando, onDescargar, className }: BotonPdfCartaProps) {
  return (
    <Button
      variant="outline"
      size="lg"
      disabled={descargando}
      onClick={onDescargar}
      className={cn(
        'rounded-full border-amber-200/50 bg-transparent px-6 text-amber-50 enabled:hover:bg-amber-50/10 enabled:hover:text-amber-50 focus-visible:ring-amber-200 focus-visible:ring-offset-0',
        className,
      )}
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {descargando ? 'Preparando PDF...' : 'Descargar carta (PDF)'}
    </Button>
  );
}

function Destellos() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-amber-300/10 blur-3xl" />
      <div className="absolute -right-20 -bottom-28 h-80 w-80 rounded-full bg-orange-400/15 blur-3xl" />
      <div className="absolute inset-4 rounded-[2rem] border border-amber-200/15 sm:inset-6" />
    </div>
  );
}

export function CartaPublicaPortada(props: Omit<BotonPdfCartaProps, 'className'>) {
  return (
    <header className={cn('relative isolate text-amber-50', FONDO_PORTADA)}>
      <Destellos />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-8 pt-16 pb-20 text-center sm:pt-20 sm:pb-24">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-200/10 text-amber-200 ring-1 ring-amber-200/40">
          <LogoFogon className="h-8 w-8" />
        </span>
        <p className="mt-6 text-xs font-medium tracking-[0.35em] text-amber-200/80 uppercase">
          Bienvenidos a
        </p>
        <h1
          className={cn(
            FUENTE_CARTA,
            'mt-2 text-5xl font-semibold tracking-tight text-[#fdf6e3] sm:text-7xl',
          )}
        >
          {NOMBRE_RESTAURANTE}
        </h1>
        <Ornamento className="mt-6 text-amber-300/80" />
        <p className={cn(FUENTE_CARTA, 'mt-4 text-2xl text-amber-100/90 italic sm:text-3xl')}>
          Nuestra carta
        </p>
        <BotonPdfCarta {...props} className="mt-9" />
      </div>
    </header>
  );
}
