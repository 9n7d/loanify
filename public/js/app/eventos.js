import { estado } from '../core/estado.js';
import { cerrarDesplegables, cerrarInfoMoneda } from '../ui/vistas/ajustes.js';
import { cerrarMenusAcciones, navegarMenuAcciones } from '../ui/componentes/menu-acciones.js';
import { cerrarModal } from '../ui/componentes/modal.js';
import { vigilarDesplazamiento } from '../ui/layout/navegacion.js';
import { cerrarSelectorTema } from '../ui/componentes/selector-tema.js';
import { ACCIONES } from './registro.js';

function ejecutar(elemento, atributo) {
  const [nombre, resto = ''] = elemento.dataset[atributo].split(':');
  const accion = ACCIONES[nombre];
  if (!accion) return;
  accion(...(resto ? resto.split(',').map((a) => (/^-?\d+$/.test(a) ? Number(a) : a)) : []));
}

function escuchar(evento, selector, atributo, filtro = () => true) {
  document.addEventListener(evento, (e) => {
    const elemento = e.target.closest(selector);
    if (elemento && filtro(e, elemento)) ejecutar(elemento, atributo);
  });
}

export function registrarEventos() {
  escuchar('click', '[data-clic]', 'clic', (e, el) => !('fondo' in el.dataset) || e.target === el);
  escuchar('input', '[data-input]', 'input');
  escuchar('change', '[data-cambio]', 'cambio');
  escuchar('keydown', '[data-enter]', 'enter', (e, el) => {
    if (e.target !== el) return false;
    if (e.key === 'Enter') return true;
    if (e.key === ' ' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
      e.preventDefault();
      return true;
    }
    return false;
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.titulo-info')) cerrarInfoMoneda();
    if (!e.target.closest('[aria-haspopup="listbox"]')) cerrarDesplegables();
    if (!e.target.closest('.menu-acciones') || e.target.closest('[role="menuitem"]')) cerrarMenusAcciones();
    if (!e.target.closest('.selector-tema')) cerrarSelectorTema();
  });
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.menu-acciones')) cerrarMenusAcciones();
  });
  document.addEventListener('keydown', navegarMenuAcciones);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    cerrarMenusAcciones(true);
    cerrarModal();
    cerrarInfoMoneda();
    cerrarDesplegables();
    cerrarSelectorTema();
  });
  vigilarDesplazamiento();
  window.addEventListener('beforeunload', (e) => {
    if (estado.sucio) e.preventDefault();
  });
}
