import { TEMAS } from '../../config/temas.js';
import { estado } from '../../core/estado.js';
import { modoEfectivo } from '../base/tema.js';

const MODOS_RAPIDOS = [
  ['claro', 'Modo claro', '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M5.3 18.7l1.9-1.9M16.8 7.2l1.9-1.9"/>'],
  ['oscuro', 'Modo oscuro', '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/>'],
];

const punto = (radio, grados) => {
  const angulo = ((grados - 90) * Math.PI) / 180;
  return (12 + radio * Math.cos(angulo)).toFixed(3) + ' ' + (12 + radio * Math.sin(angulo)).toFixed(3);
};

const cuña = (tema, indice) => {
  const inicio = indice * 60;
  const fin = inicio + 60;
  return '<path fill="#' + tema.colorHex + '" d="M12 12L' + punto(10, inicio) + 'A10 10 0 0 1 ' + punto(10, fin) + 'Z"/>';
};

const rueda = () =>
  '<svg class="selector-tema-rueda" viewBox="0 0 24 24" aria-hidden="true">' + TEMAS.map(cuña).join('') + '<circle cx="12" cy="12" r="3.6" fill="var(--surface-high)"/></svg>';

const botonModo = ([id, nombre, trazo]) =>
  '<button type="button" class="muestra selector-tema-modo" data-modo="' + id + '" title="' + nombre + '" aria-label="' + nombre + '" aria-pressed="false" data-clic="elegirModo:' + id + '">' +
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + trazo + '</svg></button>';

const botonColor = (tema) =>
  '<button type="button" class="muestra selector-tema-color" data-tema="' + tema.id + '" title="' + tema.nombre + '" aria-label="Tema ' + tema.nombre + '" aria-pressed="false" data-clic="elegirTema:' + tema.id + '"></button>';

export function selectorTema() {
  return '<div class="selector-tema" id="selectorTema" data-abierto="false">' +
    '<button type="button" class="selector-tema-boton" aria-label="Personalizar apariencia" aria-expanded="false" aria-controls="selectorTemaPanel" data-clic="alternarSelectorTema">' + rueda() + '</button>' +
    '<div class="selector-tema-panel" id="selectorTemaPanel" role="group" aria-label="Apariencia">' +
    '<div class="selector-tema-modos">' + MODOS_RAPIDOS.map(botonModo).join('') + '</div>' +
    '<div class="selector-tema-colores">' + TEMAS.map(botonColor).join('') + '</div>' +
    '</div></div>';
}

export function sincronizarSelectorTema() {
  const raiz = document.getElementById('selectorTema');
  if (!raiz) return;
  const modo = modoEfectivo();
  raiz.querySelectorAll('[data-modo]').forEach((boton) => {
    const activo = boton.dataset.modo === modo;
    boton.classList.toggle('activo', activo);
    boton.setAttribute('aria-pressed', String(activo));
  });
  raiz.querySelectorAll('[data-tema]').forEach((boton) => {
    const activo = boton.dataset.tema === estado.config.tema;
    boton.classList.toggle('activo', activo);
    boton.setAttribute('aria-pressed', String(activo));
  });
}

function fijarAbierto(abierto) {
  const raiz = document.getElementById('selectorTema');
  if (!raiz) return;
  raiz.dataset.abierto = String(abierto);
  raiz.querySelector('.selector-tema-boton').setAttribute('aria-expanded', String(abierto));
}

export function alternarSelectorTema() {
  const raiz = document.getElementById('selectorTema');
  if (raiz) fijarAbierto(raiz.dataset.abierto !== 'true');
}

export function cerrarSelectorTema() {
  fijarAbierto(false);
}
