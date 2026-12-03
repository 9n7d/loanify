import { puedeVer } from '../core/estado.js';
import { find } from '../core/prestamos.js';
import { textoComprobante } from '../core/reportes.js';
import { descargarArchivo } from '../servicios/descargas.js';
import { copiarTexto } from '../servicios/portapapeles.js';
import { $ } from '../ui/base/dom.js';
import { hoy } from '../utils/fechas.js';

export function copiarCodigo(id) {
  const l = find(id);
  if (puedeVer(l)) copiarTexto(String(l.codigo), 'Código copiado');
}

export function copiarComprobante(id) {
  const l = find(id);
  if (puedeVer(l)) copiarTexto(textoComprobante(l));
}

export function descargarComprobante(id) {
  const l = find(id);
  if (!puedeVer(l)) return;
  descargarArchivo('comprobante-' + l.nombre.toLowerCase().replace(/\s+/g, '-') + '-' + hoy() + '.txt', textoComprobante(l), 'text/plain;charset=utf-8');
}

export function imprimirComprobante(id) {
  const l = find(id);
  if (!puedeVer(l)) return;
  $('comprobante').textContent = textoComprobante(l);
  window.print();
}
