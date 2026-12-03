import { estado } from '../../core/estado.js';
import { accionesComprobante } from './comprobante.js';
import { $, icono } from '../base/dom.js';

const MARGEN = 8;
const SEPARACION = 6;

const opcion = ([titulo, icon, accion, activa]) =>
  '<button type="button" class="opcion-dropdown' + (activa ? ' seleccionada' : '') + '" role="menuitem" data-clic="' + accion + '">' +
  icono(icon) + '<span>' + titulo + '</span></button>';

const grupo = (opciones) => '<div class="grupo-dropdown" role="group">' + opciones.map(opcion).join('') + '</div>';

export function menuAcciones(l, { editar = false, refinanciar = false } = {}) {
  const gestion = [];
  if (editar) gestion.push(['Editar', 'editar', 'abrirEditar', estado.editAbierto]);
  if (refinanciar) gestion.push(['Refinanciar', 'refinanciar', 'abrirRefinanciar', estado.refAbierto]);
  const id = 'menuAcciones' + l.id;
  const activo = gestion.some(([, , , abierta]) => abierta);
  return '<div class="menu-acciones">' +
    '<button type="button" class="icono-btn menu-acciones-btn' + (activo ? ' activo' : '') + '" id="' + id + 'Btn" title="Acciones" aria-label="Acciones del préstamo" aria-haspopup="menu" aria-expanded="false" aria-controls="' + id + '" data-clic="alternarMenuAcciones:' + l.id + '">' + icono('mas') + '</button>' +
    '<div class="menu-dropdown menu-acciones-lista" id="' + id + '" role="menu" aria-label="Acciones del préstamo" hidden>' +
    [gestion, accionesComprobante(l)].filter((opciones) => opciones.length).map(grupo).join('') +
    '</div></div>';
}

export function cerrarMenusAcciones(devolverFoco = false) {
  document.querySelectorAll('.menu-acciones-lista:not([hidden])').forEach((menu) => {
    const boton = $(menu.id + 'Btn');
    if (devolverFoco && menu.contains(document.activeElement)) boton.focus();
    menu.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
  });
}

export function alternarMenuAcciones(id) {
  const menu = $('menuAcciones' + id);
  if (!menu) return;
  const abrir = menu.hidden;
  cerrarMenusAcciones();
  if (!abrir) return;
  const boton = $(menu.id + 'Btn');
  menu.classList.remove('arriba');
  menu.hidden = false;
  boton.setAttribute('aria-expanded', 'true');
  const altura = menu.offsetHeight;
  const alturaVentana = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const posicion = boton.getBoundingClientRect();
  const sinEspacioAbajo = posicion.bottom + SEPARACION + altura > alturaVentana - MARGEN;
  const espacioArriba = posicion.top - SEPARACION - MARGEN;
  menu.classList.toggle('arriba', sinEspacioAbajo && espacioArriba >= altura);
  menu.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
}

export function navegarMenuAcciones(e) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const menu = e.target.closest('.menu-acciones')?.querySelector('.menu-acciones-lista');
  if (!menu || menu.hidden) return;
  const opciones = [...menu.querySelectorAll('[role="menuitem"]')];
  const actual = opciones.indexOf(document.activeElement);
  const paso = e.key === 'ArrowUp' ? -1 : 1;
  const destino = e.key === 'Home' ? 0 : e.key === 'End' ? opciones.length - 1
    : actual < 0 ? (paso > 0 ? 0 : opciones.length - 1)
      : (actual + paso + opciones.length) % opciones.length;
  e.preventDefault();
  opciones[destino].focus();
}
