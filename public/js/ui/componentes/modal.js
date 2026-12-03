import { $ } from '../base/dom.js';
import { activarArrastreHoja } from './hoja-arrastre.js';
import { sinMovimiento, terminarAnimaciones } from '../base/movimiento.js';

let ciclo = 0;

function ocultar() {
  const modal = $('modal');
  modal.hidden = true;
  modal.classList.remove('saliendo');
  modal.removeAttribute('style');
  modal.innerHTML = '';
}

export function mostrarModal(clase, contenido) {
  const modal = $('modal');
  ciclo++;
  const yaAbierto = !modal.hidden && !modal.classList.contains('saliendo');
  const sinEntrada = yaAbierto ? ' sin-entrada' : '';
  modal.classList.remove('saliendo');
  modal.removeAttribute('style');
  modal.innerHTML = '<div class="modal-velo' + sinEntrada + '" aria-hidden="true"></div>' +
    '<div class="modal-caja ' + clase + sinEntrada + '" role="dialog" aria-modal="true">' +
    '<div class="hoja-asa" data-clic="cerrarModal" aria-hidden="true"></div>' + contenido + '</div>';
  modal.hidden = false;
  activarArrastreHoja(modal.querySelector('.modal-caja'), modal, ocultar);
}

export function cerrarModal() {
  const modal = $('modal');
  if (modal.hidden || modal.classList.contains('saliendo')) return;
  if (sinMovimiento()) return ocultar();
  const actual = ++ciclo;
  modal.classList.add('saliendo');
  terminarAnimaciones(modal).then(() => {
    if (actual === ciclo) ocultar();
  });
}
