async function llamar(ruta, opciones = {}) {
  const respuesta = await fetch('/api' + ruta, { ...opciones, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw Object.assign(new Error(datos.error || 'Error de red'), { status: respuesta.status });
  return datos;
}

export const api = {
  login: (cuerpo) => llamar('/login', { method: 'POST', body: JSON.stringify(cuerpo) }),
  sesion: () => llamar('/sesion'),
  salir: () => llamar('/salir', { method: 'POST', body: '{}' }),
  config: () => llamar('/config'),
  guardarConfig: (cuerpo) => llamar('/config', { method: 'PUT', body: JSON.stringify(cuerpo) }),
  datos: () => llamar('/datos'),
  guardarDatos: (version, prestamos) => llamar('/datos', { method: 'PUT', body: JSON.stringify({ version, prestamos }) }),
  cuenta: () => llamar('/cuenta'),
  respaldos: () => llamar('/respaldos'),
  respaldo: (id) => llamar('/respaldos/' + id),
  restaurarRespaldo: (id, version) => llamar('/respaldos/' + id + '/restaurar', { method: 'POST', body: JSON.stringify({ version }) })
};
