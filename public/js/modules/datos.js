import { esAdmin, estado } from '../core/estado.js';
import { normalizarPrestamo } from '../core/prestamos.js';
import { descargarArchivo } from '../servicios/descargas.js';
import { guardar } from '../servicios/sincronizacion.js';
import { $, aviso } from '../ui/base/dom.js';
import { render } from '../ui/layout/render.js';
import { hoy } from '../utils/fechas.js';

export function exportarDatos() {
  if (!esAdmin()) return;
  const contenido = JSON.stringify({ version: 1, exportado: new Date().toISOString(), prestamos: estado.loans }, null, 2);
  descargarArchivo('cobros-' + hoy() + '.json', contenido, 'application/json');
  aviso('Copia exportada (' + estado.loans.length + ' préstamos).');
}

export function importarDatos(evento) {
  if (!esAdmin()) return;
  const archivo = evento.target.files[0];
  evento.target.value = '';
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = () => {
    try {
      const datos = JSON.parse(lector.result);
      const validos = (Array.isArray(datos) ? datos : datos.prestamos).map(normalizarPrestamo).filter(Boolean);
      if (!validos.length) return aviso('El archivo no contiene préstamos válidos.');
      if (!confirm('Se importarán ' + validos.length + ' préstamos. Los que ya existan se reemplazarán. ¿Continuar?')) return;
      validos.forEach((p) => {
        const i = estado.loans.findIndex((l) => l.id === p.id);
        if (i >= 0) estado.loans[i] = p;
        else estado.loans.push(p);
      });
      guardar();
      render();
      aviso('Importación completada.');
    } catch (e) {
      aviso('No se pudo leer el archivo.');
    }
  };
  lector.readAsText(archivo);
}

export function borrarTodo() {
  if (!esAdmin()) return;
  if (!confirm('Se borrarán todos los préstamos y pagos. Esta acción no se puede deshacer. ¿Continuar?')) return;
  estado.loans = [];
  estado.selId = null;
  guardar();
  render();
  aviso('Datos borrados.');
}

export function elegirArchivo() {
  $('archivo').click();
}
