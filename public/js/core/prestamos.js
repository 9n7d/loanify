import { formatoNombre, r2 } from '../utils/formato.js';
import { MODOS } from '../config/modalidades.js';
import { estado } from './estado.js';

export const find = (id) => estado.loans.find((l) => l.id === id);

export function generarCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let codigo;
  do {
    codigo = Array.from({ length: 6 }, () => letras[crypto.getRandomValues(new Uint32Array(1))[0] % letras.length]).join('');
  } while (estado.loans.some((l) => l.codigo === codigo));
  return codigo;
}

export function armarPrestamo(datos, monto, interes, plan) {
  return Object.assign({
    id: Date.now(), monto, interes, total: r2(monto * (1 + interes / 100)),
    pagos: [], recargos: [], codigo: generarCodigo()
  }, datos, plan);
}

export function normalizarPrestamo(p) {
  const valido = p && typeof p.nombre === 'string' && p.id && p.total > 0 && p.cuotas >= 1 && p.inicio &&
    MODOS.includes(p.modo) && Array.isArray(p.pagos);
  if (!valido) return null;
  const excluidos = Array.isArray(p.excluidos) ? [...new Set(p.excluidos.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))] : [];
  return Object.assign({}, p, {
    cuotas: p.modo === 'unico' ? 1 : p.cuotas,
    nombre: formatoNombre(p.nombre),
    codigo: p.codigo ? String(p.codigo).toUpperCase() : generarCodigo(),
    recargos: Array.isArray(p.recargos) ? p.recargos : [],
    excluidos: excluidos.length >= 7 ? [] : excluidos
  });
}
