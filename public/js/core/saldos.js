import { hoy } from '../utils/fechas.js';
import { r2 } from '../utils/formato.js';

export const cerrado = (l) => l.estado === 'refinanciado' || l.estado === 'encadenado';

export const abonoPrevio = (l) => l.abonoPrevio || 0;

export const deuda = (l) => r2(l.total - abonoPrevio(l));

export const totalCuotas = (l) => (l.modo === 'unico' ? 1 : l.cuotas);

export function montoCuota(l, i) {
  const n = totalCuotas(l);
  const base = r2(deuda(l) / n);
  return i === n - 1 ? r2(deuda(l) - base * (n - 1)) : base;
}

export const inicioRecargo = (r) => r.desde || r.fecha;

export const vigente = (r) => inicioRecargo(r) <= hoy();

export const sumaRecargos = (l) => r2((l.recargos || []).filter(vigente).reduce((a, r) => a + r.monto, 0));

export const pagado = (l) => r2(l.pagos.reduce((a, p) => a + p.monto, 0));

export const saldo = (l) => (cerrado(l) ? 0 : r2(l.total + sumaRecargos(l) - abonoPrevio(l) - pagado(l)));

export const abonado = (l) => r2(pagado(l) + abonoPrevio(l));

export const esActivo = (l) => !cerrado(l) && saldo(l) > 0;

export function recargoPendiente(l) {
  const cubierto = Math.min(sumaRecargos(l), Math.max(0, pagado(l) - deuda(l)));
  return r2(sumaRecargos(l) - cubierto);
}
