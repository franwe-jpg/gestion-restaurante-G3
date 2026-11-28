import { HORARIO_ATENCION, NOMBRE_RESTAURANTE } from '../../marca';

/** Flyer vertical para imprimir y poner en las mesas (1080 × 1350, formato 4:5). */
export const ANCHO_FLYER = 1080;
export const ALTO_FLYER = 1350;
export const TITULO_FLYER = '¡Mirá nuestra carta!';
export const INDICACION_FLYER = 'Escaneá el código con tu celular';

const SERIFA = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS = "'DM Sans', system-ui, sans-serif";
const COLORES = {
  crema: '#fdf6e3',
  marronOscuro: '#431407',
  marron: '#7c2d12',
  naranja: '#c2410c',
  ambar: '#f59e0b',
  texto: '#57534e',
  suave: '#78716c',
  blanco: '#ffffff',
};
const ALTO_CABECERA = 300;
const ALTO_PIE = 120;
const LADO_PANEL = 620;
const LADO_QR = 540;
const Y_PANEL = 450;

/** Espera las fuentes de la carta; si el navegador no las ofrece, se dibuja con Georgia. */
async function cargarFuentes(): Promise<void> {
  const fuentes = typeof document === 'undefined' ? undefined : document.fonts;
  if (fuentes === undefined) return;
  try {
    await Promise.all([
      fuentes.load(`700 84px ${SERIFA}`),
      fuentes.load(`italic 700 64px ${SERIFA}`),
      fuentes.load(`500 30px ${SANS}`),
    ]);
    await fuentes.ready;
  } catch {
    // Sin fuentes web, la serifa de respaldo alcanza.
  }
}

async function imagenDelQr(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const xml = new XMLSerializer().serializeToString(svg);
  const imagen = new Image();
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await imagen.decode();
  return imagen;
}

function texto(
  contexto: CanvasRenderingContext2D,
  valor: string,
  y: number,
  estilo: { fuente: string; color: string; anchoMaximo?: number },
) {
  contexto.font = estilo.fuente;
  contexto.fillStyle = estilo.color;
  contexto.textAlign = 'center';
  contexto.textBaseline = 'middle';
  contexto.fillText(valor, ANCHO_FLYER / 2, y, estilo.anchoMaximo ?? ANCHO_FLYER - 120);
}

/** Filete como el de la carta pública: dos líneas, dos puntos y un rombo al centro. */
function ornamento(contexto: CanvasRenderingContext2D, y: number, color: string) {
  const centro = ANCHO_FLYER / 2;
  contexto.strokeStyle = color;
  contexto.fillStyle = color;
  contexto.lineWidth = 2;
  contexto.beginPath();
  contexto.moveTo(centro - 150, y);
  contexto.lineTo(centro - 40, y);
  contexto.moveTo(centro + 40, y);
  contexto.lineTo(centro + 150, y);
  contexto.stroke();
  for (const x of [centro - 26, centro + 26]) {
    contexto.beginPath();
    contexto.arc(x, y, 4, 0, Math.PI * 2);
    contexto.fill();
  }
  contexto.beginPath();
  contexto.moveTo(centro, y - 11);
  contexto.lineTo(centro + 11, y);
  contexto.lineTo(centro, y + 11);
  contexto.lineTo(centro - 11, y);
  contexto.closePath();
  contexto.fill();
}

function fondo(contexto: CanvasRenderingContext2D) {
  contexto.fillStyle = COLORES.crema;
  contexto.fillRect(0, 0, ANCHO_FLYER, ALTO_FLYER);
  const degradado = contexto.createLinearGradient(0, 0, ANCHO_FLYER, ALTO_CABECERA);
  degradado.addColorStop(0, COLORES.marronOscuro);
  degradado.addColorStop(1, '#9a3412');
  contexto.fillStyle = degradado;
  contexto.fillRect(0, 0, ANCHO_FLYER, ALTO_CABECERA);
  contexto.fillStyle = COLORES.marronOscuro;
  contexto.fillRect(0, ALTO_FLYER - ALTO_PIE, ANCHO_FLYER, ALTO_PIE);
  contexto.strokeStyle = COLORES.ambar;
  contexto.lineWidth = 3;
  contexto.strokeRect(28, 28, ANCHO_FLYER - 56, ALTO_FLYER - 56);
}

function rectanguloRedondeado(
  contexto: CanvasRenderingContext2D,
  x: number,
  y: number,
  lado: number,
) {
  contexto.beginPath();
  contexto.roundRect(x, y, lado, lado, 36);
  contexto.fill();
}

/** Panel blanco con sombra suave y el QR adentro: módulos oscuros sobre fondo claro. */
function panelDelQr(contexto: CanvasRenderingContext2D, qr: HTMLImageElement) {
  const x = (ANCHO_FLYER - LADO_PANEL) / 2;
  contexto.save();
  contexto.shadowColor = 'rgba(67, 20, 7, 0.18)';
  contexto.shadowBlur = 40;
  contexto.shadowOffsetY = 12;
  contexto.fillStyle = COLORES.blanco;
  rectanguloRedondeado(contexto, x, Y_PANEL, LADO_PANEL);
  contexto.restore();
  contexto.imageSmoothingEnabled = false;
  const margen = (LADO_PANEL - LADO_QR) / 2;
  contexto.drawImage(qr, x + margen, Y_PANEL + margen, LADO_QR, LADO_QR);
}

function textos(contexto: CanvasRenderingContext2D, url: string) {
  texto(contexto, NOMBRE_RESTAURANTE, 135, { fuente: `700 88px ${SERIFA}`, color: COLORES.crema });
  ornamento(contexto, 215, COLORES.ambar);
  texto(contexto, TITULO_FLYER, 375, {
    fuente: `italic 700 72px ${SERIFA}`,
    color: COLORES.marron,
  });
  const debajo = Y_PANEL + LADO_PANEL;
  texto(contexto, INDICACION_FLYER, debajo + 62, {
    fuente: `500 34px ${SANS}`,
    color: COLORES.texto,
  });
  texto(contexto, url, debajo + 112, { fuente: `400 26px ${SANS}`, color: COLORES.suave });
  texto(contexto, HORARIO_ATENCION, ALTO_FLYER - ALTO_PIE / 2, {
    fuente: `600 36px ${SANS}`,
    color: COLORES.crema,
  });
}

/**
 * Arma el flyer de la carta: nombre del restaurante, «¡Mirá nuestra carta!», el QR grande sobre
 * un panel blanco, la indicación, el link y el horario. Devuelve un PNG o `null` sin canvas.
 */
export async function crearFlyerQr(svg: SVGSVGElement, url: string): Promise<Blob | null> {
  const [qr] = await Promise.all([imagenDelQr(svg), cargarFuentes()]);
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO_FLYER;
  lienzo.height = ALTO_FLYER;
  const contexto = lienzo.getContext('2d');
  if (contexto === null) return null;
  fondo(contexto);
  panelDelQr(contexto, qr);
  textos(contexto, url);
  return new Promise((resolver) => lienzo.toBlob(resolver, 'image/png'));
}
