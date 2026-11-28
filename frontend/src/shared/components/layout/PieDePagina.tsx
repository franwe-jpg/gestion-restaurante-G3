import { Download, FileText, Presentation } from 'lucide-react';

import { DOCUMENTOS, type DocumentoDelProyecto } from '../../documentos';
import { NOMBRE_RESTAURANTE } from '../../marca';
import { cn } from '../../lib/utils';

/** Alto del pie: el contenido y la barra lateral dejan este lugar libre abajo. */
const ALTO_PIE = 'h-12';

const ICONOS = { documento: FileText, infografia: Presentation };

const ESTILO_PILDORA =
  'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-amber-950';

/**
 * El enlace abre el documento en otra pestaña (`target="_blank"`) y además lo descarga con un
 * ancla temporal, como en el sistema de referencia.
 */
function descargar(documento: DocumentoDelProyecto) {
  const ancla = document.createElement('a');
  ancla.href = documento.url;
  ancla.download = documento.nombreArchivo;
  document.body.appendChild(ancla);
  ancla.click();
  ancla.remove();
}

function BotonDocumento({ documento }: { documento: DocumentoDelProyecto }) {
  const Icono = ICONOS[documento.tipo];
  const contenido = (
    <>
      <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">{documento.etiqueta}</span>
      <Download className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
    </>
  );
  if (!documento.disponible) {
    return (
      <span
        role="link"
        aria-disabled="true"
        aria-label={`${documento.etiqueta} (próximamente)`}
        title="Próximamente"
        className={cn(ESTILO_PILDORA, 'cursor-not-allowed bg-amber-900/70 text-amber-200/60')}
      >
        {contenido}
      </span>
    );
  }
  return (
    <a
      href={documento.url}
      download={documento.nombreArchivo}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={documento.etiqueta}
      title={`Abrir y descargar ${documento.etiqueta}`}
      onClick={() => descargar(documento)}
      className={cn(ESTILO_PILDORA, 'bg-amber-400 text-amber-950 hover:bg-amber-300')}
    >
      {contenido}
    </a>
  );
}

/**
 * Barra fija al pie de las pantallas con sesión y del inicio de sesión (no de la carta pública):
 * fondo marrón de la marca, texto claro y los documentos en píldoras ámbar, todo centrado.
 */
export function PieDePagina() {
  return (
    <footer
      className={cn(
        ALTO_PIE,
        'fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-3 border-t border-amber-900 bg-amber-950 px-4 text-amber-50 sm:gap-5 dark:border-amber-900/60 dark:bg-[#140b05]',
      )}
    >
      <p className="min-w-0 truncate text-xs text-amber-100/90">
        © 2026 {NOMBRE_RESTAURANTE}
        <span className="hidden md:inline"> · ISFPP 2026 · Grupo 3 · UNPSJB</span>
      </p>
      <nav aria-label="Documentos del proyecto" className="flex shrink-0 items-center gap-2">
        {DOCUMENTOS.map((documento) => (
          <BotonDocumento key={documento.url} documento={documento} />
        ))}
      </nav>
    </footer>
  );
}
