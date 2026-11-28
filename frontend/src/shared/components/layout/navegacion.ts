import type { ComponentType } from 'react';

import type { Permiso } from '../../auth/permisos';

import {
  BookOpen,
  CalendarDays,
  BarChart3,
  ClipboardList,
  CreditCard,
  House,
  UtensilsCrossed,
  Users,
} from 'lucide-react';

/** El menú lateral agrupa el trabajo diario (Operación) y el armado del local (Configuración). */
export type GrupoNavegacion = 'Operación' | 'Configuración';

export const GRUPOS_NAVEGACION: GrupoNavegacion[] = ['Operación', 'Configuración'];

export interface ElementoNavegacion {
  nombre: string;
  ruta: string;
  icono: ComponentType<{ className?: string }>;
  /** Permiso de VER la pantalla; sin el, la entrada no aparece en el menu. `null`: siempre visible. */
  permiso: Permiso | null;
  grupo: GrupoNavegacion;
}

export const ELEMENTOS_NAVEGACION: ElementoNavegacion[] = [
  { nombre: 'Inicio', ruta: '/', icono: House, permiso: null, grupo: 'Operación' },
  {
    nombre: 'Atención al Público',
    ruta: '/atencion',
    icono: ClipboardList,
    permiso: 'COMANDAS_VER',
    grupo: 'Operación',
  },
  {
    nombre: 'Reservas',
    ruta: '/reservas',
    icono: CalendarDays,
    permiso: 'RESERVAS_VER',
    grupo: 'Operación',
  },
  {
    nombre: 'Pagos',
    ruta: '/pagos',
    icono: CreditCard,
    permiso: 'PAGOS_OPERAR',
    grupo: 'Operación',
  },
  {
    nombre: 'Reportes',
    ruta: '/reportes',
    icono: BarChart3,
    permiso: 'REPORTES_VER',
    grupo: 'Operación',
  },
  {
    nombre: 'Productos y Carta',
    ruta: '/productos',
    icono: UtensilsCrossed,
    permiso: 'CARTA_VER',
    grupo: 'Configuración',
  },
  {
    nombre: 'Menús y Promociones',
    ruta: '/menus',
    icono: BookOpen,
    permiso: 'MENUS_VER',
    grupo: 'Configuración',
  },
  {
    nombre: 'Salón, Mozos y Chefs',
    ruta: '/salon',
    icono: Users,
    permiso: 'SALON_VER',
    grupo: 'Configuración',
  },
];
