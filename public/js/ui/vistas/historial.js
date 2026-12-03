import { pagosCadena } from '../../core/cadena.js';
import { describirCobertura, distribuirPagos } from '../../core/calendario.js';
import { money } from '../../core/divisas.js';
import { estado } from '../../core/estado.js';
import { sumaRecargos } from '../../core/saldos.js';
import { fcorta } from '../../utils/fechas.js';
import { esc, r2 } from '../../utils/formato.js';
import { $, icono } from '../base/dom.js';

export function listaHistorial(l, soloLectura) {
  const { cubre } = distribuirPagos(l);
  let corrido = r2(l.total + sumaRecargos(l));
  const items = pagosCadena(l).map((p) => {
    corrido = r2(corrido - p.monto);
    const cobertura = p.previo ? 'etapa anterior' : describirCobertura(cubre[p.id] || []);
    return '<li' + (p.previo ? ' class="previo"' : '') + ' title="' + cobertura + '"><span class="mut">' + fcorta(p.fecha) + '</span><b>' + money(p.monto) + '</b><span class="nota">' +
      (esc(p.nota) || cobertura) + '</span><span class="mut saldo">saldo ' + money(corrido) + '</span>' +
      (soloLectura || p.previo ? '' : '<button class="del" title="Quitar pago" data-clic="borrarPago:' + p.id + '">' + icono('cerrar') + '</button>') + '</li>';
  }).reverse();
  return items.length ? '<ul class="historial">' + items.join('') + '</ul>' : '<span class="mut">Sin pagos.</span>';
}

export function vistaHistorial(l, soloLectura) {
  const cabecera = '<button class="toggle" id="toggleHistorial" aria-expanded="' + estado.historialAbierto + '" data-clic="alternarHistorial">' +
    '<span>Historial (' + pagosCadena(l).length + ')</span><span id="flechaHistorial" class="flecha' + (estado.historialAbierto ? ' arriba' : '') + '">' + icono('expandir') + '</span></button>';
  return cabecera + '<div id="cuerpoHistorial"' + (estado.historialAbierto ? '' : ' hidden') + '>' + listaHistorial(l, soloLectura) + '</div>';
}

export function alternarHistorial() {
  estado.historialAbierto = !estado.historialAbierto;
  $('cuerpoHistorial').hidden = !estado.historialAbierto;
  $('flechaHistorial').classList.toggle('arriba', estado.historialAbierto);
  $('toggleHistorial').setAttribute('aria-expanded', String(estado.historialAbierto));
}
