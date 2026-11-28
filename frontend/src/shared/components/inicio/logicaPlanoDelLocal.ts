// Plano generado del local (S4-06), apaisado. `Mesa` no guarda posición ni el local tiene
// geometría, así que el croquis sale de reglas fijas: el salón al centro, con la entrada en el
// medio de la pared de arriba, la barra y la cocina; los demás sectores apilados en una columna a
// cada lado, repartidos para que el plano quede lo más bajo posible. Todo en px del plano.
import { formaDeMesa } from './logicaMapaDelLocal';
import type {
  Abertura,
  Ambiente,
  Bloque,
  FormaMesa,
  GrillaDeMesas,
  MesaDelMapa,
  PlanoGenerado,
  PosicionEnPlano,
  Punto,
  Puerta,
  Rect,
  SectorConTipo,
  SectorDelMapa,
  Segmento,
  TramosDePared,
} from './types';

export const ANCHO_POR_DEFECTO = 640;
const ANCHO_ANGOSTO = 480;
const MARGEN = 8;
/** Lugar arriba del plano para el cartel «Entrada». */
const MARGEN_ARRIBA = 22;
const RELLENO = 8;
const ALTO_FILA = 100;
const ALTO_ETIQUETA = 18;
const HUECO_ENTRE_MESAS = 8;
const ANCHO_MINIMO_SECTOR = 104;
const EXTERIOR = /terraza|patio|jard[ií]n|vereda|exterior|deck/i;

/** Ancho de cada forma con sus sillas (ver `MesaDelMapa`). */
const ANCHO_CON_SILLAS: Record<FormaMesa, number> = {
  redonda: 86,
  cuadrada: 96,
  rectangular: 136,
  larga: 168,
};

const ABAJO: Punto = { x: 0, y: 1 };
const ARRIBA: Punto = { x: 0, y: -1 };
const DERECHA: Punto = { x: 1, y: 0 };
const IZQUIERDA: Punto = { x: -1, y: 0 };
const SIN_TRAMOS: TramosDePared = { paredes: [], puertas: [], ventanas: [] };

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, Math.round(valor)));
}

export function escalaDelPlano(ancho: number, compacto: boolean): number {
  const angosto = ancho < ANCHO_ANGOSTO;
  if (compacto) return angosto ? 0.6 : 0.72;
  return angosto ? 0.75 : 0.95;
}

/**
 * Salón = el sector interior con más mesas; terraza = el primero con nombre de exterior (o el
 * primero que queda); el resto son salas. Orden: salón, salas, terraza.
 */
export function asignarTipos(sectores: SectorDelMapa[]): SectorConTipo[] {
  const porNombre = [...sectores].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (porNombre.length === 0) return [];
  const interiores = porNombre.filter((s) => !EXTERIOR.test(s.nombre));
  const candidatos = interiores.length > 0 ? interiores : porNombre;
  const salon = candidatos.reduce((mayor, s) => (s.mesas.length > mayor.mesas.length ? s : mayor));
  const resto = porNombre.filter((s) => s !== salon);
  const terraza = resto.find((s) => EXTERIOR.test(s.nombre)) ?? resto[0];
  return [
    { ...salon, tipo: 'salon' },
    ...resto.filter((s) => s !== terraza).map((s) => ({ ...s, tipo: 'sala' as const })),
    ...(terraza === undefined ? [] : [{ ...terraza, tipo: 'terraza' as const }]),
  ];
}

/** Ancho de una celda de la grilla: la mesa más ancha del sector con sus sillas y un hueco. */
function anchoDeCelda(mesas: MesaDelMapa[], escala: number): number {
  const anchos = mesas.map((m) => ANCHO_CON_SILLAS[formaDeMesa(m.capacidad).forma]);
  return (Math.max(ANCHO_CON_SILLAS.redonda, ...anchos) + HUECO_ENTRE_MESAS) * escala;
}

function columnasQueEntran(mesas: MesaDelMapa[], ancho: number, escala: number): number {
  const caben = Math.floor(ancho / anchoDeCelda(mesas, escala));
  return Math.max(1, Math.min(mesas.length, caben));
}

