import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Permiso } from '../../../shared/auth/permisos';
import { useSesion } from '../../../shared/auth/useSesion';
import { PageHeader } from '../../../shared/components/PageHeader';
import { Button } from '../../../shared/components/ui/button';
import { Tabs } from '../../../shared/components/ui/tabs';
import type { TabItem } from '../../../shared/components/ui/tabs';
import { useAbrirDesdeUrl } from '../../../shared/hooks/useAbrirDesdeUrl';
import { AtencionDialogs } from '../components/AtencionDialogs';
import { ComandasPanel } from '../components/ComandasPanel';
import { PanelClientes } from '../components/PanelClientes';
import { useComandas } from '../components/useComandas';
import { useEntregasModal } from '../components/useEntregasModal';
import { useReabrirComanda } from '../components/useReabrirComanda';
import { useAnularComanda } from '../components/useAnularComanda';
import { useCambioDeMozo } from '../components/useCambioDeMozo';
import { useCerrarComanda } from '../components/useCerrarComanda';

function accionesAtencion(
  recargar: () => void,
  setAlta: (abierto: boolean) => void,
  setAviso: (mensaje: string) => void,
) {
  return {
    creada() {
      setAlta(false);
      setAviso('Comanda creada');
      recargar();
    },
    modificada() {
      setAviso('Comanda modificada');
      recargar();
    },
  };
}

/** S4-03: `/atencion?mesa=<id>` abre «Nueva comanda»; se lee una vez y se quita de la URL. */
function useEnlacesAtencion() {
  const [parametros, setParametros] = useSearchParams();
  const navegar = useNavigate();
  const [mesaInicial, setMesaInicial] = useState(() => {
    const id = Number(parametros.get('mesa'));
    return Number.isInteger(id) && id > 0 ? String(id) : undefined;
  });
  useEffect(() => {
    if (!parametros.has('mesa')) return;
    setParametros(
      (anteriores) => {
        anteriores.delete('mesa');
        return anteriores;
      },
      { replace: true },
    );
  }, [parametros, setParametros]);
  const [alta, setAlta] = useState(mesaInicial !== undefined);
  useAbrirDesdeUrl('nueva', () => setAlta(true));
  return {
    alta,
    setAlta,
    mesaInicial,
    abrirAlta: () => {
      setMesaInicial(undefined);
      setAlta(true);
    },
    irAFacturar: (id: number) => navegar(`/pagos?comanda=${id}`),
  };
}

/**
 * `/atencion?verComanda=<id>` (desde el mapa del local) abre esa comanda en su diálogo de gestión:
 * entregas para quien opera, detalle para quien solo consulta. Se lee una vez y se quita de la URL.
 */
function useComandaDesdeUrl(abrir: (id: number) => void) {
  const [parametros, setParametros] = useSearchParams();
  const abrirRef = useRef(abrir);
  useEffect(() => {
    abrirRef.current = abrir;
  });
  const valor = parametros.get('verComanda');
  useEffect(() => {
    if (valor === null) return;
    const id = Number(valor);
    if (Number.isInteger(id) && id > 0) abrirRef.current(id);
    setParametros(
      (anteriores) => {
        const nuevos = new URLSearchParams(anteriores);
        nuevos.delete('verComanda');
        return nuevos;
      },
      { replace: true },
    );
  }, [valor, setParametros]);
}

/** Modal de entregas que además se abre desde `?verComanda=<id>`. */
/** Al cerrar «Entregas» se actualiza el listado para que «Avance» refleje lo marcado. */
function useEntregasConEnlace(alCerrar: () => void) {
  const modal = useEntregasModal();
  useComandaDesdeUrl(modal.irAEntregas);
  return {
    ...modal,
    salirDeEntregas: () => {
      modal.salirDeEntregas();
      alCerrar();
    },
  };
}

/** Número real de la mesa (lo trae el listado); si faltara, el id. */
function mesaDeLaFila(comanda?: { mesa_id: number; mesa_numero?: number | null }) {
  return comanda === undefined ? undefined : (comanda.mesa_numero ?? comanda.mesa_id);
}

/** «Cerrar» de una fila: el aviso nombra la mesa de esa comanda. */
function useCerrarDelListado(
  comandas: ReturnType<typeof useComandas>,
  avisar: (mensaje: string) => void,
) {
  return useCerrarComanda(comandas.recargar, avisar, (id) =>
    mesaDeLaFila(comandas.pagina?.items.find((comanda) => comanda.id === id)),
  );
}

/** Sin `COMANDAS_OPERAR` no hay `onNueva` y el encabezado no ofrece el alta. */
function EncabezadoAtencion({ onNueva }: { onNueva?: () => void }) {
  return (
    <PageHeader
      titulo="Atención al Público"
      descripcion="Toma de pedidos, seguimiento de comandas y estado de servicio en cocina."
      acciones={
        onNueva ? (
          <Button size="lg" onClick={onNueva}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            Nueva comanda
          </Button>
        ) : undefined
      }
    />
  );
}

/** Permisos que gobiernan los botones del diálogo de entregas. */
function permisosDeEntregas(puede: (permiso: Permiso) => boolean) {
  return {
    puedeEntregar: puede('COMANDAS_OPERAR'),
    puedeMarcarListo: puede('COMANDAS_MARCAR_LISTO'),
  };
}

