import { APP } from '../../config/constantes.js';
import { estado } from '../../core/estado.js';
import { salir } from '../../modules/sesion.js';
import { esc } from '../../utils/formato.js';
import { icono } from '../base/dom.js';
import { cerrarModal, mostrarModal } from '../componentes/modal.js';
import { irA } from '../layout/navegacion.js';

const ROLES = { admin: 'Prestamista', deudor: 'Deudor' };

export function abrirUsuario() {
  const sesion = estado.sesion;
  const rol = sesion ? ROLES[sesion.rol] : '';
  const detalle = sesion && sesion.codigo ? '<div class="usuario-rol mut">Código ' + esc(sesion.codigo) + '</div>' : '';
  mostrarModal('usuario-menu',
    '<div class="usuario-cab">' +
      '<span class="usuario-avatar">' + icono('cuenta') + '</span>' +
      '<div><div class="usuario-nombre">' + rol + '</div>' + detalle + '</div>' +
    '</div>' +
    '<button class="usuario-opcion" type="button" data-clic="ajustesUsuario">' + icono('settings') + '<span>Ajustes</span></button>' +
    '<button class="usuario-opcion" type="button" data-clic="abrirAcerca">' + icono('info') + '<span>Acerca de</span></button>' +
    '<button class="usuario-opcion" type="button" data-clic="salirUsuario">' + icono('salir') + '<span>Cerrar sesión</span></button>' +
    '<footer class="usuario-pie"><strong>' + esc(APP.nombre) + ' ' + esc(APP.version) + '</strong></footer>');
}

export function ajustesUsuario() {
  cerrarModal();
  irA('config');
}

export function salirUsuario() {
  salir();
}
