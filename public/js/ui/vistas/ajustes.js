import { MONEDAS } from '../../config/monedas.js';
import { MODOS, TEMAS, TEMA_PERSONALIZADO } from '../../config/temas.js';
import { estado } from '../../core/estado.js';
import { esc } from '../../utils/formato.js';
import { $ } from '../base/dom.js';
import { sincronizarSelectorTema } from '../componentes/selector-tema.js';

const SELECTORES = {
  modo: { fila: 'ajusteModo', menu: 'menuModo' },
  moneda: { fila: 'ajusteMoneda', menu: 'menuMoneda' },
};

export function cerrarInfoMoneda() {
  $('infoMoneda').classList.remove('abierto');
  $('infoMonedaBtn').classList.remove('activo');
  $('infoMonedaBtn').setAttribute('aria-expanded', 'false');
}

export function alternarInfoMoneda() {
  const abierto = !$('infoMoneda').classList.contains('abierto');
  $('infoMoneda').classList.toggle('abierto', abierto);
  $('infoMonedaBtn').classList.toggle('activo', abierto);
  $('infoMonedaBtn').setAttribute('aria-expanded', String(abierto));
}

export function cerrarDesplegables() {
  document.querySelectorAll('[aria-haspopup="listbox"][aria-controls]').forEach((disparador) => {
    const menu = $(disparador.getAttribute('aria-controls'));
    if (!menu) return;
    if (menu.contains(document.activeElement)) disparador.focus({ preventScroll: true });
    disparador.classList.remove('desplegable-abierto');
    disparador.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
  });
}

export function alternarDesplegable(tipo) {
  const selector = SELECTORES[tipo];
  if (!selector) return;
  const fila = $(selector.fila);
  const menu = $(selector.menu);
  const abrir = menu.hidden;
  cerrarDesplegables();
  if (abrir) {
    menu.hidden = false;
    fila.classList.add('desplegable-abierto');
    fila.setAttribute('aria-expanded', 'true');
    menu.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  }
}

function renderOpcionesModo() {
  const actual = estado.config.modo;
  $('modoSeleccionado').textContent = MODOS.find(([id]) => id === actual)?.[1] || 'Automático';
  $('menuModo').innerHTML = MODOS.map(([id, nombre]) =>
    '<button type="button" class="opcion-dropdown' + (id === actual ? ' seleccionada' : '') + '" role="option" aria-selected="' + (id === actual) + '" data-clic="elegirModo:' + id + '">' +
    (id === actual ? '<svg class="ico" aria-hidden="true"><use href="/icons/sprite.svg#i-check" /></svg>' : '<span class="opcion-indicador"></span>') +
    '<span>' + esc(nombre) + '</span></button>'
  ).join('');
}

function renderOpcionesMoneda() {
  const actual = estado.config.moneda;
  const seleccionada = MONEDAS.flatMap((g) => g.paises).find((p) => p.id === actual);
  $('monedaSeleccionada').textContent = seleccionada ? seleccionada.prefijo + ' (' + seleccionada.pais + ')' : actual;
  $('menuMoneda').innerHTML = MONEDAS.map((grupo) =>
    '<div class="grupo-dropdown" role="presentation"><span class="grupo-dropdown-titulo">' + esc(grupo.region) + '</span>' +
    grupo.paises.map((p) => '<button type="button" class="opcion-dropdown' + (p.id === actual ? ' seleccionada' : '') + '" role="option" aria-selected="' + (p.id === actual) + '" data-clic="elegirMoneda:' + p.id + '">' +
      (p.id === actual ? '<svg class="ico" aria-hidden="true"><use href="/icons/sprite.svg#i-check" /></svg>' : '<span class="opcion-indicador" aria-hidden="true"></span>') +
      '<span class="opcion-moneda-codigo">' + esc(p.prefijo) + '</span><span class="opcion-moneda-pais">' + esc(p.pais) + '</span></button>').join('') + '</div>'
  ).join('');
}

export function renderConfig() {
  $('temas').innerHTML = TEMAS.map((t) => '<button class="muestra' + (t.id === estado.config.tema ? ' activo' : '') + '" data-tema="' + t.id +
    '" title="' + t.nombre + '" aria-label="Tema ' + t.nombre + '" data-clic="elegirTema:' + t.id + '"></button>').join('');
  const campo = $('hexTema');
  if (document.activeElement !== campo) campo.value = estado.config.color;
  $('campoHex').classList.toggle('activo', estado.config.tema === TEMA_PERSONALIZADO);
  renderOpcionesModo();
  renderOpcionesMoneda();
  sincronizarSelectorTema();
}
