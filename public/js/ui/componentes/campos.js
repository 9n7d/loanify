import { esc } from '../../utils/formato.js';
import { $ } from '../base/dom.js';
import { cerrarDesplegables } from '../vistas/ajustes.js';

const SEPARACION = 6;
const MARGEN = 8;

const ICONO_CHECK = '<svg class="ico" aria-hidden="true"><use href="/icons/sprite.svg#i-check" /></svg>';
const ICONO_EXPANDIR = '<svg class="ico" aria-hidden="true"><use href="/icons/sprite.svg#i-expandir" /></svg>';
const INDICADOR = '<span class="opcion-indicador" aria-hidden="true"></span>';

export const NUMERICO = { min: 0, step: 'any', inputmode: 'decimal' };

function atributos(extra = {}) {
  return Object.entries(extra).map(([clave, valor]) => ' ' + clave + '="' + esc(String(valor)) + '"').join('');
}

export function celdaCampo(contenido, { completo = false, id = '', oculto = false } = {}) {
  return '<div class="campos-celda' + (completo ? ' campos-completo' : '') + '"' + (id ? ' id="' + id + '"' : '') + (oculto ? ' style="display:none"' : '') + '>' + contenido + '</div>';
}

export function campoTexto({ id, etiqueta, etiquetaId = '', tipo = 'text', valor = '', sufijo = '', extra = {} }) {
  return '<div class="campo">' +
    '<label for="' + id + '"' + (etiquetaId ? ' id="' + etiquetaId + '"' : '') + '>' + esc(etiqueta) + '</label>' +
    '<input id="' + id + '" type="' + tipo + '" value="' + esc(String(valor)) + '"' + atributos(extra) + '>' +
    (sufijo ? '<span class="campo-sufijo" aria-hidden="true">' + esc(sufijo) + '</span>' : '') + '</div>';
}

function botonOpcion(clic, valor, nombre, activa, extra = {}) {
  return '<button type="button" class="opcion-dropdown' + (activa ? ' seleccionada' : '') + '" role="option" aria-selected="' + activa +
    '" data-valor="' + esc(String(valor)) + '"' + atributos(extra) + ' data-clic="' + clic + '">' +
    (activa ? ICONO_CHECK : INDICADOR) + '<span>' + esc(nombre) + '</span></button>';
}

function marcarOpcion(opcion, activa) {
  opcion.classList.toggle('seleccionada', activa);
  opcion.setAttribute('aria-selected', String(activa));
  opcion.firstElementChild.outerHTML = activa ? ICONO_CHECK : INDICADOR;
}

function opcionHtml(id, [valor, nombre], actual) {
  return botonOpcion('elegirOpcion:' + id + ',' + esc(String(valor)), valor, nombre, String(valor) === String(actual));
}

export function campoSelector({ id, etiqueta, opciones, valor, cambio = '' }) {
  const actual = valor ?? opciones[0][0];
  const texto = (opciones.find(([v]) => String(v) === String(actual)) || opciones[0])[1];
  return '<div class="campo campo-selector" id="' + id + 'Campo" role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false"' +
    ' aria-controls="' + id + 'Menu" data-clic="alternarSelector:' + id + '" data-enter="alternarSelector:' + id + '">' +
    '<span class="campo-etiqueta">' + esc(etiqueta) + '</span>' +
    '<span class="selector-valor" id="' + id + 'Texto">' + esc(texto) + '</span>' + ICONO_EXPANDIR +
    '<input type="hidden" id="' + id + '" value="' + esc(String(actual)) + '"' + (cambio ? ' data-cambio="' + esc(cambio) + '"' : '') + '>' +
    '<div class="menu-dropdown menu-dropdown-campo" id="' + id + 'Menu" role="listbox" aria-label="' + esc(etiqueta) + '" hidden>' +
    opciones.map((o) => opcionHtml(id, o, actual)).join('') + '</div></div>';
}

function resumenMultiple(nombres, vacio, plural) {
  if (!nombres.length) return vacio;
  if (nombres.length > 2) return nombres.length + ' ' + plural;
  return nombres.join(', ');
}

