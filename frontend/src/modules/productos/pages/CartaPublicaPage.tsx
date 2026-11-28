import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { RotateCcw, UtensilsCrossed } from 'lucide-react';

import { Button } from '../../../shared/components/ui/button';
import { useApi } from '../../../shared/hooks/useApi';
import type { EstadoConsulta } from '../../../shared/hooks/useApi';
import { cn } from '../../../shared/lib/utils';
import { obtenerCartaPublica } from '../api';
import { NOMBRE_RESTAURANTE } from '../cartaPublica';
import { BotonPdfCarta, CartaPublicaPortada } from '../components/CartaPublicaPortada';
import { CartaPublicaNavegacion } from '../components/CartaPublicaNavegacion';
import { CartaPublicaSeccion } from '../components/CartaPublicaSeccion';
import { FONDO_PORTADA, FUENTE_CARTA, TEXTO_SUAVE } from '../components/estiloCartaPublica';
import { Ornamento } from '../components/Ornamento';
import { useDescargaCartaPdf } from '../../../shared/components/carta/useDescargaCartaPdf';
import type { SeccionCartaPublica } from '../types';

const TITULO_DOCUMENTO = `Nuestra carta · ${NOMBRE_RESTAURANTE}`;

function useTituloDocumento(titulo: string) {
  useEffect(() => {
    const anterior = document.title;
    document.title = titulo;
    return () => {
      document.title = anterior;
    };
  }, [titulo]);
}

function Aviso({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fdf0dc] text-[#9a3412] dark:bg-amber-300/10 dark:text-amber-300">
        <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className={cn(FUENTE_CARTA, 'mt-5 text-2xl text-stone-900 dark:text-[#f5ead8]')}>
        {titulo}
      </p>
      {children}
    </div>
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando la carta" className="mx-auto max-w-5xl px-4 py-14">
      <div aria-hidden="true" className="animate-pulse space-y-6">
        <div className="mx-auto h-8 w-48 rounded-full bg-[#efe3cf] dark:bg-[#2a221a]" />
        <div className="h-64 rounded-3xl bg-[#f5ecdd] dark:bg-[#1c1712]" />
      </div>
      <p className={cn('mt-6 text-center text-sm', TEXTO_SUAVE)}>Preparando la carta...</p>
    </div>
  );
}

function Secciones({ secciones }: { secciones: SeccionCartaPublica[] }) {
  return (
    <>
      <CartaPublicaNavegacion secciones={secciones} />
      <main className="mx-auto max-w-5xl space-y-16 px-4 py-12 sm:px-6 sm:py-16">
        {secciones.map((seccion, indice) => (
          <CartaPublicaSeccion key={seccion.id} seccion={seccion} numero={indice + 1} />
        ))}
      </main>
    </>
  );
}

function CuerpoCarta({ carta }: { carta: EstadoConsulta<SeccionCartaPublica[]> }) {
  if (carta.cargando) return <Cargando />;
  if (carta.error) {
    return (
      <Aviso titulo="No pudimos cargar la carta.">
        <p className={cn('mt-2 text-sm', TEXTO_SUAVE)}>{carta.error}</p>
        <Button variant="brand-outline" className="mt-6 rounded-full" onClick={carta.recargar}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reintentar
        </Button>
      </Aviso>
    );
  }
  const secciones = carta.datos ?? [];
  if (secciones.length === 0) {
    return <Aviso titulo="La carta no tiene productos disponibles por el momento." />;
  }
  return <Secciones secciones={secciones} />;
}

function Pie({ descargando, onDescargar }: { descargando: boolean; onDescargar: () => void }) {
  return (
    <footer className={cn('px-6 py-14 text-center text-amber-50', FONDO_PORTADA)}>
      <Ornamento className="text-amber-300/70" />
      <p className={cn(FUENTE_CARTA, 'mt-4 text-3xl text-[#fdf6e3]')}>{NOMBRE_RESTAURANTE}</p>
      <p className="mt-2 text-sm text-amber-100/70">Precios en pesos argentinos.</p>
      <BotonPdfCarta descargando={descargando} onDescargar={onDescargar} className="mt-7" />
    </footer>
  );
}

/** Carta para el cliente (EXT-01): pública, sin menú lateral ni sesión. */
export function CartaPublicaPage() {
  useTituloDocumento(TITULO_DOCUMENTO);
  const carta = useApi(obtenerCartaPublica, 'carta-publica');
  const pdf = useDescargaCartaPdf();
  return (
    <div className="min-h-screen bg-[#faf5ec] bg-[radial-gradient(rgb(124_45_18/0.07)_1px,transparent_1px)] bg-size-[20px_20px] text-stone-800 dark:bg-[#14100c] dark:bg-[radial-gradient(rgb(251_191_36/0.05)_1px,transparent_1px)] dark:text-stone-200">
      <CartaPublicaPortada descargando={pdf.descargando} onDescargar={pdf.descargar} />
      <CuerpoCarta carta={carta} />
      <Pie descargando={pdf.descargando} onDescargar={pdf.descargar} />
    </div>
  );
}
