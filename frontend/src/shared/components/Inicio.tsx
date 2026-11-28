import { useSesion } from '../auth/useSesion';

import { AccesosDelRol } from './inicio/AccesosDelRol';
import { AccesosRapidos } from './inicio/AccesosRapidos';
import { CartaDelLocal } from './inicio/CartaDelLocal';
import { EstadoDeCaja } from './inicio/EstadoDeCaja';
import { MapaDelLocal } from './inicio/MapaDelLocal';
import { PageHeader } from './PageHeader';

/** Cada bloque se monta solo si el rol puede leer sus datos: no se solicita lo prohibido. */
export function Inicio() {
  const { puede } = useSesion();
  const verMapa = puede('SALON_VER') && puede('RESERVAS_VER');
  const verCaja = puede('REPORTES_VER');
  const verCarta = puede('CARTA_VER');
  const columnaDerecha = verCaja || verCarta;

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Panel de Administración"
        descripcion="Sistema de gestión gastronómica. Seleccioná un módulo para operar."
        acciones={<AccesosRapidos />}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={columnaDerecha ? 'lg:col-span-2' : 'lg:col-span-3'}>
          {verMapa ? (
            <MapaDelLocal
              puedeOperarComandas={puede('COMANDAS_OPERAR')}
              puedeVerComandas={puede('COMANDAS_VER')}
              puedeFacturar={puede('PAGOS_OPERAR')}
            />
          ) : (
            <AccesosDelRol />
          )}
        </div>
        {columnaDerecha && (
          <div className="flex flex-col gap-6 self-start">
            {verCaja && <EstadoDeCaja />}
            {verCarta && <CartaDelLocal puedeGestionar={puede('CARTA_GESTIONAR')} />}
          </div>
        )}
      </div>
    </div>
  );
}
