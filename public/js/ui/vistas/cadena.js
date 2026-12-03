import { cadena } from '../../core/cadena.js';
import { money } from '../../core/divisas.js';
import { fdate } from '../../utils/fechas.js';
import { icono } from '../base/dom.js';

export function vistaCadena(l, admin) {
  const etapas = cadena(l);
  if (etapas.length < 2) return '';
  const paso = (e, i) => {
    const actual = e.id === l.id;
    const accion = admin && !actual ? ' role="button" tabindex="0" data-clic="seleccionar:' + e.id + '" data-enter="seleccionar:' + e.id + '"' : '';
    return '<div class="paso' + (actual ? ' actual' : '') + '"' + accion + '><span class="paso-n">' + (i === 0 ? 'Original' : 'Mora ' + i) + '</span><b>' + money(e.total) + '</b><span class="mut">' + fdate(e.inicio) + '</span></div>';
  };
  return '<div class="cadena" role="group" aria-label="Cadena de préstamos">' + etapas.map(paso).join('<span class="enlace-cadena">' + icono('expandir') + '</span>') + '</div>';
}
