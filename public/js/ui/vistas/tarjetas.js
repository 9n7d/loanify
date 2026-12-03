import { etiquetaPlan } from '../../config/modalidades.js';
import { etapaPrevia } from '../../core/cadena.js';
import { money } from '../../core/divisas.js';
import { estado } from '../../core/estado.js';
import { debeAHoy, enMora } from '../../core/mora.js';
import { abonado, cerrado, esActivo, saldo, sumaRecargos } from '../../core/saldos.js';
import { esc, r2 } from '../../utils/formato.js';
import { $, icono } from '../base/dom.js';

function chipEstado(l) {
  if (l.estado === 'refinanciado') return '<span class="chip">Refinanciado</span>';
  if (l.estado === 'encadenado') return '<span class="chip">Encadenado</span>';
  if (saldo(l) <= 0) return '<span class="chip ok">Liquidado</span>';
  if (enMora(l)) return '<span class="chip bad">En mora</span>';
  if (debeAHoy(l) > 0) return '<span class="chip warn">Con atraso</span>';
  return '<span class="chip ok">Al día</span>';
}

export function tarjetaPrestamo(l, admin) {
  const total = r2(l.total + sumaRecargos(l));
  const pct = Math.min(100, Math.round(abonado(l) / total * 100));
  const clic = admin ? ' role="button" tabindex="0" data-clic="seleccionar:' + l.id + '" data-enter="seleccionar:' + l.id + '"' : '';
  return '<article class="prestamo-card' + (admin && l.id === estado.selId ? ' sel' : '') + '"' + clic + '>' +
    '<div class="tarjeta-cab"><b>' + esc(l.nombre) + '</b>' + chipEstado(l) + '</div>' +
    '<div class="monto-total">' + money(total) + '</div>' +
    '<div class="tarjeta-sub"><span class="mut">' + etiquetaPlan(l.modo, l.cuotas) + '</span>' +
    (l.moraTotal ? '<span class="chip mora">Mora + ' + money(l.moraTotal) + '</span>' : '') + '</div>' +
    '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
    '<div class="tarjeta-pie"><span class="mut">Pagado ' + money(abonado(l)) + '</span><b>' + (cerrado(l) ? '—' : 'Saldo ' + money(saldo(l))) + '</b>' +
    (admin ? '<button class="del" title="Eliminar préstamo" data-clic="borrarPrestamo:' + l.id + '">' + icono('borrar') + '</button>' : '') + '</div></article>';
}

function filaPrestamo(l) {
  const total = r2(l.total + sumaRecargos(l));
  const pct = Math.min(100, Math.round(abonado(l) / total * 100));
  const accion = ' role="button" tabindex="0" data-clic="seleccionar:' + l.id + '" data-enter="seleccionar:' + l.id + '"';
  return '<div class="fila' + (l.id === estado.selId ? ' sel' : '') + '"' + accion + '>' +
    '<div class="fila-texto"><b>' + money(total) + '</b><span class="mut">' + etiquetaPlan(l.modo, l.cuotas) + ' · pagado ' + money(abonado(l)) +
    (l.moraTotal ? ' · mora ' + money(l.moraTotal) : '') + '</span></div>' +
    '<div class="fila-fin"><b>' + (cerrado(l) ? '—' : money(saldo(l))) + '</b>' + chipEstado(l) + '</div>' +
    '<button class="icono-btn" title="Eliminar préstamo" aria-label="Eliminar préstamo" data-clic="borrarPrestamo:' + l.id + '">' + icono('borrar') + '</button>' +
    '<div class="bar"><i style="width:' + pct + '%"></i></div></div>';
}

function grupoCliente(lista) {
  const activos = lista.filter(esActivo);
  const clave = String(lista[0].codigo);
  const abierto = estado.gruposAbiertos.includes(clave);
  const saldoTotal = r2(activos.reduce((a, l) => a + saldo(l), 0));
  const moras = activos.filter((l) => enMora(l)).length;
  const accion = 'data-clic="alternarGrupo:' + esc(clave) + '" data-enter="alternarGrupo:' + esc(clave) + '"';
  return '<section class="grupo' + (abierto ? ' abierto' : '') + '" data-grupo="' + esc(clave) + '">' +
    '<div class="grupo-cab" role="button" tabindex="0" aria-expanded="' + abierto + '" ' + accion + '>' +
    '<span class="avatar">' + esc(lista[0].nombre.charAt(0).toUpperCase()) + '</span>' +
    '<div class="grupo-info"><b>' + esc(lista[0].nombre) + '</b><span class="mut">' + activos.length + ' préstamos · saldo ' + money(saldoTotal) + '</span></div>' +
    (moras ? '<span class="chip bad">' + moras + ' en mora</span>' : '') +
    '<span class="flecha">' + icono('expandir') + '</span></div>' +
    '<div class="grupo-cuerpo"><div class="grupo-lista">' + lista.map((l) => filaPrestamo(l)).join('') + '</div></div></section>';
}

export function vistaClientes() {
  const visibles = estado.loans.filter((l) => !etapaPrevia(l));
  if (!visibles.length) return '<span class="mut">Sin préstamos.</span>';
  const porDeudor = new Map();
  visibles.forEach((l) => porDeudor.set(l.codigo, [...(porDeudor.get(l.codigo) || []), l]));
  const individuales = [];
  const agrupados = [];
  porDeudor.forEach((lista) => {
    if (lista.filter(esActivo).length >= 2) agrupados.push(grupoCliente(lista));
    else lista.forEach((l) => individuales.push(tarjetaPrestamo(l, true)));
  });
  return (individuales.length ? '<div class="tarjetas">' + individuales.join('') + '</div>' : '') +
    (agrupados.length ? '<div class="grupos">' + agrupados.join('') + '</div>' : '');
}

export function alternarGrupo(codigo) {
  const clave = String(codigo);
  const abierto = !estado.gruposAbiertos.includes(clave);
  estado.gruposAbiertos = abierto ? [...estado.gruposAbiertos, clave] : estado.gruposAbiertos.filter((c) => c !== clave);
  const grupo = [...$('lista').querySelectorAll('.grupo')].find((g) => g.dataset.grupo === clave);
  if (!grupo) return;
  grupo.classList.toggle('abierto', abierto);
  grupo.querySelector('.grupo-cab').setAttribute('aria-expanded', String(abierto));
}