/**
 * Grilla por número con tantas columnas como entren en el ancho. Cada mesa queda en el centro de
 * su celda; con `altoDisponible`, el bloque se centra en vertical. Posiciones relativas al área.
 */
export function distribuirEnArea(
  mesas: MesaDelMapa[],
  ancho: number,
  escala: number,
  altoDisponible = 0,
): GrillaDeMesas {
  const ordenadas = [...mesas].sort((a, b) => a.numero - b.numero);
  const columnas = columnasQueEntran(ordenadas, ancho, escala);
  const filas = Math.ceil(ordenadas.length / columnas);
  const fila = ALTO_FILA * escala;
  const arriba = Math.max(0, (altoDisponible - filas * fila) / 2);
  const posiciones = ordenadas.map((mesa, indice) => ({
    mesa,
    x: (((indice % columnas) + 0.5) * ancho) / columnas,
    y: arriba + (Math.floor(indice / columnas) + 0.5) * fila,
  }));
  return { columnas, filas, alto: filas * fila, posiciones };
}

/** Hoja perpendicular a la pared, hacia `adentro`, y arco de giro hasta el otro lado del vano. */
export function dibujarPuerta(hueco: Segmento, adentro: Punto): Puerta {
  const { desde: bisagra, hasta: otro } = hueco;
  const radio = Math.hypot(otro.x - bisagra.x, otro.y - bisagra.y);
  const extremo = { x: bisagra.x + adentro.x * radio, y: bisagra.y + adentro.y * radio };
  const giro =
    (extremo.x - bisagra.x) * (otro.y - bisagra.y) - (extremo.y - bisagra.y) * (otro.x - bisagra.x);
  return {
    hoja: { desde: bisagra, hasta: extremo },
    arco: `M ${extremo.x} ${extremo.y} A ${radio} ${radio} 0 0 ${giro > 0 ? 1 : 0} ${otro.x} ${otro.y}`,
  };
}

/** Corta una pared recta en tramos, dejando huecos para puertas, ventanas y pasos. */
export function partirPared(pared: Segmento, aberturas: Abertura[], adentro: Punto): TramosDePared {
  const largo = Math.hypot(pared.hasta.x - pared.desde.x, pared.hasta.y - pared.desde.y);
  const en = (distancia: number): Punto => ({
    x: pared.desde.x + ((pared.hasta.x - pared.desde.x) * distancia) / largo,
    y: pared.desde.y + ((pared.hasta.y - pared.desde.y) * distancia) / largo,
  });
  const tramos: TramosDePared = { paredes: [], puertas: [], ventanas: [] };
  let inicio = 0;
  for (const abertura of [...aberturas].sort((a, b) => a.centro - b.centro)) {
    const desde = abertura.centro - abertura.ancho / 2;
    const hueco = { desde: en(desde), hasta: en(desde + abertura.ancho) };
    if (desde > inicio) tramos.paredes.push({ desde: en(inicio), hasta: hueco.desde });
    if (abertura.tipo === 'ventana') tramos.ventanas.push(hueco);
    if (abertura.tipo === 'puerta') tramos.puertas.push(dibujarPuerta(hueco, adentro));
    inicio = desde + abertura.ancho;
  }
  if (inicio < largo) tramos.paredes.push({ desde: en(inicio), hasta: pared.hasta });
  return tramos;
}

function juntar(...grupos: TramosDePared[]): TramosDePared {
  return {
    paredes: grupos.flatMap((g) => g.paredes),
    puertas: grupos.flatMap((g) => g.puertas),
    ventanas: grupos.flatMap((g) => g.ventanas),
  };
}

function pared(desde: Punto, hasta: Punto, adentro: Punto, aberturas: Abertura[] = []) {
  return partirPared({ desde, hasta }, aberturas, adentro);
}

/** Ventana centrada, proporcional al `largo` de la pared y de hasta `maximo` px. */
function ventanaCentrada(largo: number, maximo: number): Abertura[] {
  const ancho = Math.min(maximo, largo * 0.35);
  return ancho < 16 ? [] : [{ centro: largo / 2, ancho, tipo: 'ventana' }];
}

