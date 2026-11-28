/** Documentos del proyecto que ofrece el pie de página. Se sirven desde `frontend/public/`. */
export interface DocumentoDelProyecto {
  etiqueta: string;
  url: string;
  nombreArchivo: string;
  tipo: 'documento' | 'infografia';
  /** `false` muestra el botón deshabilitado con «Próximamente»; habilitarlo es cambiar esto. */
  disponible: boolean;
}

export const DOCUMENTOS: DocumentoDelProyecto[] = [
  {
    etiqueta: 'Infografía',
    url: '/infografia.html',
    nombreArchivo: 'infografia.html',
    tipo: 'infografia',
    disponible: false,
  },
  {
    etiqueta: 'Documento ISFPP',
    url: '/Informe-final-ISFPP-G3.pdf',
    nombreArchivo: 'Informe-final-ISFPP-G3.pdf',
    tipo: 'documento',
    disponible: true,
  },
];
