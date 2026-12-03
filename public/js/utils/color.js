const TONOS = {
  claro: { '--primary': 40, '--on-primary': 100, '--primary-container': 90, '--on-primary-container': 10 },
  oscuro: { '--primary': 80, '--on-primary': 20, '--primary-container': 30, '--on-primary-container': 90 }
};

export const VARIABLES_TEMA = Object.keys(TONOS.claro);

export const esHex = (texto) => typeof texto === 'string' && /^[0-9a-f]{6}$/i.test(texto);

export function normalizarHex(texto) {
  const hex = String(texto).replace(/^#/, '').trim();
  if (/^[0-9a-f]{3}$/i.test(hex)) return hex.replace(/./g, (c) => c + c).toUpperCase();
  return esHex(hex) ? hex.toUpperCase() : null;
}

const lineal = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function hexAOklch(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => lineal(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { croma: Math.hypot(a, bb), matiz: Math.atan2(bb, a) };
}

function oklchALineal(luz, croma, matiz) {
  const a = croma * Math.cos(matiz);
  const b = croma * Math.sin(matiz);
  const l = (luz + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (luz - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (luz - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

function dentroDeGama(luz, croma, matiz) {
  return oklchALineal(luz, croma, matiz).every((v) => v >= 0 && v <= 1);
}

function ajustarCroma(luz, croma, matiz) {
  if (dentroDeGama(luz, croma, matiz)) return croma;
  let bajo = 0;
  let alto = croma;
  for (let i = 0; i < 16; i++) {
    const medio = (bajo + alto) / 2;
    if (dentroDeGama(luz, medio, matiz)) bajo = medio;
    else alto = medio;
  }
  return bajo;
}

const luminancia = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function colorDeTono(tono, croma, matiz) {
  if (tono >= 100) return '#ffffff';
  const objetivo = ((tono + 16) / 116) ** 3;
  let bajo = 0;
  let alto = 1;
  for (let i = 0; i < 24; i++) {
    const medio = (bajo + alto) / 2;
    const rgb = oklchALineal(medio, ajustarCroma(medio, croma, matiz), matiz).map((v) => Math.min(1, Math.max(0, v)));
    if (luminancia(rgb) < objetivo) bajo = medio;
    else alto = medio;
  }
  const luz = (bajo + alto) / 2;
  const rgb = oklchALineal(luz, ajustarCroma(luz, croma, matiz), matiz);
  return '#' + rgb.map((v) => Math.round(Math.min(1, Math.max(0, gamma(v))) * 255).toString(16).padStart(2, '0')).join('');
}

export function paletaDesdeHex(hex, modo) {
  const { croma, matiz } = hexAOklch(hex);
  const base = Math.min(croma, 0.2);
  const tonos = TONOS[modo === 'oscuro' ? 'oscuro' : 'claro'];
  return Object.fromEntries(Object.entries(tonos).map(([variable, tono]) => [variable, colorDeTono(tono, base, matiz)]));
}