function anchoDePuerta(escala: number): number {
  return Math.round(26 * escala + 10);
}

function rectangulo({ x, y, ancho, alto }: Rect): string {
  return `M ${x} ${y} H ${x + ancho} V ${y + alto} H ${x} Z`;
}

function desplazar(posiciones: PosicionEnPlano[], area: Punto): PosicionEnPlano[] {
  return posiciones.map((p) => ({ ...p, x: area.x + p.x, y: area.y + p.y }));
}

// --- Reparto de los sectores en tres columnas ------------------------------------------------

type Lado = 'izquierda' | 'derecha';

interface Reparto {
  izquierda: SectorConTipo[];
  derecha: SectorConTipo[];
}

/** De más a menos mesas, cada sector va a la columna con menos mesas; los empates, a la izquierda. */
export function repartirSectores(sectores: SectorConTipo[]): Reparto {
  const reparto: Reparto = { izquierda: [], derecha: [] };
  const mesas = { izquierda: 0, derecha: 0 };
  const porTamano = [...sectores].sort((a, b) => b.mesas.length - a.mesas.length);
  for (const sector of porTamano) {
    const lado: Lado = mesas.izquierda <= mesas.derecha ? 'izquierda' : 'derecha';
    reparto[lado].push(sector);
    mesas[lado] += sector.mesas.length;
  }
  const orden = (s: SectorConTipo) => sectores.indexOf(s);
  reparto.izquierda.sort((a, b) => orden(a) - orden(b));
  reparto.derecha.sort((a, b) => orden(a) - orden(b));
  return reparto;
}

function bandaDelSalon(escala: number): number {
  return Math.round(26 * escala + 14);
}

function cabecera(sector: SectorConTipo, escala: number): number {
  return (sector.tipo === 'salon' ? bandaDelSalon(escala) : 0) + ALTO_ETIQUETA + 4;
}

function altoNatural(sector: SectorConTipo, ancho: number, escala: number): number {
  const columnas = columnasQueEntran(sector.mesas, ancho - 2 * RELLENO, escala);
  const filas = Math.ceil(sector.mesas.length / columnas);
  return cabecera(sector, escala) + filas * ALTO_FILA * escala + RELLENO;
}

function altoDeColumna(sectores: SectorConTipo[], ancho: number, escala: number): number {
  return sectores.reduce((total, s) => total + altoNatural(s, ancho, escala), 0);
}

/** Anchos posibles de una columna: de 1 a 3 celdas de su sector más ancho. */
function anchosPosibles(sectores: SectorConTipo[], escala: number): number[] {
  if (sectores.length === 0) return [0];
  const celda = Math.max(...sectores.map((s) => anchoDeCelda(s.mesas, escala)));
  return [1, 2, 3].map((k) => Math.max(ANCHO_MINIMO_SECTOR, Math.ceil(k * celda + 2 * RELLENO)));
}

interface Columnas {
  izquierda: number;
  centro: number;
  derecha: number;
  alto: number;
}

function evaluar(salon: SectorConTipo, reparto: Reparto, anchos: Columnas, escala: number) {
  return Math.max(
    altoNatural(salon, anchos.centro, escala),
    altoDeColumna(reparto.izquierda, anchos.izquierda, escala),
    altoDeColumna(reparto.derecha, anchos.derecha, escala),
  );
}

/**
 * Prueba los anchos posibles de las columnas laterales y se queda con el plano más bajo (a igual
 * alto, el de salón más ancho). Si nada entra en `total`, usa los mínimos y el plano se ensancha.
 */
