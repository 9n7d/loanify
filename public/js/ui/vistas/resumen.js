import { calendario } from '../../core/calendario.js';
import { money } from '../../core/divisas.js';
import { estado } from '../../core/estado.js';
import { debeAHoy, enMora } from '../../core/mora.js';
import { cerrado, pagado, saldo } from '../../core/saldos.js';
import { hoy } from '../../utils/fechas.js';
import { esc, r2 } from '../../utils/formato.js';
import { $ } from '../base/dom.js';

export function renderResumenDia() {
  const t = hoy();
  const activos = estado.loans.filter((l) => !cerrado(l) && saldo(l) > 0);
  const suma = (lista, f) => r2(lista.reduce((a, x) => a + f(x), 0));
  const cobradoHoy = suma(estado.loans, (l) => suma(l.pagos.filter((p) => p.fecha === t), (p) => p.monto));
  const cuotasHoy = suma(activos, (l) => suma(calendario(l).filter((c) => c.due === t), (c) => c.monto));
  const porCobrar = suma(activos, debeAHoy);
  const moras = activos.filter((l) => enMora(l)).length;
  $('hoyCards').innerHTML = [['Cobrado hoy', money(cobradoHoy)], ['Por cobrar hoy', money(porCobrar)], ['Cuotas del día', money(cuotasHoy)], ['Préstamos en mora', String(moras)]]
    .map((k) => '<div class="stat"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>').join('');
  const pagos = [];
  estado.loans.forEach((l) => l.pagos.filter((p) => p.fecha === t).forEach((p) => pagos.push({ nombre: l.nombre, monto: p.monto, nota: p.nota })));
  $('pagosHoy').innerHTML = '<h2>Pagos recibidos hoy (' + pagos.length + ')</h2>' + (pagos.length
    ? '<ul class="lista-simple">' + pagos.map((p) => '<li><span>' + esc(p.nombre) + (p.nota ? ' <span class="mut">· ' + esc(p.nota) + '</span>' : '') +
      '</span><b>' + money(p.monto) + '</b></li>').join('') + '</ul>'
    : '<span class="mut">Sin pagos hoy.</span>');
}

export function renderCartera() {
  let prestado = 0, cobrado = 0, porCobrar = 0;
  estado.loans.forEach((l) => {
    if (!l.encadenadoDe) prestado += l.monto - (l.arrastre || 0);
    cobrado += pagado(l);
    porCobrar += saldo(l);
  });
  $('stats').innerHTML = [['Total prestado', prestado], ['Cobrado', cobrado], ['Por cobrar', porCobrar]]
    .map((s) => '<div class="stat"><span class="mut">' + s[0] + '</span><b>' + money(s[1]) + '</b></div>').join('');
}

export function renderCobrosHoy() {
  const deben = estado.loans.filter((l) => debeAHoy(l) > 0);
  $('cobrosHoy').innerHTML = '<h2>Por cobrar hoy</h2>' + (deben.length
    ? '<div class="scroll"><table><tr><th>Deudor</th><th>Teléfono</th><th>Debe a hoy</th><th>Situación</th><th></th></tr>' +
    deben.map((l) => '<tr><td>' + esc(l.nombre) + '</td><td>' + esc(l.tel) + '</td><td class="bad"><b>' + money(debeAHoy(l)) + '</b></td><td>' +
      (enMora(l) ? '<span class="chip bad">Plazo vencido</span>' : '<span class="chip warn">Con atraso</span>') + '</td><td><a class="l" data-clic="seleccionar:' + l.id + '">Abrir</a></td></tr>').join('') +
    '</table></div>'
    : '<span class="mut">Nada pendiente hoy.</span>');
}
