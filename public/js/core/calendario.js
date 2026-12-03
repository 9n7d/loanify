import { addDays, addMonths, hoy, iso, parse } from '../utils/fechas.js';
import { r2 } from '../utils/formato.js';
import { montoCuota } from './saldos.js';

function siguienteHabil(d, excluidos) {
  let x = d;
  for (let i = 0; i < 7 && excluidos.includes(x.getDay()); i++) x = addDays(x, 1);
  return x;
}

const GENERADORES = {
  diario(l, inicio, excluidos) {
    const out = [];
    let d = inicio;
    while (out.length < l.cuotas) {
      if (!excluidos.includes(d.getDay())) out.push(iso(d));
      d = addDays(d, 1);
    }
    return out;
  },
  semanal(l, inicio) {
    const desfase = (Number(l.dia) - inicio.getDay() + 7) % 7;
    return Array.from({ length: l.cuotas }, (_, i) => iso(addDays(inicio, desfase + 7 * i)));
  },
  quincenal: (l, inicio, excluidos) => Array.from({ length: l.cuotas }, (_, i) => iso(siguienteHabil(addDays(inicio, 15 * i), excluidos))),
  mensual: (l, inicio, excluidos) => Array.from({ length: l.cuotas }, (_, i) => iso(siguienteHabil(addMonths(inicio, i), excluidos))),
  unico: (l, inicio, excluidos) => [iso(siguienteHabil(inicio, excluidos))]
};

export function fechas(l) {
  const generar = GENERADORES[l.modo] || GENERADORES.diario;
  return generar(l, parse(l.inicio), l.excluidos || []);
}

export function limite(l) {
  const f = fechas(l);
  return f[f.length - 1];
}

export function distribuirPagos(l) {
  const cuotas = fechas(l).map((due, i) => {
    const monto = montoCuota(l, i);
    return { n: i + 1, due, monto, abonado: 0, falta: monto, pagadoEl: null };
  });
  const cubre = {};
  [...l.pagos].sort((a, b) => (a.fecha === b.fecha ? a.id - b.id : a.fecha < b.fecha ? -1 : 1)).forEach((p) => {
    let resto = p.monto;
    const base = cuotas.filter((c) => c.due <= p.fecha).reverse().concat(cuotas.filter((c) => c.due > p.fecha));
    const orden = p.cuota ? base.filter((c) => c.n === p.cuota).concat(base.filter((c) => c.n !== p.cuota)) : base;
    cubre[p.id] = [];
    orden.forEach((c) => {
      const aplicado = r2(Math.min(resto, c.falta));
      if (aplicado <= 0) return;
      c.abonado = r2(c.abonado + aplicado);
      c.falta = r2(c.monto - c.abonado);
      c.pagadoEl = p.fecha;
      resto = r2(resto - aplicado);
      cubre[p.id].push(c.n);
    });
    cubre[p.id].sort((a, b) => a - b);
  });
  return { cuotas, cubre };
}

export function calendario(l) {
  const t = hoy();
  return distribuirPagos(l).cuotas.map((c) => {
    let etiqueta = 'Pendiente';
    if (c.falta === 0) etiqueta = 'Pagada';
    else if (c.due < t) etiqueta = c.abonado > 0 ? 'Vencida (parcial)' : 'Vencida';
    else if (c.abonado > 0) etiqueta = 'Parcial';
    return Object.assign(c, { estado: etiqueta });
  });
}

export function describirCobertura(numeros) {
  if (!numeros.length) return 'aplicado a recargos';
  return (numeros.length > 1 ? 'cuotas ' : 'cuota ') + numeros.map((n) => '#' + n).join(', ');
}

export function claseEstado(etiqueta) {
  if (etiqueta === 'Pagada') return 'ok';
  if (etiqueta === 'Vencida (parcial)') return 'warn vencida';
  if (etiqueta.startsWith('Vencida')) return 'bad';
  if (etiqueta === 'Parcial') return 'warn';
  return 'pend';
}
