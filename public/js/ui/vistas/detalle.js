import { DIAS } from '../../config/constantes.js';
import { etiquetaPlan } from '../../config/modalidades.js';
import { limite } from '../../core/calendario.js';
import { money } from '../../core/divisas.js';
import { estado } from '../../core/estado.js';
import { enMora } from '../../core/mora.js';
import { find } from '../../core/prestamos.js';
import { abonado, abonoPrevio, cerrado, montoCuota, pagado, saldo, sumaRecargos } from '../../core/saldos.js';
import { fdate } from '../../utils/fechas.js';
import { esc } from '../../utils/formato.js';
import { vistaCadena } from './cadena.js';
import { vistaCalendario } from './calendario.js';
import { $, icono } from '../base/dom.js';
import { ajustaModo, formularioMora, panelEdicion, panelRefinanciar } from './formularios.js';
import { vistaHistorial } from './historial.js';
import { menuAcciones } from '../componentes/menu-acciones.js';
import { vistaRecargos } from './recargos.js';

export function renderDetalle() {
  const box = $('detalle');
  const l = find(estado.selId);
  if (!l) { box.hidden = true; return; }
  box.hidden = false;

  const viejo = cerrado(l);
  const pendiente = saldo(l);
  const recargos = sumaRecargos(l);
  const dias = (l.excluidos || []).map((d) => DIAS[d]).join(', ');
  const botonCodigo = '<button class="codigo" title="Copiar código" aria-label="Copiar código ' + esc(l.codigo) + '" data-clic="copiarCodigo:' + l.id + '">Código ' +
    esc(l.codigo) + icono('copiar') + '</button>';
  const contacto = [...[l.tel, l.dir].filter(Boolean).map(esc), botonCodigo].join(' · ');
  const plan = money(l.monto) + ' + ' + l.interes + '%' + (l.moraTotal ? ' + mora ' + money(l.moraTotal) : '') + (recargos ? ' + recargos ' + money(recargos) : '') + ' · ' +
    etiquetaPlan(l.modo, l.cuotas) + ' de ' + money(montoCuota(l, 0)) + (dias ? ' · sin ' + dias : '') +
    (abonoPrevio(l) ? ' · abonos previos ' + money(abonoPrevio(l)) : '') + (l.arrastre ? ' · incluye saldo anterior ' + money(l.arrastre) : '');
  const acciones = menuAcciones(l, { editar: !viejo, refinanciar: !viejo && pendiente > 0 });

  let html = '<div class="detalle-cab"><div><h2>' + esc(l.nombre) + '</h2><div class="mut">' + contacto + '</div></div><div class="acciones">' + acciones + '</div></div>' +
    '<div class="kpis"><div class="kpi"><span>Total</span><b>' + money(l.total + recargos) + '</b></div>' +
    '<div class="kpi"><span>Pagado</span><b>' + money(abonado(l)) + '</b></div>' +
    '<div class="kpi saldo-kpi"><span>Saldo</span><b>' + money(pendiente) + '</b></div></div><div class="mut">' + plan + '</div>' + vistaCadena(l, true);

  if (l.estado === 'encadenado') {
    html += '<p class="warn">Encadenado con mora · sus abonos pasaron a la tarjeta siguiente. ' +
      (find(l.encadenadoEn) ? '<a class="l" data-clic="seleccionar:' + l.encadenadoEn + '">Ver tarjeta con mora</a>' : '') + '</p>';
  } else if (viejo) {
    html += '<p class="warn">Refinanciado · saldo trasladado ' + money(l.saldoTrasladado) + ' (pagado ' + money(pagado(l)) + '). ' +
      (find(l.refinanciadoEn) ? '<a class="l" data-clic="seleccionar:' + l.refinanciadoEn + '">Ver préstamo nuevo</a>' : '') + '</p>';
  } else {
    if (enMora(l)) {
      html += '<div class="banner"><b>' + icono('alerta') + ' Vencido el ' + fdate(limite(l)) + '</b> · saldo ' + money(pendiente) +
        formularioMora(l) + '</div>';
    }
    if (estado.refAbierto) html += panelRefinanciar(l);
    if (estado.editAbierto) html += panelEdicion(l);
    html += vistaCalendario(l);
  }

  html += vistaRecargos(l, viejo) + vistaHistorial(l, viejo);
  box.innerHTML = html;
  if (estado.refAbierto) ajustaModo('r');
  if (estado.editAbierto && !viejo) ajustaModo('e', false);
}
