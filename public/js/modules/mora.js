import { limite } from '../core/calendario.js';
import { money } from '../core/divisas.js';
import { abrirGrupo, esAdmin, estado } from '../core/estado.js';
import { crearMora, montoRecargo } from '../core/mora.js';
import { find } from '../core/prestamos.js';
import { saldo, vigente } from '../core/saldos.js';
import { guardar } from '../servicios/sincronizacion.js';
import { $, aviso } from '../ui/base/dom.js';
import { render } from '../ui/layout/render.js';
import { resumenMora } from '../ui/vistas/tablas.js';
import { fdate } from '../utils/fechas.js';
import { r2 } from '../utils/formato.js';

export function previewMora() {
  $('mMonto').innerHTML = resumenMora(find(estado.selId), parseFloat($('mPct').value) || 0);
}

export function aplicarMora() {
  if (!esAdmin()) return;
  const l = find(estado.selId);
  const pct = parseFloat($('mPct').value);
  const cuotas = l.modo === 'unico' ? 1 : parseInt($('mCuotas').value);
  const desde = $('mDesde').value;
  if (!(pct > 0)) return aviso('Escribe un porcentaje mayor que 0.');
  if (!(cuotas >= 1)) return aviso('Las cuotas deben ser al menos 1.');
  if (!desde) return aviso(l.modo === 'unico' ? 'Elige la nueva fecha de pago.' : 'Elige la fecha de inicio del nuevo cronograma.');
  if (desde < limite(l)) return aviso('La nueva fecha no puede ser anterior al vencimiento (' + fdate(limite(l)) + ').');
  const nuevo = crearMora(l, pct, cuotas, desde);
  const mensaje = 'Se creará una tarjeta encadenada con mora de ' + pct + '% sobre ' + money(l.monto) + ' (+ ' + money(montoRecargo(l, pct)) + ').\nTotal ' + money(nuevo.total) +
    ' · abonos conservados ' + money(nuevo.abonoPrevio) + ' · saldo ' + money(r2(saldo(l) + montoRecargo(l, pct))) + '.\n' + (l.modo === 'unico' ? 'La nueva fecha de pago es el ' : 'El cronograma empieza el ') + fdate(desde) + '. ¿Continuar?';
  if (!confirm(mensaje)) return;
  l.estado = 'encadenado';
  l.encadenadoEn = nuevo.id;
  estado.loans.push(nuevo);
  estado.selId = nuevo.id;
  abrirGrupo(nuevo.codigo);
  estado.refAbierto = false;
  estado.editAbierto = false;
  guardar();
  render();
  aviso('Tarjeta con mora creada.');
}

export function quitarRecargo(rid) {
  if (!esAdmin()) return;
  const l = find(estado.selId);
  const r = l.recargos.find((x) => x.id === rid);
  if (vigente(r) && saldo(l) - r.monto < 0) return aviso('No se puede quitar: ya se pagó parte de este recargo.');
  if (!confirm('¿Quitar este recargo?')) return;
  l.recargos = l.recargos.filter((x) => x.id !== rid);
  guardar();
  render();
}
