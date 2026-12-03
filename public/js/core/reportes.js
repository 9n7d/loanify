import { etiquetaPlan } from '../config/modalidades.js';
import { fcorta, fdate, hoy } from '../utils/fechas.js';
import { r2 } from '../utils/formato.js';
import { pagosCadena } from './cadena.js';
import { calendario, describirCobertura, distribuirPagos, limite } from './calendario.js';
import { money } from './divisas.js';
import { abonoPrevio, cerrado, montoCuota, pagado, saldo, sumaRecargos, totalCuotas } from './saldos.js';

export function resumenFinanciero(l) {
  return {
    total: l.total,
    recargos: sumaRecargos(l),
    pagado: r2(pagado(l) + abonoPrevio(l)),
    cuotasPagadas: calendario(l).filter((c) => c.falta === 0).length,
    cuotasTotales: totalCuotas(l),
    saldo: saldo(l)
  };
}

export function textoComprobante(l) {
  const cal = cerrado(l) ? [] : calendario(l);
  const abierta = cal.find((c) => c.falta > 0);
  const { cubre } = distribuirPagos(l);
  const todos = pagosCadena(l);
  const lineas = [
    'COMPROBANTE DE ESTADO DE CUENTA',
    'Emitido: ' + fdate(hoy()),
    '',
    'Deudor: ' + l.nombre,
    'Préstamo: ' + money(l.monto) + ' + ' + l.interes + '% = ' + money(r2(l.total - (l.moraTotal || 0)))
  ];
  if (l.moraTotal) lineas.push('Mora: + ' + money(l.moraTotal) + ' (total ' + money(l.total) + ')');
  if (abonoPrevio(l)) lineas.push('Abonos previos conservados: ' + money(abonoPrevio(l)));
  lineas.push(
    l.modo === 'unico'
      ? 'Plan: ' + etiquetaPlan(l.modo, l.cuotas) + ' de ' + money(montoCuota(l, 0)) + ', vence ' + fdate(limite(l))
      : 'Plan: ' + etiquetaPlan(l.modo, l.cuotas) + ' cuotas de ' + money(montoCuota(l, 0)) + ', desde ' + fdate(l.inicio),
    'Recargos por mora: ' + money(sumaRecargos(l)),
    'Pagado: ' + money(pagado(l) + abonoPrevio(l)),
    'Saldo pendiente: ' + money(saldo(l)),
    l.modo === 'unico'
      ? 'Pago único: ' + (cal.length && cal[0].falta === 0 ? 'completado' : 'pendiente')
      : 'Cuotas completas: ' + cal.filter((c) => c.falta === 0).length + ' de ' + l.cuotas
  );
  if (l.estado === 'refinanciado') lineas.push('Estado: refinanciado');
  else if (l.estado === 'encadenado') lineas.push('Estado: encadenado con mora');
  else if (abierta) lineas.push('Próximo cobro: ' + fdate(abierta.due) + ' · ' + money(abierta.falta));
  lineas.push('', 'PAGOS (' + todos.length + ')');
  todos.forEach((p) => lineas.push(fcorta(p.fecha) + '  ' + money(p.monto) + '  ' + (p.previo ? 'etapa anterior' : describirCobertura(cubre[p.id] || [])) + (p.nota ? ' · ' + p.nota : '')));
  if (!todos.length) lineas.push('Sin pagos registrados.');
  return lineas.join('\n');
}
