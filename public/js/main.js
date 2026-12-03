import { importarDatos } from './modules/datos.js';
import { iniciarSesion, restaurarSesion } from './modules/sesion.js';
import { registrarEventos } from './app/eventos.js';
import { cargarConfig } from './servicios/preferencias.js';
import { mostrarAcceso } from './ui/vistas/acceso.js';
import { renderConfig } from './ui/vistas/ajustes.js';
import { $ } from './ui/base/dom.js';
import { actualizarEtiquetas, ajustaModo, camposPlanNuevo } from './ui/vistas/formularios.js';
import { sincronizarSelectorTema } from './ui/componentes/selector-tema.js';
import { aplicarTema } from './ui/base/tema.js';
import { formatoNombre } from './utils/formato.js';

async function iniciar() {
  cargarConfig();
  aplicarTema();
  actualizarEtiquetas();
  renderConfig();
  $('planN').innerHTML = camposPlanNuevo();
  $('nombre').addEventListener('blur', () => { $('nombre').value = formatoNombre($('nombre').value); });
  $('archivo').addEventListener('change', importarDatos);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    aplicarTema();
    sincronizarSelectorTema();
  });
  ajustaModo('n');
  const previa = await restaurarSesion();
  if (previa) await iniciarSesion(previa);
  else mostrarAcceso();
}

registrarEventos();
iniciar();
