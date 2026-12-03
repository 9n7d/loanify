import { estado } from '../../core/estado.js';
import { credencialRecordada, olvidarCredencial } from '../../servicios/credenciales.js';
import { campoTexto } from '../componentes/campos.js';
import { $ } from '../base/dom.js';
import { sinMovimiento, terminarAnimaciones } from '../base/movimiento.js';
import { selectorTema, sincronizarSelectorTema } from '../componentes/selector-tema.js';

async function precargarCredencial(rol) {
  if (rol !== 'deudor') return;
  const guardada = await credencialRecordada(rol);
  const campo = $('dCodigo');
  if (!guardada || estado.pestanaAcceso !== rol || !campo || campo.value) return;
  campo.value = guardada;
  $('recordar').checked = true;
}

let salida = 0;

const ROLES = [['admin', 'Prestamista'], ['deudor', 'Deudor']];

const segmento = ([rol, titulo], activo) =>
  '<button type="button" class="' + (rol === activo ? 'activo' : '') + '" aria-pressed="' + (rol === activo) + '" data-rol="' + rol + '" data-clic="cambiarPestana:' + rol + '">' + titulo + '</button>';

const camposAcceso = (rol) => {
  const admin = rol === 'admin';
  return (admin
    ? campoTexto({ id: 'aClave', etiqueta: 'Clave', tipo: 'password', extra: { maxlength: 200, autocomplete: 'current-password', spellcheck: 'false', 'data-enter': 'entrar' } })
    : campoTexto({ id: 'dCodigo', etiqueta: 'Código de acceso', extra: { maxlength: 12, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'data-enter': 'entrar' } })) +
    '<div><label class="chk"><input type="checkbox" id="recordar">' + (admin ? ' Mantener sesión 30 días' : ' Recordar en este dispositivo') + '</label></div>';
};

function renderAcceso() {
  const rol = estado.pestanaAcceso;
  if (rol === 'admin') olvidarCredencial('admin');
  $('acceso').innerHTML = '<div class="acceso-caja"><h1>Login</h1>' +
    '<div class="segmentos" role="group" aria-label="Tipo de acceso" data-activo="' + rol + '"><span class="segmentos-indicador" aria-hidden="true"></span>' +
    ROLES.map((r) => segmento(r, rol)).join('') + '</div>' +
    '<div class="acceso-campos" id="accesoCampos">' + camposAcceso(rol) + '</div>' +
    '<div class="bad" id="accesoError" role="alert"></div><button id="botonEntrar" data-clic="entrar">Entrar</button></div>' + selectorTema();
  sincronizarSelectorTema();
  precargarCredencial(rol);
}

export function cambiarRolAcceso(rol) {
  const segmentos = document.querySelector('#acceso .segmentos');
  const campos = $('accesoCampos');
  if (!segmentos || !campos || segmentos.dataset.activo === rol) return;
  const haciaDerecha = ROLES.findIndex(([id]) => id === rol) > ROLES.findIndex(([id]) => id === segmentos.dataset.activo);
  segmentos.dataset.activo = rol;
  segmentos.querySelectorAll('button').forEach((boton) => {
    const activo = boton.dataset.rol === rol;
    boton.classList.toggle('activo', activo);
    boton.setAttribute('aria-pressed', String(activo));
  });
  if (rol === 'admin') olvidarCredencial('admin');
  const nuevos = document.createElement('div');
  nuevos.id = 'accesoCampos';
  nuevos.className = 'acceso-campos cambia ' + (haciaDerecha ? 'desde-derecha' : 'desde-izquierda');
  nuevos.innerHTML = camposAcceso(rol);
  campos.replaceWith(nuevos);
  errorAcceso('');
  precargarCredencial(rol);
}

export function mostrarAcceso() {
  const acceso = $('acceso');
  salida++;
  acceso.classList.remove('saliendo');
  estado.pestanaAcceso = 'admin';
  renderAcceso();
  acceso.hidden = false;
}

export function ocultarAcceso() {
  const acceso = $('acceso');
  if (acceso.hidden) return;
  if (sinMovimiento()) {
    acceso.hidden = true;
    return;
  }
  const actual = ++salida;
  acceso.classList.add('saliendo');
  terminarAnimaciones(acceso).then(() => {
    if (actual !== salida) return;
    acceso.hidden = true;
    acceso.classList.remove('saliendo');
  });
}

export function limpiarClave() {
  const campo = $('aClave');
  if (campo) campo.value = '';
}

export function errorAcceso(texto) {
  $('accesoError').textContent = texto;
}

export function marcarOcupado(ocupado) {
  const boton = $('botonEntrar');
  if (!boton) return;
  boton.disabled = ocupado;
  boton.textContent = ocupado ? 'Entrando…' : 'Entrar';
}
