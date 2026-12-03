import { aviso } from '../ui/base/dom.js';

export function copiarTexto(texto, mensaje = 'Resumen copiado') {
  const copiado = () => aviso(mensaje);
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(texto).then(copiado, () => aviso('No se pudo copiar.'));
  const area = document.createElement('textarea');
  area.value = texto;
  document.body.appendChild(area);
  area.select();
  if (document.execCommand('copy')) copiado();
  else aviso('No se pudo copiar.');
  area.remove();
}
