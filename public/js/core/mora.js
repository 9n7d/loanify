import { hoy } from '../utils/fechas.js';
import { r2 } from '../utils/formato.js';
import { calendario, limite } from './calendario.js';
import { abonoPrevio, cerrado, pagado, recargoPendiente, saldo } from './saldos.js';

export const montoRecargo = (l, pct) => r2(l.monto * pct / 100);

export function enMora(l) {
  return !cerrado(l) && saldo(l) > 0 && hoy() > limite(l);
}

export function debeAHoy(l) {
  if (cerrado(l) || saldo(l) <= 0) return 0;
  const t = hoy();
  const cuotas = calendario(l).filter((c) => c.due <= t).reduce((a, c) => a + c.falta, 0);
  return r2(cuotas + (enMora(l) ? recargoPendiente(l) : 0));
}

export function crearMora(l, pct, cuotas, desde) {
  const moraMonto = montoRecargo(l, pct);
  return {
    id: Date.now(), nombre: l.nombre, tel: l.tel, dir: l.dir, codigo: l.codigo,
    monto: l.monto, interes: l.interes, total: r2(l.total + moraMonto),
    moraTotal: r2((l.moraTotal || 0) + moraMonto), moraPct: pct, abonoPrevio: r2(abonoPrevio(l) + pagado(l)),
    modo: l.modo, cuotas: l.modo === 'unico' ? 1 : cuotas, inicio: desde, dia: l.dia, excluidos: [...(l.excluidos || [])],
    pagos: [], recargos: (l.recargos || []).map((r) => ({ ...r })), encadenadoDe: l.id
  };
}