export function elegirColumnas(
  salon: SectorConTipo,
  reparto: Reparto,
  total: number,
  escala: number,
): Columnas {
  const minimoCentro = Math.max(
    ANCHO_MINIMO_SECTOR,
    Math.ceil(anchoDeCelda(salon.mesas, escala) * 2 + 2 * RELLENO),
  );
  let mejor: Columnas | null = null;
  for (const izquierda of anchosPosibles(reparto.izquierda, escala)) {
    for (const derecha of anchosPosibles(reparto.derecha, escala)) {
      const centro = total - izquierda - derecha;
      if (centro < minimoCentro) continue;
      const opcion = { izquierda, centro, derecha, alto: 0 };
      opcion.alto = evaluar(salon, reparto, opcion, escala);
      if (mejor === null || opcion.alto < mejor.alto) mejor = opcion;
    }
  }
  if (mejor !== null) return mejor;
  const [izquierda = 0] = anchosPosibles(reparto.izquierda, escala);
  const [derecha = 0] = anchosPosibles(reparto.derecha, escala);
  const opcion = { izquierda, centro: minimoCentro, derecha, alto: 0 };
  return { ...opcion, alto: evaluar(salon, reparto, opcion, escala) };
}

// --- Ambientes ---------------------------------------------------------------------------------

/** Qué bordes del ambiente dan afuera del local (el resto se comparte con otro ambiente). */
interface Bordes {
  arriba: boolean;
  abajo: boolean;
  izquierda: boolean;
  derecha: boolean;
}

interface Caja extends Rect {
  bordes: Bordes;
  escala: number;
}

function grillaDelAmbiente(sector: SectorConTipo, caja: Caja, cabeza: number) {
  const area = {
    x: caja.x + RELLENO,
    y: caja.y + cabeza,
    ancho: caja.ancho - 2 * RELLENO,
    alto: caja.alto - cabeza - RELLENO,
  };
  const grilla = distribuirEnArea(sector.mesas, area.ancho, caja.escala, area.alto);
  return { area, mesas: desplazar(grilla.posiciones, area) };
}

/** Cocina rayada en la esquina de arriba a la derecha; barra del lado con más lugar de la entrada. */
function bloquesDelSalon(caja: Caja, puerta: { desde: number; hasta: number }): Bloque[] {
  const { x, y, ancho, escala } = caja;
  const banda = bandaDelSalon(escala);
  const anchoCocina = limitar(ancho * 0.22, 56, 130);
  const cocina: Bloque = {
    tipo: 'cocina',
    nombre: 'Cocina',
    x: x + ancho - anchoCocina,
    y,
    ancho: anchoCocina,
    alto: banda - 2,
  };
  const izquierda = { desde: x + 10, hasta: puerta.desde - 10 };
  const derecha = { desde: puerta.hasta + 10, hasta: cocina.x - 10 };
  const lado =
    izquierda.hasta - izquierda.desde >= derecha.hasta - derecha.desde ? izquierda : derecha;
  const anchoBarra = Math.min(lado.hasta - lado.desde, 180);
  if (anchoBarra < 30) return [cocina];
  const alto = Math.round(8 * escala + 5);
  const barra: Bloque = {
    tipo: 'barra',
    nombre: 'Barra',
    x: lado.desde,
    y: y + 8,
    ancho: anchoBarra,
    alto,
  };
  return [cocina, barra];
}

function paredesDeLaCocina(cocina: Rect): TramosDePared {
  const abajo = cocina.y + cocina.alto;
  const paso: Abertura = {
    centro: cocina.ancho * 0.3,
    ancho: Math.min(28, cocina.ancho * 0.3),
    tipo: 'paso',
  };
  return juntar(
    pared({ x: cocina.x, y: cocina.y }, { x: cocina.x, y: abajo }, IZQUIERDA),
    pared({ x: cocina.x, y: abajo }, { x: cocina.x + cocina.ancho, y: abajo }, ARRIBA, [paso]),
  );
}

/** Paredes exteriores de un ambiente cerrado: solo los bordes que dan afuera, con ventanas. */
function paredesExteriores(caja: Caja, arriba: Abertura[]): TramosDePared {
  const { x, y, ancho, alto, bordes } = caja;
  const d = x + ancho;
  const b = y + alto;
  return juntar(
    bordes.arriba ? pared({ x, y }, { x: d, y }, ABAJO, arriba) : SIN_TRAMOS,
    bordes.derecha
      ? pared({ x: d, y }, { x: d, y: b }, IZQUIERDA, ventanaCentrada(alto, 40))
      : SIN_TRAMOS,
    bordes.abajo
      ? pared({ x: d, y: b }, { x, y: b }, ARRIBA, ventanaCentrada(ancho, 56))
      : SIN_TRAMOS,
    bordes.izquierda
      ? pared({ x, y: b }, { x, y }, DERECHA, ventanaCentrada(alto, 40))
      : SIN_TRAMOS,
  );
}

