import { DIAS } from '../../config/constantes.js';
import { PLANES, planDe } from '../../config/modalidades.js';
import { limite } from '../../core/calendario.js';
import { etiquetaMonto, money } from '../../core/divisas.js';
import { estado } from '../../core/estado.js';
import { find } from '../../core/prestamos.js';
import { abonoPrevio, pagado, saldo } from '../../core/saldos.js';
import { hoy } from '../../utils/fechas.js';
import { r2 } from '../../utils/formato.js';
import { $ } from '../base/dom.js';
import { NUMERICO, campoMultiple, campoSelector, campoTexto, celdaCampo, leerMultiple } from '../componentes/campos.js';
import { filasPlan, filasTabla, resumenMora, tablaSaldo } from './tablas.js';

const DIAS_SEMANA = DIAS.slice(1).concat(DIAS[0]).map((nombre) => [DIAS.indexOf(nombre), nombre]);
const MODALIDADES = Object.entries(PLANES).map(([valor, plan]) => [valor, plan.nombre]);
const DIAS_SIN_COBRO = DIAS_SEMANA.map(([valor, nombre]) => [valor, nombre, nombre.slice(0, 3)]);

function campoDiasSinCobro(id, valores = []) {
  return campoMultiple({ id, etiqueta: 'Días sin cobro', opciones: DIAS_SIN_COBRO, valores, cambio: 'previews', vacio: 'Ninguno', plural: 'días seleccionados' });
}

export function actualizarEtiquetas() {
  const etiqueta = $('montoLbl');
  if (etiqueta) etiqueta.textContent = etiquetaMonto();
}

export function camposPlan(p, inicial = {}) {
  const { modo = 'diario', inicio = hoy(), dia = DIAS_SEMANA[0][0], excluidos = [] } = inicial;
  const plan = planDe(modo);
  const cuotas = inicial.cuotas ?? plan.cuotas;
  return celdaCampo(campoSelector({ id: p + 'Modo', etiqueta: 'Modalidad', opciones: MODALIDADES, valor: modo, cambio: 'ajustaModo:' + p })) +
    celdaCampo(campoTexto({ id: p + 'Cuotas', etiqueta: plan.unidad, etiquetaId: p + 'Lbl', tipo: 'number', valor: cuotas, extra: { min: 1, max: 365, step: 1, inputmode: 'numeric', 'data-input': 'previews' } }), { id: p + 'WCuotas', oculto: plan.cuotasFijas }) +
    celdaCampo(campoSelector({ id: p + 'Dia', etiqueta: 'Día de cobro', opciones: DIAS_SEMANA, valor: dia, cambio: 'previews' }), { id: p + 'WDia', oculto: !plan.usaDia }) +
    celdaCampo(campoTexto({ id: p + 'Inicio', etiqueta: plan.etiquetaInicio, etiquetaId: p + 'LblInicio', tipo: 'date', valor: inicio, extra: { 'data-input': 'previews' } })) +
    celdaCampo(campoDiasSinCobro(p + 'Exc', excluidos), { id: p + 'WExc', completo: true, oculto: !plan.usaExcluidos }) +
    celdaCampo('<p class="plan-ayuda" id="' + p + 'Ayuda">' + plan.ayuda + '</p>', { completo: true });
}

export function camposPlanNuevo() {
  return camposPlan('n');
}

export function ajustaModo(p, reiniciar = true) {
  const plan = planDe($(p + 'Modo').value);
  $(p + 'WCuotas').style.display = plan.cuotasFijas ? 'none' : 'block';
  $(p + 'WDia').style.display = plan.usaDia ? 'block' : 'none';
  $(p + 'WExc').style.display = plan.usaExcluidos ? 'block' : 'none';
  $(p + 'Lbl').textContent = plan.unidad;
  $(p + 'LblInicio').textContent = plan.etiquetaInicio;
  $(p + 'Ayuda').textContent = plan.ayuda;
  if (reiniciar) $(p + 'Cuotas').value = plan.cuotas;
  previews();
}

export function leerPlan(p) {
  const modo = $(p + 'Modo').value;
  const plan = planDe(modo);
  const cuotas = plan.cuotasFijas ? 1 : parseInt($(p + 'Cuotas').value);
  const inicio = $(p + 'Inicio').value;
  const excluidos = plan.usaExcluidos ? leerMultiple(p + 'Exc').map(Number).sort((a, b) => a - b) : [];
  if (!(cuotas >= 1)) return { error: 'El número de cuotas debe ser al menos 1.' };
  if (cuotas > 365) return { error: 'El número de cuotas no puede superar 365.' };
  if (!inicio) return { error: plan.cuotasFijas ? 'Elige la fecha de pago.' : 'Elige la fecha de inicio.' };
  if (excluidos.length >= 7) return { error: 'No puedes excluir todos los días de la semana.' };
  return { modo, cuotas, inicio, excluidos, dia: $(p + 'Dia').value };
}

