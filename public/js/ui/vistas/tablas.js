import { planDe } from '../../config/modalidades.js';
import { fechas } from '../../core/calendario.js';
import { money } from '../../core/divisas.js';
import { montoRecargo } from '../../core/mora.js';
import { resumenFinanciero } from '../../core/reportes.js';
import { abonoPrevio, pagado, saldo } from '../../core/saldos.js';
import { fdate } from '../../utils/fechas.js';
import { r2 } from '../../utils/formato.js';

export function filasTabla(filas) {
  return '<div class="scroll"><table class="resumen">' + filas.map((f) =>
    '<tr' + (f[2] ? ' class="total"' : '') + '><td>' + f[0] + '</td><td>' + f[1] + '</td></tr>').join('') + '</table></div>';
}

export function filasPlan(capital, interes, plan, mora = 0, abono = 0) {
  const total = r2(capital * (1 + interes / 100) + mora);
  const dias = fechas(plan);
  return [
    ['Interés (' + interes + '% de ' + money(capital) + ')', '+ ' + money(r2(capital * interes / 100))],
    ...(mora ? [['Mora', '+ ' + money(mora)]] : []),
    ['Total a pagar', money(total), true],
    ...(abono ? [['Abonos previos', '− ' + money(abono)]] : []),
    ...(plan.modo === 'unico'
      ? [['Pago único', money(r2(total - abono))], ['Fecha de pago', fdate(dias[0])]]
      : [['Plan ' + planDe(plan.modo).plan, plan.cuotas + ' cuotas de ' + money(r2(total - abono) / plan.cuotas)],
        ['Primera – última', fdate(dias[0]) + ' – ' + fdate(dias[dias.length - 1])]])
  ];
}

export function resumenMora(l, pct) {
  const mora = montoRecargo(l, pct);
  return filasTabla([
    ['Mora (' + pct + '% de ' + money(l.monto) + ')', '+ ' + money(mora)],
    ['Total de la nueva tarjeta', money(r2(l.total + mora))],
    ['Abonos conservados', '− ' + money(r2(abonoPrevio(l) + pagado(l)))],
    ['Saldo', money(r2(saldo(l) + mora)), true]
  ]);
}

export function tablaSaldo(l) {
  const r = resumenFinanciero(l);
  return filasTabla([
    ['Total', money(r.total)],
    ['Recargos', money(r.recargos)],
    [l.modo === 'unico' ? 'Pagado' : 'Pagado (' + r.cuotasPagadas + ' de ' + r.cuotasTotales + ' cuotas)', '− ' + money(r.pagado)],
    ['Saldo', money(r.saldo), true]
  ]);
}
