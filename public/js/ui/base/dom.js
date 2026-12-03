export const $ = (id) => document.getElementById(id);

export const icono = (nombre) => '<svg class="ico" aria-hidden="true"><use href="/icons/sprite.svg#i-' + nombre + '"/></svg>';

let avisoTimer;

export function aviso(texto) {
  const barra = $('snackbar');
  barra.textContent = texto;
  barra.classList.add('show');
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => barra.classList.remove('show'), 4000);
}
