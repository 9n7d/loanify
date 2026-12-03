import { fdate, iso } from '../../utils/fechas.js';
import { esc } from '../../utils/formato.js';
import { icono } from '../base/dom.js';

function tamano(bytes) {
  if (bytes < 1024) return bytes + ' B';
  const valor = bytes < 1048576 ? bytes / 1024 : bytes / 1048576;
  return valor.toFixed(1).replace('.', ',') + (bytes < 1048576 ? ' KB' : ' MB');
}

function fechaHora(creado) {
  const d = new Date(creado);
  return fdate(iso(d)) + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

const diasRestantes = (vence) => Math.max(0, Math.ceil((new Date(vence) - Date.now()) / 86400000));

function filaCopia(c) {
  const previo = c.tipo === 'previo';
  const vence = c.vence ? ' · vence en ' + diasRestantes(c.vence) + ' d' : '';
  return '<li class="copia' + (previo ? ' previo' : '') + '"><span class="copia-icono">' + icono(previo ? 'deshacer' : 'respaldo') + '</span>' +
    '<div class="copia-info"><b>' + fechaHora(c.creado) + '</b><span class="mut">' + c.prestamos + ' préstamos · ' + tamano(c.bytes) + (previo ? ' · antes de restaurar' : '') + vence + '</span></div>' +
    '<button class="icono-btn" title="Descargar .json" aria-label="Descargar copia" data-clic="descargarRespaldo:' + esc(c.id) + '">' + icono('download') + '</button>' +
    '<button class="icono-btn" title="Restaurar" aria-label="Restaurar copia" data-clic="pedirRestauracion:' + esc(c.id) + '">' + icono('restaurar') + '</button></li>';
}

export const cabecera = '<div class="respaldos-cab"><h2>Copias de seguridad</h2><span class="chip">7 días</span></div>';
export const pie = '<div class="form-acciones"><button class="sec" data-clic="cerrarModal">Cerrar</button></div>';

export function vistaCopias(copias) {
  const cuerpo = copias.length ? '<ul class="copias">' + copias.map(filaCopia).join('') + '</ul>' : '<p class="mut">Aún no hay copias.</p>';
  return cabecera + '<p class="mut">Se guarda una copia automática cada día.</p>' + cuerpo + pie;
}

export function vistaConfirmacion(copia, actuales) {
  return '<div class="confirmar-cab"><span class="confirmar-icono">' + icono('alerta') + '</span><h2>¿Restaurar esta copia?</h2></div>' +
    '<p>Se <b>sobrescribirán los datos actuales</b> (' + actuales + ' préstamos) con los de la copia del ' + fechaHora(copia.creado) + ' (' + copia.prestamos + ' préstamos).</p>' +
    '<p class="mut">Antes se guardará una copia de los datos actuales para que puedas deshacerlo.</p>' +
    '<div class="form-acciones"><button class="sec" data-clic="abrirRespaldos">Cancelar</button>' +
    '<button class="peligro" data-clic="confirmarRestauracion:' + esc(copia.id) + '">' + icono('restaurar') + ' Restaurar</button></div>';
}
