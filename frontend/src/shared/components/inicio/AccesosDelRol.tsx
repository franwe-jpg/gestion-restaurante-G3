import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useSesion } from '../../auth/useSesion';
import { ELEMENTOS_NAVEGACION } from '../layout/navegacion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

/** Para qué sirve cada pantalla, en una línea. */
const DESCRIPCIONES: Record<string, string> = {
  '/atencion': 'Comandas del turno: ver el detalle y marcar lo que está listo en cocina.',
  '/reservas': 'Reservas del día y turnos de almuerzo y cena.',
  '/pagos': 'Facturar comandas y registrar cobros.',
  '/reportes': 'Informes de ventas, mozos, reservas y recaudación.',
  '/productos': 'Platos, postres y bebidas de la carta.',
  '/menus': 'Menús ejecutivos y promociones vigentes.',
  '/salon': 'Sectores, mesas, mozos y chefs.',
};

/**
 * Accesos a las pantallas que el rol puede usar, con una línea de ayuda. Se muestra en Inicio
 * cuando el rol no ve el mapa del local (por ejemplo, el chef), para que no quede vacío.
 */
export function AccesosDelRol() {
  const { puede } = useSesion();
  const accesos = ELEMENTOS_NAVEGACION.filter(
    (item) => item.ruta !== '/' && item.permiso !== null && puede(item.permiso),
  );
  if (accesos.length === 0) {
    return (
      <p className="text-sm text-slate-600">Elegí un módulo del menú lateral para continuar.</p>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tus accesos</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="-mx-2 divide-y divide-slate-100">
          {accesos.map(({ nombre, ruta, icono: Icono }) => (
            <li key={ruta}>
              <Link
                to={ruta}
                className="group flex items-center gap-3 rounded-md px-2 py-3 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="bg-brand-subtle text-primary-strong flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                  <Icono className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-slate-900">{nombre}</span>
                  <span className="block text-sm text-slate-500">{DESCRIPCIONES[ruta]}</span>
                </span>
                <ChevronRight
                  className="h-4 w-4 text-slate-400 group-hover:text-slate-700"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