export function campoMultiple({ id, etiqueta, opciones, valores = [], cambio = '', vacio = 'Ninguno', plural = 'seleccionados' }) {
  const activos = valores.map(String);
  const marcadas = opciones.filter(([valor]) => activos.includes(String(valor)));
  const csv = marcadas.map(([valor]) => valor).join(',');
  const texto = resumenMultiple(marcadas.map(([, nombre, corto]) => corto || nombre), vacio, plural);
  return '<div class="campo campo-selector" id="' + id + 'Campo" role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false"' +
    ' aria-controls="' + id + 'Menu" data-vacio="' + esc(vacio) + '" data-plural="' + esc(plural) + '"' +
    ' data-clic="alternarSelector:' + id + '" data-enter="alternarSelector:' + id + '">' +
    '<span class="campo-etiqueta">' + esc(etiqueta) + '</span>' +
    '<span class="selector-valor" id="' + id + 'Texto">' + esc(texto) + '</span>' + ICONO_EXPANDIR +
    '<input type="hidden" id="' + id + '" value="' + esc(csv) + '"' + (cambio ? ' data-cambio="' + esc(cambio) + '"' : '') + '>' +
    '<div class="menu-dropdown menu-dropdown-campo" id="' + id + 'Menu" role="listbox" aria-multiselectable="true" aria-label="' + esc(etiqueta) + '" hidden>' +
    opciones.map(([valor, nombre, corto]) => botonOpcion('alternarOpcionMultiple:' + id + ',' + esc(String(valor)), valor, nombre, activos.includes(String(valor)), { 'data-corto': corto || nombre })).join('') +
    '</div></div>';
}

function orientar(menu, campo) {
  menu.classList.remove('arriba');
  const altura = menu.offsetHeight;
  const ventana = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const dock = document.querySelector('.dock');
  const dockArriba = dock ? dock.getBoundingClientRect().top : ventana;
  const limite = dockArriba > ventana / 2 ? Math.min(ventana, dockArriba) : ventana;
  const posicion = campo.getBoundingClientRect();
  const sinEspacioAbajo = posicion.bottom + SEPARACION + altura > limite - MARGEN;
  const espacioArriba = posicion.top - SEPARACION - MARGEN;
  menu.classList.toggle('arriba', sinEspacioAbajo && espacioArriba >= altura);
}

export function alternarSelector(id) {
  const campo = $(id + 'Campo');
  const menu = $(id + 'Menu');
  if (!campo || !menu) return;
  const abrir = menu.hidden;
  cerrarDesplegables();
  if (!abrir) return;
  menu.hidden = false;
  campo.classList.add('desplegable-abierto');
  campo.setAttribute('aria-expanded', 'true');
  orientar(menu, campo);
  menu.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
}

export function sincronizarSelector(id) {
  const entrada = $(id);
  const menu = $(id + 'Menu');
  if (!entrada || !menu) return;
  menu.querySelectorAll('.opcion-dropdown').forEach((opcion) => {
    const activa = opcion.dataset.valor === entrada.value;
    marcarOpcion(opcion, activa);
    if (activa) $(id + 'Texto').textContent = opcion.querySelector('span').textContent;
  });
}

export function leerMultiple(id) {
  const entrada = $(id);
  return entrada && entrada.value ? entrada.value.split(',') : [];
}

export function fijarMultiple(id, valores) {
  const entrada = $(id);
  const menu = $(id + 'Menu');
  if (!entrada || !menu) return;
  const activos = valores.map(String);
  const opciones = Array.from(menu.querySelectorAll('.opcion-dropdown'));
  const marcadas = opciones.filter((opcion) => activos.includes(opcion.dataset.valor));
  opciones.forEach((opcion) => marcarOpcion(opcion, marcadas.includes(opcion)));
  entrada.value = marcadas.map((opcion) => opcion.dataset.valor).join(',');
  const campo = $(id + 'Campo');
  $(id + 'Texto').textContent = resumenMultiple(marcadas.map((opcion) => opcion.dataset.corto), campo.dataset.vacio, campo.dataset.plural);
}

export function alternarOpcionMultiple(id, valor) {
  const entrada = $(id);
  if (!entrada) return;
  const actuales = leerMultiple(id);
  const clave = String(valor);
  fijarMultiple(id, actuales.includes(clave) ? actuales.filter((v) => v !== clave) : actuales.concat(clave));
  entrada.dispatchEvent(new Event('change', { bubbles: true }));
}

export function elegirOpcion(id, valor) {
  const entrada = $(id);
  if (!entrada) return;
  const cambio = entrada.value !== String(valor);
  entrada.value = String(valor);
  sincronizarSelector(id);
  cerrarDesplegables();
  if (cambio) entrada.dispatchEvent(new Event('change', { bubbles: true }));
}
