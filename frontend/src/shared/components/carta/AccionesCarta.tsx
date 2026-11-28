import { useState } from 'react';
import { ExternalLink, FileDown, QrCode, Settings2, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useToast } from '../../hooks/useToast';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import type { ToastOptions } from '../ui/toast-context';

import { compartirCarta, RUTA_CARTA_PUBLICA, urlCartaPublica } from './cartaPublica';
import type { ResultadoCompartir } from './cartaPublica';
import { QrCartaDialog } from './QrCartaDialog';
import { useDescargaCartaPdf } from './useDescargaCartaPdf';

function avisoDe(resultado: ResultadoCompartir, url: string): ToastOptions | null {
  if (resultado === 'copiado') {
    return { titulo: 'Link copiado al portapapeles.', descripcion: url, variante: 'success' };
  }
  if (resultado === 'error') {
    return { titulo: 'No se pudo copiar el link.', descripcion: url, variante: 'danger' };
  }
  return null;
}

export interface AccionesCartaProps {
  /** `barra`: botones en fila (encabezado de la carta); `lista`: filas a todo el ancho (Inicio). */
  variante?: 'barra' | 'lista';
  /** Con permiso de gestión, agrega «Gestionar carta» hacia esta ruta interna. */
  rutaGestion?: string;
}

const ESTILO_ENLACE = {
  barra:
    'inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-xs font-medium text-brand-foreground hover:bg-brand-hover',
  lista:
    'inline-flex h-9 w-full items-center gap-2 rounded-md px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900',
};

/** Acciones de la carta para compartirla con los clientes (EXT-01): una sola implementación. */
export function AccionesCarta({ variante = 'barra', rutaGestion }: AccionesCartaProps) {
  const { mostrarToast } = useToast();
  const pdf = useDescargaCartaPdf();
  const [qrAbierto, setQrAbierto] = useState(false);
  const url = urlCartaPublica();
  const lista = variante === 'lista';
  const boton = lista
    ? ({ variant: 'ghost', size: 'md', className: 'w-full justify-start' } as const)
    : ({ variant: 'outline', size: 'sm' } as const);
  const icono = 'h-4 w-4 shrink-0';

  const compartir = async () => {
    const aviso = avisoDe(await compartirCarta(url), url);
    if (aviso) mostrarToast(aviso);
  };

  return (
    <>
      <Button {...boton} onClick={() => void compartir()}>
        <Share2 className={icono} aria-hidden="true" />
        Compartir link
      </Button>
      <Button {...boton} onClick={() => setQrAbierto(true)}>
        <QrCode className={icono} aria-hidden="true" />
        Generar QR
      </Button>
      <Button {...boton} disabled={pdf.descargando} onClick={() => void pdf.descargar()}>
        <FileDown className={icono} aria-hidden="true" />
        {pdf.descargando ? 'Descargando...' : 'Descargar PDF'}
      </Button>
      <a
        href={RUTA_CARTA_PUBLICA}
        target="_blank"
        rel="noreferrer"
        className={ESTILO_ENLACE[variante]}
      >
        <ExternalLink className={icono} aria-hidden="true" />
        Ver carta pública
      </a>
      {rutaGestion !== undefined && (
        <Link to={rutaGestion} className={cn(ESTILO_ENLACE[variante])}>
          <Settings2 className={icono} aria-hidden="true" />
          Gestionar carta
        </Link>
      )}
      <QrCartaDialog abierto={qrAbierto} onCerrar={() => setQrAbierto(false)} url={url} />
    </>
  );
}
