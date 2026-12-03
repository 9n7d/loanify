export const RETENCION = 7 * 24 * 3600;

const PREFIJO = 'backup:';
const ID = /^\d{4}-\d{2}-\d{2}(T\d{2}-\d{2}-\d{2})?$/;
const codificador = new TextEncoder();

export const esIdValido = (id) => ID.test(id);

export const idPrevio = () => new Date().toISOString().slice(0, 19).replace(/:/g, '-');

const bytesDe = (texto) => codificador.encode(texto).length;

export async function guardarRespaldo(env, id, datos) {
  const contenido = JSON.stringify(datos);
  await env.PAYMENTS.put(PREFIJO + id, contenido, { expirationTtl: RETENCION, metadata: { prestamos: datos.prestamos.length, bytes: bytesDe(contenido) } });
}

export async function respaldarDia(env, datos) {
  const id = new Date().toISOString().slice(0, 10);
  if (!(await env.PAYMENTS.get(PREFIJO + id))) await guardarRespaldo(env, id, datos);
}

export const leerRespaldo = (env, id) => env.PAYMENTS.get(PREFIJO + id, 'json');

async function resumir(env, nombre) {
  const datos = await env.PAYMENTS.get(nombre, 'json');
  if (!datos || !Array.isArray(datos.prestamos)) return null;
  return { prestamos: datos.prestamos.length, bytes: bytesDe(JSON.stringify(datos)) };
}

function momentoDe(id, expiracion) {
  const fechaId = id.length > 10 ? id.slice(0, 10) + 'T' + id.slice(11).replace(/-/g, ':') + 'Z' : id + 'T00:00:00Z';
  if (!expiracion || id.length > 10) return fechaId;
  const estimado = new Date((expiracion - RETENCION) * 1000).toISOString();
  return estimado.startsWith(id) ? estimado : fechaId;
}

export async function listarRespaldos(env) {
  const { keys } = await env.PAYMENTS.list({ prefix: PREFIJO });
  const copias = await Promise.all(keys.map(async (clave) => {
    const id = clave.name.slice(PREFIJO.length);
    if (!ID.test(id)) return null;
    const resumen = clave.metadata || (await resumir(env, clave.name));
    if (!resumen) return null;
    return {
      id,
      tipo: id.length > 10 ? 'previo' : 'diaria',
      creado: momentoDe(id, clave.expiration),
      vence: clave.expiration ? new Date(clave.expiration * 1000).toISOString() : null,
      prestamos: resumen.prestamos,
      bytes: resumen.bytes
    };
  }));
  return copias.filter(Boolean).sort((a, b) => b.creado.localeCompare(a.creado) || b.id.localeCompare(a.id));
}