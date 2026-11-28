import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { HORARIO_ATENCION, NOMBRE_RESTAURANTE } from '../../marca';

import { ALTO_FLYER, ANCHO_FLYER, crearFlyerQr, INDICACION_FLYER, TITULO_FLYER } from './qrPng';

const URL_PUBLICA = 'https://resto.test/carta';

function contextoFalso() {
  const degradado = { addColorStop: vi.fn() };
  return {
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    roundRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    createLinearGradient: vi.fn(() => degradado),
  };
}

let contexto: ReturnType<typeof contextoFalso>;
let lienzos: HTMLCanvasElement[];

beforeEach(() => {
  contexto = contextoFalso();
  lienzos = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    lienzos.push(this);
    return contexto as unknown as CanvasRenderingContext2D;
  } as unknown as HTMLCanvasElement['getContext']);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((alTerminar) =>
    alTerminar(new Blob(['png'], { type: 'image/png' })),
  );
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function svg(): SVGSVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', 'svg');
}

const textos = () => contexto.fillText.mock.calls.map(([valor]) => valor as string);

it('arma un PNG vertical de 1080 × 1350 con el nombre, el título, la indicación, el link y el horario', async () => {
  const png = await crearFlyerQr(svg(), URL_PUBLICA);

  expect(png?.type).toBe('image/png');
  expect([lienzos[0]?.width, lienzos[0]?.height]).toEqual([ANCHO_FLYER, ALTO_FLYER]);
  expect(textos()).toEqual([
    NOMBRE_RESTAURANTE,
    TITULO_FLYER,
    INDICACION_FLYER,
    URL_PUBLICA,
    HORARIO_ATENCION,
  ]);
  expect(textos()).toContain('Fogón del Valle');
  expect(textos()).toContain('¡Mirá nuestra carta!');
  expect(textos()).toContain('Horario: lunes a sábado de 10:00 a 01:00');
});

it('dibuja el QR grande sobre el panel blanco, sin suavizar los módulos', async () => {
  await crearFlyerQr(svg(), URL_PUBLICA);

  expect(contexto.roundRect).toHaveBeenCalledTimes(1);
  const [, , , ancho, alto] = contexto.drawImage.mock.calls[0] as number[];
  expect(ancho).toBe(alto);
  expect(ancho).toBeGreaterThanOrEqual(500);
});

it('sin contexto 2D devuelve null', async () => {
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);

  expect(await crearFlyerQr(svg(), URL_PUBLICA)).toBeNull();
});