/** Salón: entrada con puerta en el medio de la pared de arriba, barra y cocina en la banda. */
function generarSalon(sector: SectorConTipo, caja: Caja): Ambiente {
  const { x, y, ancho, alto, escala } = caja;
  const puerta = anchoDePuerta(escala);
  const centro = x + ancho / 2;
  const entrada: Abertura = { centro: ancho / 2, ancho: puerta, tipo: 'puerta' };
  const bloques = bloquesDelSalon(caja, { desde: centro - puerta / 2, hasta: centro + puerta / 2 });
  const banda = bandaDelSalon(escala);
  const limites = { x, y, ancho, alto };
  return {
    sector,
    tipo: 'salon',
    ...paredesExteriores(caja, caja.bordes.arriba ? [entrada] : []),
    paredesInteriores: paredesDeLaCocina(bloques[0] as Bloque).paredes,
    baranda: null,
    bloques,
    entrada: caja.bordes.arriba ? { x: centro, y: y - MARGEN_ARRIBA / 2 } : null,
    etiqueta: { x: x + 10, y: y + banda + 2 },
    piso: rectangulo(limites),
    limites,
    ...grillaDelAmbiente(sector, caja, cabecera(sector, escala)),
  };
}

/**
 * Pared compartida con el salón (al costado) y con el ambiente de arriba de la misma columna; la
 * dibuja este ambiente para no duplicarla. Una sala tiene puerta; la terraza, un paso.
 */
function paredesCompartidas(caja: Caja, lado: Lado | null, abertura: Abertura['tipo']) {
  const { x, y, ancho, alto, bordes, escala } = caja;
  const vano = {
    ancho: abertura === 'paso' ? Math.min(64, alto * 0.4) : anchoDePuerta(escala),
    tipo: abertura,
  };
  const costado =
    lado === 'izquierda'
      ? pared({ x: x + ancho, y }, { x: x + ancho, y: y + alto }, IZQUIERDA, [
          { ...vano, centro: alto / 2 },
        ])
      : lado === 'derecha'
        ? pared({ x, y }, { x, y: y + alto }, DERECHA, [{ ...vano, centro: alto / 2 }])
        : SIN_TRAMOS;
  const arriba = bordes.arriba ? SIN_TRAMOS : pared({ x, y }, { x: x + ancho, y }, ABAJO);
  return juntar(costado, arriba);
}

function generarSala(sector: SectorConTipo, caja: Caja, lado: Lado | null): Ambiente {
  const compartidas = paredesCompartidas(caja, lado, 'puerta');
  const limites = { x: caja.x, y: caja.y, ancho: caja.ancho, alto: caja.alto };
  return {
    sector,
    tipo: 'sala',
    ...juntar(paredesExteriores(caja, []), { ...compartidas, paredes: [] }),
    paredesInteriores: compartidas.paredes,
    baranda: null,
    bloques: [],
    entrada: null,
    etiqueta: { x: caja.x + 8, y: caja.y + 6 },
    piso: rectangulo(limites),
    limites,
    ...grillaDelAmbiente(sector, caja, cabecera(sector, caja.escala)),
  };
}

/** Baranda punteada en los bordes que dan afuera; si da abajo, ese borde es curvo. */
function barandaDeTerraza({ x, y, ancho, alto, bordes }: Caja, curva: number): string {
  const d = x + ancho;
  const b = y + alto;
  const partes = [
    bordes.arriba ? `M ${x} ${y} H ${d}` : '',
    bordes.derecha ? `M ${d} ${y} V ${b}` : '',
    bordes.abajo ? `M ${d} ${b} A ${ancho / 2} ${curva} 0 0 1 ${x} ${b}` : '',
    bordes.izquierda ? `M ${x} ${b} V ${y}` : '',
  ];
  return partes.filter(Boolean).join(' ');
}

