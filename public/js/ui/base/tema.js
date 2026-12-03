import { TEMA_PERSONALIZADO } from '../../config/temas.js';
import { estado } from '../../core/estado.js';
import { suspenderTransiciones } from './movimiento.js';
import { VARIABLES_TEMA, esHex, paletaDesdeHex } from '../../utils/color.js';

export function modoEfectivo() {
  if (estado.config.modo !== 'auto') return estado.config.modo;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
}

export function aplicarTema() {
  suspenderTransiciones();
  const raiz = document.documentElement;
  raiz.dataset.tema = estado.config.tema;
  raiz.dataset.modo = modoEfectivo();
  const paleta = estado.config.tema === TEMA_PERSONALIZADO && esHex(estado.config.color) ? paletaDesdeHex(estado.config.color, raiz.dataset.modo) : {};
  VARIABLES_TEMA.forEach((variable) => {
    if (paleta[variable]) raiz.style.setProperty(variable, paleta[variable]);
    else raiz.style.removeProperty(variable);
  });
}
