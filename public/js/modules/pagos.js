import { describirCobertura, distribuirPagos } from '../core/calendario.js';
import { money } from '../core/divisas.js';
import { esAdmin, estado } from '../core/estado.js';
import { find } from '../core/prestamos.js';
import { saldo } from '../core/saldos.js';
import { guardar } from '../servicios/sincronizacion.js';
import { $, aviso } from '../ui/base/dom.js';
import { cerrarModal } from '../ui/componentes/modal.js';
import { render } from '../ui/layout/render.js';
import { fdate } from '../utils/fechas.js';
import { r2 } from '../utils/formato.js';

export function guardarPago(l, fecha, monto, nota, cuota) {
  if (!fecha) return aviso('Elige la fecha.');
  if (!(monto > 0)) return aviso('Escribe un monto mayor que 0.');
  if (monto > saldo(l)) return aviso('El abono (' + money(monto) + ') supera el saldo pendiente (' + money(saldo(l)) + ').');
  const pago = { id: Date.now(), fecha, monto: r2(monto), nota };
  if (cuota) pago.cuota = cuota;
  l.pagos.push(pago);
  l.pagos.sort((a, b) => (a.fecha === b.fecha ? a.id - b.id : a.fecha < b.fecha ? -1 : 1));
  guardar();
  cerrarModal();
  render();
  aviso('Pago de ' + money(pago.monto) + ' registrado el ' + fdate(fecha) + ' · ' + describirCobertura(distribuirPagos(l).cubre[pago.id]));
}

export function registrarPagoCuota(id, n) {
  if (!esAdmin()) return;
  guardarPago(find(id), $('qFecha').value, parseFloat($('qMonto').value), $('qNota').value.trim(), n);
}

export function borrarPago(pid) {
  if (!esAdmin()) return;
  const l = find(estado.selId);
  if (!confirm('¿Eliminar este pago?')) return;
  l.pagos = l.pagos.filter((p) => p.id !== pid);
  guardar();
  render();
}