export function previewRefinanciar() {
  const l = find(estado.selId);
  const extra = Math.max(0, parseFloat($('rExtra').value) || 0);
  const plan = leerPlan('r');
  const capital = r2(saldo(l) + extra);
  $('previewR').innerHTML = plan.error ? '<span class="bad">' + plan.error + '</span>' : filasTabla([
    ['Saldo', money(saldo(l))],
    ['+ Dinero nuevo', money(extra)],
    ['Nuevo capital', money(capital), true]
  ].concat(filasPlan(capital, parseFloat($('rInteres').value) || 0, plan)));
}

export function previewEdicion() {
  const l = find(estado.selId);
  const plan = leerPlan('e');
  const monto = parseFloat($('eMonto').value) || 0;
  const interes = parseFloat($('eInteres').value) || 0;
  $('previewE').innerHTML = plan.error ? '<span class="bad">' + plan.error + '</span>' : filasTabla(
    [['Capital prestado', money(monto)]].concat(filasPlan(monto, interes, plan, l.moraTotal || 0, abonoPrevio(l))).concat([['Ya pagado', money(pagado(l) + abonoPrevio(l))]]));
}

export function previews() {
  const plan = leerPlan('n');
  const monto = parseFloat($('monto').value) || 0;
  const interes = parseFloat($('interes').value) || 0;
  $('previewN').innerHTML = plan.error ? '' : filasTabla([['Capital prestado', money(monto)]].concat(filasPlan(monto, interes, plan)));
  if ($('rExtra')) previewRefinanciar();
  if ($('eMonto')) previewEdicion();
}

export function panelEdicion(l) {
  const bloqueado = l.encadenadoDe ? { readonly: 'readonly' } : {};
  const inicial = { modo: l.modo, cuotas: l.cuotas, inicio: l.inicio, dia: l.dia ?? DIAS_SEMANA[0][0], excluidos: l.excluidos || [] };
  return '<div class="panel"><h3 class="panel-titulo">Editar</h3><div class="campos">' +
    celdaCampo(campoTexto({ id: 'eNombre', etiqueta: 'Nombre del deudor', valor: l.nombre ?? '', extra: { autocomplete: 'off', autocapitalize: 'words' } }), { completo: true }) +
    celdaCampo(campoTexto({ id: 'eTel', etiqueta: 'Teléfono', tipo: 'tel', valor: l.tel ?? '', extra: { inputmode: 'tel', autocomplete: 'off' } })) +
    celdaCampo(campoTexto({ id: 'eDir', etiqueta: 'Dirección', valor: l.dir ?? '', extra: { autocomplete: 'off' } })) +
    celdaCampo(campoTexto({ id: 'eCodigo', etiqueta: 'Código de acceso', valor: l.codigo ?? '', extra: { autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' } }), { completo: true }) +
    celdaCampo(campoTexto({ id: 'eMonto', etiqueta: etiquetaMonto(), tipo: 'number', valor: l.monto, extra: { ...NUMERICO, ...bloqueado, 'data-input': 'previews' } })) +
    celdaCampo(campoTexto({ id: 'eInteres', etiqueta: 'Interés', tipo: 'number', valor: l.interes, sufijo: '%', extra: { ...NUMERICO, ...bloqueado, 'data-input': 'previews' } })) +
    camposPlan('e', inicial) + '</div><div id="previewE"></div>' +
    '<div class="form-acciones"><button data-clic="guardarEdicion">Guardar cambios</button></div></div>';
}

export function panelRefinanciar(l) {
  return '<div class="panel"><h3 class="panel-titulo">Refinanciar</h3>' + tablaSaldo(l) + '<div class="campos">' +
    celdaCampo(campoTexto({ id: 'rExtra', etiqueta: etiquetaMonto('Dinero nuevo'), tipo: 'number', valor: 0, extra: { ...NUMERICO, 'data-input': 'previews' } })) +
    celdaCampo(campoTexto({ id: 'rInteres', etiqueta: 'Interés', tipo: 'number', valor: l.interes, sufijo: '%', extra: { ...NUMERICO, 'data-input': 'previews' } })) +
    camposPlan('r') + '</div><div id="previewR"></div>' +
    '<div class="form-acciones"><button data-clic="refinanciar">Confirmar</button></div></div>';
}

export function formularioMora(l) {
  const unico = planDe(l.modo).cuotasFijas;
  return '<div class="campos">' +
    celdaCampo(campoTexto({ id: 'mPct', etiqueta: 'Mora', tipo: 'number', valor: l.interes, sufijo: '%', extra: { ...NUMERICO, 'data-input': 'previewMora' } }), { completo: unico }) +
    (unico ? '' : celdaCampo(campoTexto({ id: 'mCuotas', etiqueta: 'Cuotas', tipo: 'number', valor: l.cuotas, extra: { min: 1, max: 365, step: 1, inputmode: 'numeric' } }))) +
    celdaCampo(campoTexto({ id: 'mDesde', etiqueta: unico ? 'Nueva fecha de pago' : 'Nuevo inicio', tipo: 'date', valor: hoy(), extra: { min: limite(l) } }), { completo: true }) +
    '</div><div id="mMonto">' + resumenMora(l, l.interes) + '</div>' +
    '<div class="form-acciones"><button data-clic="aplicarMora">Aplicar mora</button></div>';
}
