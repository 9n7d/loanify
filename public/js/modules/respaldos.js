import { esAdmin, estado } from '../core/estado.js';
import { api } from '../servicios/api.js';
import { descargarArchivo } from '../servicios/descargas.js';
import { recargar } from '../servicios/sincronizacion.js';
import { $, aviso } from '../ui/base/dom.js';
import { cerrarModal, mostrarModal } from '../ui/componentes/modal.js';
import { cabecera, pie, vistaConfirmacion, vistaCopias } from '../ui/vistas/respaldos.js';
import { esc } from '../utils/formato.js';

let copias = [];

export async function abrirRespaldos() {
  if (!esAdmin()) return;
  mostrarModal('respaldos', cabecera + '<p class="mut">Cargando…</p>' + pie);
  try {
    copias = (await api.respaldos()).respaldos;
    if ($('modal').hidden) return;
    mostrarModal('respaldos', vistaCopias(copias));
  } catch (e) {
    mostrarModal('respaldos', cabecera + '<p class="bad">' + esc(e.message) + '</p>' + pie);
  }
}

export async function descargarRespaldo(id) {
  if (!esAdmin()) return;
  try {
    const copia = await api.respaldo(id);
    const contenido = JSON.stringify({ version: 1, respaldo: id, exportado: new Date().toISOString(), prestamos: copia.prestamos }, null, 2);
    descargarArchivo('respaldo-' + id + '.json', contenido, 'application/json');
  } catch (e) {
    aviso(e.message);
  }
}

export function pedirRestauracion(id) {
  if (!esAdmin()) return;
  const copia = copias.find((c) => c.id === id);
  if (!copia) return;
  mostrarModal('confirmar', vistaConfirmacion(copia, estado.loans.length));
}

export async function confirmarRestauracion(id) {
  if (!esAdmin()) return;
  if (estado.sucio) return aviso('Espera a que termine de sincronizar.');
  try {
    const resultado = await api.restaurarRespaldo(id, estado.version);
    Object.assign(estado, { selId: null, refAbierto: false, editAbierto: false, gruposAbiertos: [] });
    cerrarModal();
    await recargar();
    aviso('Copia restaurada (' + resultado.prestamos + ' préstamos).');
  } catch (e) {
    aviso(e.status === 409 ? 'Los datos cambiaron en otro dispositivo. Revisa y vuelve a intentarlo.' : e.message);
    if (e.status === 409) {
      await recargar();
      await abrirRespaldos();
    }
  }
}
