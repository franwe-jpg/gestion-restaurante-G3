import { useState } from 'react';

import { useToast } from '../../hooks/useToast';
import { guardarArchivo } from '../../lib/guardarArchivo';

import { descargarCartaPdf } from './api';

const NOMBRE_ARCHIVO = 'carta.pdf';

/** Descarga el PDF de la carta pública y avisa con un toast si falla (EXT-01). */
export function useDescargaCartaPdf() {
  const { mostrarToast } = useToast();
  const [descargando, setDescargando] = useState(false);

  const descargar = async () => {
    setDescargando(true);
    const respuesta = await descargarCartaPdf();
    setDescargando(false);
    if (respuesta.exito && respuesta.datos) {
      guardarArchivo(respuesta.datos, NOMBRE_ARCHIVO);
      return;
    }
    mostrarToast({
      titulo: 'No se pudo descargar la carta.',
      descripcion: respuesta.error ?? 'Intente de nuevo en unos minutos.',
      variante: 'danger',
    });
  };

  return { descargando, descargar };
}
