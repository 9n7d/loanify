import { estado } from '../../core/estado.js';
import { fdate, hoy } from '../../utils/fechas.js';
import { renderCliente } from '../vistas/cliente.js';
import { renderDetalle } from '../vistas/detalle.js';
import { $ } from '../base/dom.js';
import { renderCartera, renderCobrosHoy, renderResumenDia } from '../vistas/resumen.js';
import { vistaClientes } from '../vistas/tarjetas.js';

export function render() {
  $('hoy').textContent = fdate(hoy());
  if (!estado.sesion) return;
  if (estado.sesion.rol === 'deudor') return renderCliente();
  renderCartera();
  renderCobrosHoy();
  $('lista').innerHTML = vistaClientes();
  renderResumenDia();
  renderDetalle();
}