function generarTerraza(sector: SectorConTipo, caja: Caja, lado: Lado | null): Ambiente {
  const compartidas = paredesCompartidas(caja, lado, 'paso');
  const curva = caja.bordes.abajo ? limitar(caja.ancho * 0.06, 6, 12) : 0;
  const baranda = barandaDeTerraza(caja, curva);
  const limites = { x: caja.x, y: caja.y, ancho: caja.ancho, alto: caja.alto + curva };
  return {
    sector,
    tipo: 'terraza',
    paredes: [],
    puertas: [],
    ventanas: [],
    paredesInteriores: compartidas.paredes,
    baranda: baranda === '' ? null : baranda,
    bloques: [],
    entrada: null,
    etiqueta: { x: caja.x + 8, y: caja.y + 6 },
    piso: rectangulo({ x: caja.x, y: caja.y, ancho: caja.ancho, alto: caja.alto }),
    limites,
    ...grillaDelAmbiente(sector, caja, cabecera(sector, caja.escala)),
  };
}

function generarAmbiente(sector: SectorConTipo, caja: Caja, lado: Lado | null): Ambiente {
  if (sector.tipo === 'salon') return generarSalon(sector, caja);
  if (sector.tipo === 'sala') return generarSala(sector, caja, lado);
  return generarTerraza(sector, caja, lado);
}

/** Apila los sectores de una columna; el último se estira hasta el alto del plano. */
function apilar(sectores: SectorConTipo[], marco: Rect, lado: Lado, escala: number): Ambiente[] {
  let y = marco.y;
  return sectores.map((sector, indice) => {
    const ultimo = indice === sectores.length - 1;
    const alto = ultimo ? marco.y + marco.alto - y : altoNatural(sector, marco.ancho, escala);
    const bordes = {
      arriba: indice === 0,
      abajo: ultimo,
      izquierda: lado === 'izquierda',
      derecha: lado === 'derecha',
    };
    const caja = { x: marco.x, y, ancho: marco.ancho, alto, bordes, escala };
    y += alto;
    return generarAmbiente(sector, caja, lado);
  });
}

/** Ancho que necesita el plano: el disponible o más, si los sectores no entran (scroll horizontal). */
function anchoDelPlano(columnas: Columnas, ancho: number): number {
  return Math.max(ancho, columnas.izquierda + columnas.centro + columnas.derecha + 2 * MARGEN);
}

/**
 * Plano apaisado: el primer sector (el salón, ver `asignarTipos`) al centro y los demás en una
 * columna a cada lado. Con un solo sector, ese ambiente ocupa todo el ancho.
 */
export function generarPlano(
  sectores: SectorConTipo[],
  ancho: number,
  escala: number,
): PlanoGenerado {
  const [principal, ...resto] = sectores;
  if (principal === undefined) return { ancho, alto: 2 * MARGEN, ambientes: [] };
  const reparto = repartirSectores(resto);
  const columnas = elegirColumnas(principal, reparto, ancho - 2 * MARGEN, escala);
  const total = anchoDelPlano(columnas, ancho);
  const centro = total - 2 * MARGEN - columnas.izquierda - columnas.derecha;
  const y = MARGEN_ARRIBA;
  const alto = columnas.alto;
  const xCentro = MARGEN + columnas.izquierda;
  const bordes = {
    arriba: true,
    abajo: true,
    izquierda: columnas.izquierda === 0,
    derecha: columnas.derecha === 0,
  };
  const caja = { x: xCentro, y, ancho: centro, alto, bordes, escala };
  const ambientes = [
    generarAmbiente(principal, caja, null),
    ...apilar(
      reparto.izquierda,
      { x: MARGEN, y, ancho: columnas.izquierda, alto },
      'izquierda',
      escala,
    ),
    ...apilar(
      reparto.derecha,
      { x: xCentro + centro, y, ancho: columnas.derecha, alto },
      'derecha',
      escala,
    ),
  ];
  const fondo = Math.max(...ambientes.map((a) => a.limites.y + a.limites.alto));
  return { ancho: total, alto: Math.ceil(fondo + MARGEN), ambientes };
}
