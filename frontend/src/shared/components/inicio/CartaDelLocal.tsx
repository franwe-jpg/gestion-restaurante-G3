import { AccionesCarta } from '../carta/AccionesCarta';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

export interface CartaDelLocalProps {
  /** `CARTA_GESTIONAR`: agrega «Gestionar carta» hacia la gestión de productos. */
  puedeGestionar: boolean;
}

/** Acciones de la carta pública desde Inicio: compartir, QR, PDF, verla y gestionarla (EXT-01). */
export function CartaDelLocal({ puedeGestionar }: CartaDelLocalProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Carta</CardTitle>
      </CardHeader>
      <CardContent>
        <nav aria-label="Acciones de la carta" className="-mx-4 flex flex-col gap-0.5">
          <AccionesCarta variante="lista" rutaGestion={puedeGestionar ? '/productos' : undefined} />
        </nav>
      </CardContent>
    </Card>
  );
}
