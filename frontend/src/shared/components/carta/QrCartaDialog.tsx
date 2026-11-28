import { useRef } from 'react';
import { Download } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { useToast } from '../../hooks/useToast';
import { guardarArchivo } from '../../lib/guardarArchivo';

import { crearFlyerQr } from './qrPng';

const NOMBRE_PNG = 'carta-qr.png';

export interface QrCartaDialogProps {
  abierto: boolean;
  onCerrar: () => void;
  url: string;
}

/** QR de la carta pública para imprimir en las mesas (EXT-01). */
export function QrCartaDialog({ abierto, onCerrar, url }: QrCartaDialogProps) {
  const { mostrarToast } = useToast();
  const qrRef = useRef<SVGSVGElement>(null);

  const descargar = async () => {
    const png = qrRef.current ? await crearFlyerQr(qrRef.current, url).catch(() => null) : null;
    if (png) {
      guardarArchivo(png, NOMBRE_PNG);
      return;
    }
    mostrarToast({ titulo: 'No se pudo generar la imagen del QR.', variante: 'danger' });
  };

  return (
    <Dialog
      open={abierto}
      onOpenChange={(abrir) => !abrir && onCerrar()}
      title="QR de la carta"
      description="Los clientes lo escanean con el celular y ven la carta sin iniciar sesión."
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onCerrar}>
            Cerrar
          </Button>
          <Button onClick={() => void descargar()}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Descargar PNG
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <div className="rounded-xl bg-[#ffffff] p-4 ring-1 ring-slate-200">
          <QRCodeSVG
            ref={qrRef}
            value={url}
            size={208}
            level="M"
            marginSize={2}
            title={`QR de ${url}`}
            role="img"
            aria-label="Código QR de la carta"
          />
        </div>
        <p className="text-center font-mono text-sm break-all text-slate-600">{url}</p>
        <p className="text-center text-xs text-slate-500">
          La imagen descargada incluye el nombre, el título y el horario, lista para imprimir.
        </p>
      </div>
    </Dialog>
  );
}
