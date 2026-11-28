import { Plus, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useSesion } from '../../auth/useSesion';

import { ENLACE_PRINCIPAL_GRANDE } from './estilos';

/**
 * Enlaces reales: no dependen de la API y abren el alta (`?nueva=1`) o «Facturar comanda»
 * (`?facturar=1`). Cada uno se muestra solo si el rol puede operar esa pantalla. Tienen el aspecto
 * del botón principal de Atención, Reservas y Pagos.
 */
export function AccesosRapidos() {
  const { puede } = useSesion();

  return (
    <>
      {puede('COMANDAS_OPERAR') && (
        <Link to="/atencion?nueva=1" className={ENLACE_PRINCIPAL_GRANDE}>
          <Plus className="h-5 w-5" aria-hidden="true" />
          Nueva comanda
        </Link>
      )}
      {puede('RESERVAS_OPERAR') && (
        <Link to="/reservas?nueva=1" className={ENLACE_PRINCIPAL_GRANDE}>
          <Plus className="h-5 w-5" aria-hidden="true" />
          Nueva reserva
        </Link>
      )}
      {puede('PAGOS_OPERAR') && (
        <Link to="/pagos?facturar=1" className={ENLACE_PRINCIPAL_GRANDE}>
          <Receipt className="h-5 w-5" aria-hidden="true" />
          Facturar
        </Link>
      )}
    </>
  );
}
