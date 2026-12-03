import { estado } from '../core/estado.js';
import { api } from '../servicios/api.js';
import { normalizarCodigo, olvidarCredencial, recordarCredencial, sesionDesdeRespuesta, validarEntrada } from '../servicios/credenciales.js';
import { cargarDatos } from '../servicios/sincronizacion.js';
import { cambiarRolAcceso, errorAcceso, limpiarClave, marcarOcupado, mostrarAcceso, ocultarAcceso } from '../ui/vistas/acceso.js';
import { $, aviso } from '../ui/base/dom.js';
import { cerrarModal } from '../ui/componentes/modal.js';
import { irA } from '../ui/layout/navegacion.js';
import { render } from '../ui/layout/render.js';

const VISTAS_PANEL = ['hoyCards', 'cobrosHoy', 'pagosHoy', 'stats', 'lista', 'detalle', 'cuentaCliente'];
let entrando = false;
let cierre;

export async function restaurarSesion() {
  try {
    return sesionDesdeRespuesta(await api.sesion());
  } catch (e) {
    return null;
  }
}

export function cambiarPestana(pestana) {
  if (pestana === estado.pestanaAcceso) return;
  estado.pestanaAcceso = pestana;
  cambiarRolAcceso(pestana);
}

async function pedirSesion(rol, cuerpo) {
  const sesion = sesionDesdeRespuesta(await api.login(cuerpo));
  if (!sesion || sesion.rol !== rol) throw Object.assign(new Error('Respuesta de acceso inválida'), { status: 502 });
  return sesion;
}

function programarCierre(exp) {
  clearTimeout(cierre);
  const espera = exp * 1000 - Date.now();
  if (espera <= 0 || espera >= 2 ** 31) return;
  cierre = setTimeout(() => {
    aviso('Sesión expirada.');
    salir();
  }, espera);
}

export async function iniciarSesion(s) {
  if (!s) return salir();
  estado.sesion = s;
  document.body.dataset.rol = s.rol;
  programarCierre(s.exp);
  try {
    await cargarDatos();
  } catch (e) {
    return salir();
  }
  ocultarAcceso();
  render();
  irA(s.rol === 'deudor' ? 'cliente' : estado.loans.length ? 'resumen' : 'nuevo');
}

export async function entrar() {
  if (entrando) return;
  const rol = estado.pestanaAcceso;
  const valor = rol === 'admin' ? $('aClave').value : normalizarCodigo($('dCodigo').value);
  const recordar = $('recordar').checked;
  const problema = validarEntrada(rol, valor);
  errorAcceso(problema);
  if (problema) return;
  entrando = true;
  marcarOcupado(true);
  try {
    const cuerpo = rol === 'admin' ? { tipo: 'admin', clave: valor, recordar } : { tipo: 'deudor', codigo: valor };
    const sesion = await pedirSesion(rol, cuerpo);
    limpiarClave();
    if (rol === 'deudor' && recordar) {
      if (!(await recordarCredencial(rol, valor))) aviso('No se pudo guardar la credencial en este navegador.');
    } else {
      olvidarCredencial(rol);
    }
    await iniciarSesion(sesion);
  } catch (e) {
    if (e.status === 401) olvidarCredencial(rol);
    errorAcceso(e.status ? e.message : 'Sin conexión');
  } finally {
    entrando = false;
    marcarOcupado(false);
  }
}

export function salir() {
  clearTimeout(cierre);
  api.salir().catch(() => {});
  cerrarModal();
  Object.assign(estado, { sesion: null, selId: null, refAbierto: false, editAbierto: false, loans: [], version: 0, sucio: false });
  delete document.body.dataset.rol;
  VISTAS_PANEL.forEach((id) => { $(id).innerHTML = ''; });
  mostrarAcceso();
}
