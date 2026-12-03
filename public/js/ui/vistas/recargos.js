import { money } from '../../core/divisas.js';
import { inicioRecargo, vigente } from '../../core/saldos.js';
import { fdate } from '../../utils/fechas.js';
import { r2 } from '../../utils/formato.js';
import { icono } from '../base/dom.js';

export function vistaRecargos(l, viejo) {
  if (!l.recargos.length) return '';
  let acumulado = r2(l.total - l.monto);
  const tarjetas = l.recargos.map((r) => {
    acumulado = r2(acumulado + r.monto);
    const activo = vigente(r);
    return '<article class="tarjeta recargo"><div class="tarjeta-cab"><span class="chip ' + (activo ? 'bad' : 'warn') + '">' + (activo ? 'Vigente' : 'Programado') + '</span>' +
      (viejo ? '' : '<button class="del" title="Quitar recargo" data-clic="quitarRecargo:' + r.id + '">' + icono('cerrar') + '</button>') + '</div>' +
      '<div class="monto">+ ' + money(r.monto) + '</div><div class="mut">' + r.pct + '% de ' + money(l.monto) + '</div>' +
      '<dl class="datos"><dt>Desde</dt><dd>' + fdate(inicioRecargo(r)) + '</dd><dt>Registro</dt><dd>' + fdate(r.fecha) +
      '</dd><dt>Interés total</dt><dd>' + money(acumulado) + '</dd></dl></article>';
  });
  return '<h2>Recargos (' + l.recargos.length + ')</h2><div class="recargos">' + tarjetas.join('') + '</div>';
}
