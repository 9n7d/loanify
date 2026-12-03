import { CONFIG_KEY } from '../config/constantes.js';
import { LISTA_MONEDAS, MONEDA_DEFECTO } from '../config/monedas.js';
import { MODOS, TEMAS, TEMA_PERSONALIZADO } from '../config/temas.js';
import { estado } from '../core/estado.js';
import { esHex } from '../utils/color.js';

export function cargarConfig() {
  try { Object.assign(estado.config, JSON.parse(localStorage.getItem(CONFIG_KEY)) || {}); } catch (e) {}
  if (!esHex(estado.config.color)) estado.config.color = '';
  if (!TEMAS.some((t) => t.id === estado.config.tema) && !(estado.config.tema === TEMA_PERSONALIZADO && estado.config.color)) estado.config.tema = 'violeta';
  if (!MODOS.some((m) => m[0] === estado.config.modo)) estado.config.modo = 'auto';
  if (!LISTA_MONEDAS.some((m) => m.id === estado.config.moneda)) estado.config.moneda = MONEDA_DEFECTO;
}

export function guardarConfig() {
  try { localStorage.setItem(CONFIG_KEY, JSON.stringify(estado.config)); } catch (e) {}
}
