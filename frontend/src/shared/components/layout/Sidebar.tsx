import { NavLink } from 'react-router-dom';

import { useSesion } from '../../auth/useSesion';
import { cn } from '../../lib/utils';
import { LogoFogon } from '../LogoFogon';
import { Separator } from '../ui/separator';

import { ELEMENTOS_NAVEGACION, GRUPOS_NAVEGACION } from './navegacion';
import type { ElementoNavegacion, GrupoNavegacion } from './navegacion';
import { inicialesDe, NOMBRE_DEL_ROL, nombreVisible } from './usuarioVisible';
import { NOMBRE_RESTAURANTE } from '../../marca';

export interface SidebarProps {
  colapsada?: boolean;
  alSeleccionarEnlace?: () => void;
  className?: string;
}

const claseEnlace = ({ isActive }: { isActive: boolean }) =>
  cn(
    'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
    isActive
      ? 'border-l-2 border-primary bg-primary-subtle font-semibold text-primary-strong'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  );

interface GrupoDelMenuProps {
  grupo: GrupoNavegacion;
  elementos: ElementoNavegacion[];
  colapsada: boolean;
  alSeleccionarEnlace?: () => void;
}

/** Un grupo del menú con su título; sin entradas visibles para el rol, no se muestra. */
function GrupoDelMenu({ grupo, elementos, colapsada, alSeleccionarEnlace }: GrupoDelMenuProps) {
  if (elementos.length === 0) return null;
  return (
    <div className="mb-3">
      {colapsada ? (
        <Separator className="my-2" />
      ) : (
        <p className="px-3 pt-1 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          {grupo}
        </p>
      )}
      <ul aria-label={grupo} className="space-y-1">
        {elementos.map((item) => {
          const Icono = item.icono;
          return (
            <li key={item.ruta}>
              <NavLink
                to={item.ruta}
                end={item.ruta === '/'}
                onClick={alSeleccionarEnlace}
                title={colapsada ? item.nombre : undefined}
                aria-label={colapsada ? item.nombre : undefined}
                className={claseEnlace}
              >
                <Icono
                  className="h-5 w-5 shrink-0 text-slate-500 group-hover:text-slate-900"
                  aria-hidden="true"
                />
                {!colapsada && <span className="truncate">{item.nombre}</span>}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Sidebar({ colapsada = false, alSeleccionarEnlace, className }: SidebarProps) {
  const { puede, usuario, rolActivo } = useSesion();
  const elementos = ELEMENTOS_NAVEGACION.filter(
    (item) => item.permiso === null || puede(item.permiso),
  );

  return (
    <aside
      aria-label="Navegación principal"
      className={cn(
        'flex h-full flex-col justify-between border-r border-slate-200 bg-white text-slate-800 transition-all duration-200',
        colapsada ? 'w-16' : 'w-64',
        className,
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Marca / Logo */}
        <div className="flex h-16 shrink-0 items-center px-4">
          <NavLink
            to="/"
            onClick={alSeleccionarEnlace}
            aria-label={`${NOMBRE_RESTAURANTE} · Ir al inicio`}
            className="focus-visible:ring-primary flex items-center gap-2.5 rounded-md font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2"
          >
            <span
              aria-hidden="true"
              className="bg-brand text-brand-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            >
              <LogoFogon className="h-5 w-5" />
            </span>
            {!colapsada && (
              <span className="truncate text-base font-bold tracking-tight whitespace-nowrap text-slate-900">
                {NOMBRE_RESTAURANTE}
              </span>
            )}
          </NavLink>
        </div>

        <Separator />

        {/* Enlaces de Módulos, en dos grupos: Operación y Configuración */}
        <nav aria-label="Módulos del restaurante" className="min-h-0 flex-1 overflow-y-auto p-2">
          {GRUPOS_NAVEGACION.map((grupo) => (
            <GrupoDelMenu
              key={grupo}
              grupo={grupo}
              elementos={elementos.filter((item) => item.grupo === grupo)}
              colapsada={colapsada}
              alSeleccionarEnlace={alSeleccionarEnlace}
            />
          ))}
        </nav>
      </div>

      {/* Usuario de la sesión */}
      <div className="shrink-0 p-2">
        {usuario !== null && (
          <>
            <Separator className="mb-2" />
            <div
              className="flex items-center gap-2.5 rounded-md px-2 py-1.5"
              title={colapsada ? nombreVisible(usuario) : undefined}
            >
              <span
                aria-hidden="true"
                className="bg-brand-subtle text-primary-strong flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
              >
                {inicialesDe(usuario)}
              </span>
              {!colapsada && (
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {nombreVisible(usuario)}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {rolActivo === null
                      ? usuario.roles.map((rol) => NOMBRE_DEL_ROL[rol]).join(' · ')
                      : NOMBRE_DEL_ROL[rolActivo]}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
