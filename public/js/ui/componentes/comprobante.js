import { icono } from '../base/dom.js';

export const accionesComprobante = (l) => [
  ['Copiar resumen', 'copiar', 'copiarComprobante:' + l.id],
  ['Descargar .txt', 'download', 'descargarComprobante:' + l.id],
  ['Imprimir / PDF', 'imprimir', 'imprimirComprobante:' + l.id],
];

export function botonesComprobante(l) {
  return accionesComprobante(l).map(([titulo, icon, accion]) =>
    '<button class="icono-btn" title="' + titulo + '" aria-label="' + titulo + '" data-clic="' + accion + '">' + icono(icon) + '</button>'
  ).join('');
}
