import { MONEDA_DEFECTO } from '../config/monedas.js';
import { TEMAS, TEMA_PERSONALIZADO } from '../config/temas.js';
import { monedaValida } from '../core/divisas.js';
import { esAdmin, estado } from '../core/estado.js';
import { api } from '../servicios/api.js';
import { guardarConfig } from '../servicios/preferencias.js';
import { cerrarDesplegables, renderConfig } from '../ui/vistas/ajustes.js';
import { $, aviso } from '../ui/base/dom.js';
import { actualizarEtiquetas, previews } from '../ui/vistas/formularios.js';
import { render } from '../ui/layout/render.js';
import { aplicarTema } from '../ui/base/tema.js';
import { esHex, normalizarHex } from '../utils/color.js';
import { salir } from './sesion.js';

let secuencia = 0;

export function elegirTema(id) {
  const tema = TEMAS.find((t) => t.id === id);
  if (!tema) return;
  estado.config.tema = id;
  estado.config.color = tema.colorHex;
  guardarConfig();
  aplicarTema();
  renderConfig();
}

export function elegirModo(modo) {
  if (!['auto', 'claro', 'oscuro'].includes(modo)) return;
  cerrarDesplegables();
  estado.config.modo = modo;
  guardarConfig();
  aplicarTema();
  renderConfig();
}

export function elegirColor() {
  const campo = $('hexTema');
  const hex = campo.value.replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase();
  if (campo.value !== hex) campo.value = hex;
  if (!esHex(hex)) return;
  estado.config.color = hex;
  estado.config.tema = TEMA_PERSONALIZADO;
  guardarConfig();
  aplicarTema();
  renderConfig();
}

export function confirmarColor() {
  const campo = $('hexTema');
  const hex = normalizarHex(campo.value);
  if (hex) {
    campo.value = hex;
    elegirColor();
  } else campo.value = estado.config.color;
}

export function aplicarMoneda(id) {
  estado.config.moneda = monedaValida(id) ? id : MONEDA_DEFECTO;
  guardarConfig();
  actualizarEtiquetas();
  renderConfig();
  previews();
}

export function aplicarMonedaRemota(respuesta) {
  if (respuesta && monedaValida(respuesta.moneda)) aplicarMoneda(respuesta.moneda);
}

export async function elegirMoneda(id) {
  if (!esAdmin()) return;
  cerrarDesplegables();
  if (!monedaValida(id) || id === estado.config.moneda) return;
  const previa = estado.config.moneda;
  const turno = ++secuencia;
  aplicarMoneda(id);
  render();
  try {
    await api.guardarConfig({ moneda: id });
    if (turno === secuencia) aviso('Moneda actualizada.');
  } catch (e) {
    if (e.status === 401) {
      aviso('Sesión expirada.');
      return salir();
    }
    if (turno !== secuencia) return;
    aplicarMoneda(previa);
    render();
    aviso('No se pudo guardar la moneda.');
  }
}
