const aMilisegundos = (valor) => {
  const numero = parseFloat(valor);
  if (Number.isNaN(numero)) return 0;
  return /ms\s*$/.test(valor) ? numero : numero * 1000;
};

const leer = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();

export const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const duracion = (nombre) => (sinMovimiento() ? 0 : aMilisegundos(leer(nombre)));

export const curva = (nombre) => leer(nombre) || 'ease';

export const terminarAnimaciones = (raiz) =>
  Promise.allSettled(raiz.getAnimations({ subtree: true }).map((animacion) => animacion.finished));

export function animar(elemento, fotogramas, tiempo = '--t-media', nombreCurva = '--suave') {
  const ms = duracion(tiempo);
  if (!ms || !elemento.animate) return null;
  return elemento.animate(fotogramas, { duration: ms, easing: curva(nombreCurva) });
}

export function suspenderTransiciones() {
  const raiz = document.documentElement;
  raiz.classList.add('sin-transiciones');
  requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.remove('sin-transiciones')));
}
