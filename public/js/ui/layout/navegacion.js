import { TITULOS } from '../../config/constantes.js';
import { estado } from '../../core/estado.js';
import { cerrarDesplegables, cerrarInfoMoneda } from '../vistas/ajustes.js';
import { $ } from '../base/dom.js';
import { animar } from '../base/movimiento.js';

const INICIO_DOCK = 80;
const UMBRAL_DOCK = 8;

export function irA(nueva) {
  cerrarInfoMoneda();
  cerrarDesplegables();
  if (estado.sesion && estado.sesion.rol === 'deudor' && nueva !== 'config') nueva = 'cliente';
  document.querySelectorAll('.vista').forEach((v) => { v.hidden = v.id !== 'vista-' + nueva; });
  document.querySelectorAll('.dock-item').forEach((b) => {
    const activo = b.dataset.vista === nueva;
    b.classList.toggle('activo', activo);
    b.setAttribute('aria-current', activo ? 'page' : 'false');
  });
  const titulo = $('titulo');
  if (titulo.textContent !== TITULOS[nueva]) {
    titulo.textContent = TITULOS[nueva];
    animar(titulo, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], '--t-media', '--entrada');
  }
  window.scrollTo(0, 0);
}

export function vigilarDesplazamiento() {
  let anterior = window.scrollY;
  let cuadro = 0;
  const evaluar = () => {
    cuadro = 0;
    const y = Math.max(0, window.scrollY);
    if (y <= INICIO_DOCK) {
      document.body.classList.remove('dock-oculto');
      anterior = y;
      return;
    }
    const delta = y - anterior;
    if (Math.abs(delta) < UMBRAL_DOCK) return;
    document.body.classList.toggle('dock-oculto', delta > 0);
    anterior = y;
  };
  window.addEventListener('scroll', () => {
    if (!cuadro) cuadro = requestAnimationFrame(evaluar);
  }, { passive: true });
}