/** La pestaña de clientes solo existe con `CLIENTES_GESTIONAR`; si no, ni se consulta. */
function seccionesDeAtencion(comandas: ReactNode, clientes: ReactNode | null): TabItem[] {
  const secciones: TabItem[] = [{ id: 'comandas', etiqueta: 'Comandas', contenido: comandas }];
  if (clientes) secciones.push({ id: 'clientes', etiqueta: 'Clientes', contenido: clientes });
  return secciones;
}

/** La primera pestaña («Comandas») es la activa por defecto. */
function PestanasDeAtencion({ secciones }: { secciones: TabItem[] }) {
  const [pestana, setPestana] = useState(secciones[0]?.id ?? 'comandas');
  return <Tabs items={secciones} valor={pestana} onCambiar={setPestana} />;
}

function PanelComandasDeLaPagina({
  comandas,
  aviso,
  opera,
  puede,
  irAEntregas,
  cerrar,
  setModificarId,
  reabrir,
  anular,
  cambioMozo,
  irAFacturar,
}: {
  comandas: ReturnType<typeof useComandas>;
  aviso: string;
  opera: boolean;
  puede: (permiso: Permiso) => boolean;
  irAEntregas: (id: number) => void;
  cerrar: (id: number) => void;
  setModificarId: (id: number | null) => void;
  reabrir: (id: number) => void;
  anular: (id: number) => void;
  cambioMozo: ReturnType<typeof useCambioDeMozo>;
  irAFacturar: (id: number) => void;
}) {
  return (
    <ComandasPanel
      comandas={comandas}
      aviso={aviso}
      puedeOperar={opera}
      puedeFacturar={puede('PAGOS_OPERAR')}
      verListos={puede('COMANDAS_MARCAR_LISTO')}
      verEntregados={opera}
      onCerrar={cerrar}
      onEntregas={irAEntregas}
      onModificar={setModificarId}
      onReabrir={reabrir}
      onAnular={anular}
      onFacturar={irAFacturar}
      onCambiarMozo={cambioMozo.abrir}
    />
  );
}

function DialogosDeAtencion({
  enlaces,
  opera,
  modificarId,
  setModificarId,
  entregas,
  cambioMozo,
  puede,
  acciones,
  salirDeEntregas,
}: {
  enlaces: ReturnType<typeof useEnlacesAtencion>;
  opera: boolean;
  modificarId: number | null;
  setModificarId: (id: number | null) => void;
  entregas: ReturnType<typeof useEntregasModal>['entregas'];
  cambioMozo: ReturnType<typeof useCambioDeMozo>;
  puede: (permiso: Permiso) => boolean;
  acciones: ReturnType<typeof accionesAtencion>;
  salirDeEntregas: () => void;
}) {
  return (
    <AtencionDialogs
      alta={opera && enlaces.alta}
      mesaInicial={enlaces.mesaInicial}
      modificarId={modificarId}
      entregas={entregas}
      cambioMozo={cambioMozo}
      {...permisosDeEntregas(puede)}
      onAlta={enlaces.setAlta}
      onCreada={acciones.creada}
      onSalirEntregas={salirDeEntregas}
      onSalirModificar={() => setModificarId(null)}
      onModificada={acciones.modificada}
    />
  );
}

export function AtencionPage() {
  const { puede } = useSesion();
  const opera = puede('COMANDAS_OPERAR');
  const comandas = useComandas();
  const enlaces = useEnlacesAtencion();
  const [modificarId, setModificarId] = useState<number | null>(null);
  const [aviso, setAviso] = useState('');
  const { entregas, irAEntregas, salirDeEntregas } = useEntregasConEnlace(comandas.actualizar);
  const cerrar = useCerrarDelListado(comandas, setAviso);
  const reabrir = useReabrirComanda(comandas.recargar, setAviso);
  const anular = useAnularComanda(comandas.recargar, setAviso);
  const cambioMozo = useCambioDeMozo(comandas.recargar, setAviso);
  const acciones = accionesAtencion(comandas.recargar, enlaces.setAlta, setAviso);
  const secciones = seccionesDeAtencion(
    <PanelComandasDeLaPagina
      comandas={comandas}
      aviso={aviso}
      opera={opera}
      puede={puede}
      irAEntregas={irAEntregas}
      cerrar={(id) => void cerrar(id)}
      setModificarId={setModificarId}
      reabrir={(id) => void reabrir(id)}
      anular={(id) => void anular(id)}
      cambioMozo={cambioMozo}
      irAFacturar={enlaces.irAFacturar}
    />,
    puede('CLIENTES_GESTIONAR') ? <PanelClientes /> : null,
  );
  return (
    <div className="space-y-6">
      <EncabezadoAtencion onNueva={opera ? enlaces.abrirAlta : undefined} />
      <PestanasDeAtencion secciones={secciones} />
      <DialogosDeAtencion
        enlaces={enlaces}
        opera={opera}
        modificarId={modificarId}
        setModificarId={setModificarId}
        entregas={entregas}
        cambioMozo={cambioMozo}
        puede={puede}
        acciones={acciones}
        salirDeEntregas={salirDeEntregas}
      />
    </div>
  );
}
