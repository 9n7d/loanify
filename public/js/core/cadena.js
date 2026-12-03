import { find } from './prestamos.js';

const MAX_ETAPAS = 50;

export const anterior = (l) => (l.encadenadoDe ? find(l.encadenadoDe) : null);

export const siguiente = (l) => (l.encadenadoEn ? find(l.encadenadoEn) : null);

export function cadena(l) {
  const atras = [];
  for (let p = anterior(l); p && atras.length < MAX_ETAPAS; p = anterior(p)) atras.unshift(p);
  const adelante = [];
  for (let n = siguiente(l); n && adelante.length < MAX_ETAPAS; n = siguiente(n)) adelante.push(n);
  return [...atras, l, ...adelante];
}

export const etapaPrevia = (l) => l.estado === 'encadenado' && Boolean(siguiente(l));

export function pagosCadena(l) {
  const etapas = cadena(l);
  const previos = etapas.slice(0, etapas.indexOf(l)).flatMap((e) => e.pagos.map((p) => ({ ...p, previo: true })));
  return [...previos, ...l.pagos].sort((a, b) => (a.fecha === b.fecha ? a.id - b.id : a.fecha < b.fecha ? -1 : 1));
}
