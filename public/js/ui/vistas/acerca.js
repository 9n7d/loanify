import { APP } from '../../config/constantes.js';
import { copiarTexto } from '../../servicios/portapapeles.js';
import { esc } from '../../utils/formato.js';
import { icono } from '../base/dom.js';
import { mostrarModal } from '../componentes/modal.js';

export function copiarCorreo() {
  copiarTexto(APP.correo, 'Correo copiado.');
}

export function abrirAcerca() {
  const enlace = (titulo, url, icon) => '<a class="enlace-btn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + icono(icon) + '<span>' + esc(titulo) + '</span></a>';
  const autor = APP.autor ? '<p class="mut">Creado por <b>' + esc(APP.autor) + '</b></p>' : '';
  const correo = APP.correo
    ? '<div class="acerca-correo">' + icono('correo') + '<a href="mailto:' + esc(APP.correo) + '">' + esc(APP.correo) + '</a>' +
      '<button class="icono-btn" title="Copiar correo" aria-label="Copiar correo" data-clic="copiarCorreo">' + icono('copiar') + '</button></div>'
    : '';
  mostrarModal('acerca',
    '<div class="acerca-cab"><span class="acerca-logo"><img src="/icons/favicon.svg" alt=""></span><div><h2>' + esc(APP.nombre) + '</h2><span class="chip">' + esc(APP.version) + '</span>' + (APP.release ? ' <span class="chip">' + esc(APP.release) + '</span>' : '') + '</div></div>' +
    autor +
    '<div class="acerca-enlaces">' + enlace('Sitio web', APP.web, 'web') + enlace('GitHub', APP.github, 'github') + '</div>' +
    correo +
    '<div class="form-acciones"><button class="sec" data-clic="cerrarModal">Cerrar</button></div>');
}
