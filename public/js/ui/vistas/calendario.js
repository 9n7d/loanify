import { calendario, claseEstado } from '../../core/calendario.js';
import { etiquetaMonto, money } from '../../core/divisas.js';
import { esAdmin, puedeVer } from '../../core/estado.js';
import { find } from '../../core/prestamos.js';
import { cerrado, saldo } from '../../core/saldos.js';
import { fdate, fdm, hoy, parse } from '../../utils/fechas.js';
import { esc } from '../../utils/formato.js';
import { NUMERICO, campoTexto, celdaCampo } from '../componentes/campos.js';
import { icono } from '../base/dom.js';
import { mostrarModal } from '../componentes/modal.js';
import { filasTabla } from './tablas.js';

export function leyendaCalendario() {
  return '<div class="leyenda"><span class="chip ok">Pagada</span><span class="chip warn">Abono parcial</span><span class="chip bad">Vencida</span><span class="chip">Pendiente</span></div>';
}

export function abrirCuota(id, n) {
  const l = find(id);
  if (!puedeVer(l)) return;
  const c = calendario(l)[n - 1];
  const puede = esAdmin() && !cerrado(l) && c.falta > 0 && saldo(l) > 0;
  const detalle = filasTabla([
    ['Vence', fdate(c.due)],
    ['Cuota', money(c.monto)],
    ['Abonado', money(c.abonado)],
    ['Falta', money(c.falta), true],
    ['Estado', c.estado + (c.pagadoEl ? ' · último abono ' + fdate(c.pagadoEl) : '')]
  ]);
  const formulario = puede
    ? '<div class="campos">' +
    celdaCampo(campoTexto({ id: 'qFecha', etiqueta: 'Fecha del pago', tipo: 'date', valor: hoy() })) +
    celdaCampo(campoTexto({ id: 'qMonto', etiqueta: etiquetaMonto(), tipo: 'number', valor: c.falta, extra: NUMERICO })) +
    celdaCampo(campoTexto({ id: 'qNota', etiqueta: 'Nota (opcional)', extra: { autocomplete: 'off' } }), { completo: true }) + '</div>'
    : '';
  const acciones = '<div class="form-acciones"><button class="sec" data-clic="cerrarModal">' + (puede ? 'Cancelar' : 'Cerrar') + '</button>' +
    (puede ? '<button data-clic="registrarPagoCuota:' + id + ',' + n + '">Registrar pago</button>' : '') + '</div>';
  mostrarModal('', '<h2>' + esc(l.nombre) + (l.modo === 'unico' ? ' · Pago único' : ' · Cuota #' + n) + '</h2>' + detalle + formulario + acciones);
}

export function etiquetaMes(fecha) {
  const texto = parse(fecha).toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function celdaCuota(c, hoyIso, id, modo = '') {
  const f = parse(c.due);
  const dia = f.toLocaleDateString('es-BO', { weekday: 'short' }).replace('.', '');
  const detalle = c.estado === 'Pagada' ? icono('check') + ' Pagó ' + fdm(c.pagadoEl) : c.abonado > 0 ? 'Falta ' + money(c.falta) : c.estado;
  return '<div class="celda ' + claseEstado(c.estado) + (c.due === hoyIso ? ' hoy' : '') + '" role="button" tabindex="0" title="' + (modo === 'unico' ? 'Pago único' : 'Cuota ' + c.n) + ' · ' + c.estado + '" data-clic="abrirCuota:' + id + ',' + c.n + '" data-enter="abrirCuota:' + id + ',' + c.n + '">' +
    '<span class="cab"><span>' + dia + ' ' + f.getDate() + '</span><span>' + (modo === 'unico' ? 'Único' : '#' + c.n) + '</span></span>' +
    '<b>' + money(c.monto) + '</b><span class="det">' + detalle + '</span></div>';
}

export function vistaCalendario(l) {
  const hoyIso = hoy();
  const meses = [];
  calendario(l).forEach((c) => {
    const clave = c.due.slice(0, 7);
    let grupo = meses.find((m) => m.clave === clave);
    if (!grupo) {
      grupo = { clave, titulo: etiquetaMes(c.due), cuotas: [] };
      meses.push(grupo);
    }
    grupo.cuotas.push(c);
  });
  return leyendaCalendario() + meses.map((m) =>
    '<div class="mes">' + m.titulo + '</div><div class="agenda">' + m.cuotas.map((c) => celdaCuota(c, hoyIso, l.id, l.modo)).join('') + '</div>').join('');
}
