import { LISTA_MONEDAS, MONEDA_DEFECTO } from '../config/monedas.js';
import { r2 } from '../utils/formato.js';
import { estado } from './estado.js';

export const monedaValida = (id) => LISTA_MONEDAS.some((m) => m.id === id);

export const buscarMoneda = (id) => LISTA_MONEDAS.find((m) => m.id === id) || LISTA_MONEDAS.find((m) => m.id === MONEDA_DEFECTO);

export const prefijoMoneda = () => buscarMoneda(estado.config.moneda).prefijo;

export const etiquetaMonto = (texto = 'Monto') => texto + ' (' + prefijoMoneda() + ')';

export const money = (n) => prefijoMoneda() + ' ' + r2(n).toLocaleString('es-BO', { maximumFractionDigits: 2 });
