import { curva, duracion, terminarAnimaciones } from '../base/movimiento.js';

const HOJA = '(max-width: 599px)';
const INICIO = 4;
const UMBRAL = 0.3;
const VELOCIDAD = 0.5;
const DESPLAZAMIENTO_MINIMO = 24;
const VENTANA_MUESTRA = 80;
const PAUSA = 100;

export function activarArrastreHoja(caja, modal, alCerrar) {
  if (!caja || caja.classList.contains('confirmar')) return;
  const velo = modal.querySelector('.modal-velo');
  let gesto = null;
  let ciclo = 0;
  let cuadro = 0;
  let pendiente = 0;
  let alto = 0;

  const posicionar = (desplazamiento) => {
    caja.style.transform = 'translateY(' + desplazamiento + 'px)';
    if (velo) velo.style.opacity = String(1 - Math.min(1, desplazamiento / alto));
  };

  const programar = (desplazamiento) => {
    pendiente = desplazamiento;
    if (cuadro) return;
    cuadro = requestAnimationFrame(() => {
      cuadro = 0;
      posicionar(pendiente);
    });
  };

  const deslizar = (destino, opacidad, tiempo, nombreCurva, alTerminar) => {
    const ms = duracion(tiempo);
    const transicion = ms ? ms + 'ms ' + curva(nombreCurva) : '';
    caja.style.transition = ms ? 'transform ' + transicion : 'none';
    if (velo) velo.style.transition = ms ? 'opacity ' + transicion : 'none';
    caja.style.transform = destino;
    if (velo) velo.style.opacity = opacidad;
    terminarAnimaciones(modal).then(alTerminar);
  };

  const restaurar = () => {
    if (gesto || !caja.isConnected) return;
    caja.style.transition = '';
    caja.style.transform = '';
    if (!velo) return;
    velo.style.transition = '';
    velo.style.opacity = '';
  };

  const rebotar = () => {
    const actual = ++ciclo;
    deslizar('translateY(0)', '1', '--t-espacial', '--suave', () => {
      if (actual === ciclo) restaurar();
    });
  };

  const descartar = () => {
    const actual = ++ciclo;
    deslizar('translateY(100%)', '0', '--t-salida', '--salida', () => {
      if (actual === ciclo && caja.isConnected) alCerrar();
    });
  };

  const disponible = () => window.matchMedia(HOJA).matches && !modal.classList.contains('saliendo');

  const iniciar = (y, t, asa) => {
    ciclo++;
    const punto = { y, t };
    gesto = { y, asa, activo: false, descartado: false, base: 0, origen: 0, desplazamiento: 0, muestra: punto, ultimo: punto };
  };

  const mover = (y, t, impedir) => {
    if (!gesto || gesto.descartado) return;
    const delta = y - gesto.y;
    if (!gesto.activo) {
      if (Math.abs(delta) < INICIO) return;
      if (delta < 0 || !(gesto.asa || caja.scrollTop <= 0)) {
        gesto.descartado = true;
        return;
      }
      gesto.activo = true;
      gesto.base = delta;
      gesto.origen = new DOMMatrixReadOnly(getComputedStyle(caja).transform).m42;
      alto = caja.offsetHeight;
      caja.classList.add('sin-entrada', 'arrastrando');
      caja.style.transition = 'none';
      caja.style.transform = 'translateY(' + gesto.origen + 'px)';
      if (velo) velo.style.transition = 'none';
    }
    impedir();
    if (t - gesto.muestra.t > VENTANA_MUESTRA) gesto.muestra = gesto.ultimo;
    gesto.ultimo = { y, t };
    gesto.desplazamiento = Math.max(0, gesto.origen + delta - gesto.base);
    programar(gesto.desplazamiento);
  };

  const terminar = (t, cancelado, impedir) => {
    if (!gesto) return;
    const actual = gesto;
    gesto = null;
    if (!actual.activo) return;
    impedir();
    if (cuadro) {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    }
    posicionar(actual.desplazamiento);
    caja.classList.remove('arrastrando');
    const intervalo = actual.ultimo.t - actual.muestra.t;
    const pausado = t - actual.ultimo.t > PAUSA;
    const velocidad = pausado || intervalo <= 0 ? 0 : (actual.ultimo.y - actual.muestra.y) / intervalo;
    const cerrar = !cancelado && (
      actual.desplazamiento > alto * UMBRAL ||
      (velocidad > VELOCIDAD && actual.desplazamiento > DESPLAZAMIENTO_MINIMO)
    );
    if (cerrar) descartar();
    else rebotar();
  };

  const suprimirClic = () => {
    const bloquear = (e) => e.stopPropagation();
    caja.addEventListener('click', bloquear, true);
    setTimeout(() => caja.removeEventListener('click', bloquear, true), 50);
  };

  caja.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) {
      terminar(e.timeStamp, true, () => {});
      return;
    }
    if (!disponible()) {
      gesto = null;
      return;
    }
    iniciar(e.touches[0].clientY, e.timeStamp, Boolean(e.target.closest('.hoja-asa')));
  }, { passive: true });

  caja.addEventListener('touchmove', (e) => {
    if (!gesto || !e.touches.length) return;
    mover(e.touches[0].clientY, e.timeStamp, () => {
      if (e.cancelable) e.preventDefault();
    });
  }, { passive: false });

  const alSoltar = (e) => terminar(e.timeStamp, e.type === 'touchcancel', () => {
    if (e.cancelable) e.preventDefault();
  });
  caja.addEventListener('touchend', alSoltar);
  caja.addEventListener('touchcancel', alSoltar);

  const asa = caja.querySelector('.hoja-asa');
  if (!asa) return;

  asa.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !disponible()) return;
    asa.setPointerCapture(e.pointerId);
    iniciar(e.clientY, e.timeStamp, true);
  });

  asa.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !gesto || !asa.hasPointerCapture(e.pointerId)) return;
    mover(e.clientY, e.timeStamp, () => e.preventDefault());
  });

  const alSoltarPuntero = (e) => {
    if (e.pointerType !== 'mouse' || !gesto) return;
    const arrastrado = gesto.activo;
    terminar(e.timeStamp, e.type === 'pointercancel', () => {});
    if (arrastrado) suprimirClic();
  };
  asa.addEventListener('pointerup', alSoltarPuntero);
  asa.addEventListener('pointercancel', alSoltarPuntero);
}
