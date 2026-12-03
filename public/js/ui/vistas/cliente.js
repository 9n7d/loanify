import { etapaPrevia, pagosCadena } from '../../core/cadena.js';
import { estado } from '../../core/estado.js';
import { cerrado } from '../../core/saldos.js';
import { esc } from '../../utils/formato.js';
import { vistaCadena } from './cadena.js';
import { vistaCalendario } from './calendario.js';
import { botonesComprobante } from '../componentes/comprobante.js';
import { $ } from '../base/dom.js';
import { listaHistorial } from './historial.js';
import { tarjetaPrestamo } from './tarjetas.js';

export function renderCliente() {
  const propios = estado.loans.filter((l) => l.codigo === estado.sesion.codigo && !etapaPrevia(l));
  const nombre = propios.length ? propios[0].nombre : '';
  $('cuentaCliente').innerHTML = '<h2 class="saludo">Hola, ' + esc(nombre) + '</h2>' + propios.map((l) =>
    '<section>' + tarjetaPrestamo(l, false) + '<div class="acciones fin">' + botonesComprobante(l) + '</div>' + vistaCadena(l, false) +
    (cerrado(l) ? '' : vistaCalendario(l)) + '<h2>Historial (' + pagosCadena(l).length + ')</h2>' + listaHistorial(l, true) + '</section>').join('');
}
