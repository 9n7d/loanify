import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../worker/index.js';

const ORIGEN = 'https://cobros.test';

const memoria = () => {
  const datos = new Map();
  return {
    async get(clave, tipo) {
      if (!datos.has(clave)) return null;
      const { valor } = datos.get(clave);
      return tipo === 'json' ? JSON.parse(valor) : valor;
    },
    async put(clave, valor, opciones = {}) {
      const expiration = opciones.expirationTtl ? Math.floor(Date.now() / 1000) + opciones.expirationTtl : undefined;
      datos.set(clave, { valor: String(valor), expiration, metadata: opciones.metadata });
    },
    async list({ prefix = '' } = {}) {
      const keys = [...datos].filter(([nombre]) => nombre.startsWith(prefix)).map(([name, v]) => ({ name, expiration: v.expiration, metadata: v.metadata }));
      return { keys, list_complete: true };
    }
  };
};

const entorno = () => ({ PAYMENTS: memoria(), ADMIN_PASSWORD: 'clave-segura', SESSION_SECRET: 's'.repeat(40), ASSETS: { fetch: async () => new Response('estatico') } });

const llamar = (env, ruta, { metodo = 'GET', cuerpo, cookie, ip = '1.1.1.1', origen = ORIGEN, tipo = 'application/json', autorizacion } = {}) => {
  const cabeceras = { 'CF-Connecting-IP': ip };
  if (tipo) cabeceras['Content-Type'] = tipo;
  if (origen) cabeceras.Origin = origen;
  if (cookie) cabeceras.Cookie = cookie;
  if (autorizacion) cabeceras.Authorization = autorizacion;
  return worker.fetch(new Request(ORIGEN + ruta, { method: metodo, headers: cabeceras, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env);
};

const prestamo = (id, nombre, codigo) => ({
  id, nombre, tel: '', dir: '', codigo, monto: 100, interes: 20, total: 120, modo: 'diario', cuotas: 30,
  inicio: '2026-11-08', dia: '1', excluidos: [], pagos: [], recargos: []
});

async function entrar(env, cuerpo, ip) {
  const respuesta = await llamar(env, '/api/login', { metodo: 'POST', cuerpo, ip });
  const marca = respuesta.headers.get('set-cookie');
  return { respuesta, json: await respuesta.json(), marca, cookie: marca ? marca.split(';')[0] : '' };
}

test('exige autenticación y separa los roles', async () => {
  const env = entorno();
  assert.equal((await llamar(env, '/api/datos')).status, 401);
  const admin = await entrar(env, { tipo: 'admin', clave: 'clave-segura' });
  const guardado = await llamar(env, '/api/datos', { metodo: 'PUT', cookie: admin.cookie, cuerpo: { version: 0, prestamos: [prestamo(1, 'Ana', 'AAA111'), prestamo(2, 'Luis', 'BBB222')] } });
  assert.equal(guardado.status, 200);

  const deudor = await entrar(env, { tipo: 'deudor', codigo: 'aaa111' });
  assert.equal(deudor.json.rol, 'deudor');
  const cuenta = await (await llamar(env, '/api/cuenta', { cookie: deudor.cookie })).json();
  assert.deepEqual(cuenta.prestamos.map((p) => p.nombre), ['Ana']);
  assert.equal((await llamar(env, '/api/datos', { cookie: deudor.cookie })).status, 403);
  assert.equal((await llamar(env, '/api/datos', { metodo: 'PUT', cookie: deudor.cookie, cuerpo: { version: 1, prestamos: [] } })).status, 403);
  assert.equal((await llamar(env, '/api/cuenta', { cookie: admin.cookie })).status, 403);
});

test('la sesión viaja en una cookie HttpOnly y nunca en el cuerpo de la respuesta', async () => {
  const env = entorno();
  const admin = await entrar(env, { tipo: 'admin', clave: 'clave-segura' });
  assert.equal(admin.respuesta.status, 200);
  assert.deepEqual(Object.keys(admin.json).sort(), ['exp', 'rol']);
  assert.match(admin.marca, /^__Host-sesion=/);
  for (const atributo of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/', 'Max-Age=43200']) assert.ok(admin.marca.includes(atributo), atributo);
  assert.equal(admin.marca.includes('Domain'), false);
  const token = admin.cookie.split('=')[1];
  assert.equal((await llamar(env, '/api/datos', { autorizacion: 'Bearer ' + token })).status, 401);
  assert.equal((await llamar(env, '/api/datos', { cookie: '__Host-sesion=' + token.slice(0, -3) + 'abc' })).status, 401);
});

test('mantener la sesión amplía solo la del prestamista a 30 días', async () => {
  const env = entorno();
  await entrar(env, { tipo: 'admin', clave: 'clave-segura' }).then(async (a) => {
    await llamar(env, '/api/datos', { metodo: 'PUT', cookie: a.cookie, cuerpo: { version: 0, prestamos: [prestamo(1, 'Ana', 'AAA111')] } });
  });
  const larga = await entrar(env, { tipo: 'admin', clave: 'clave-segura', recordar: true });
  assert.ok(larga.marca.includes('Max-Age=2592000'));
  const deudor = await entrar(env, { tipo: 'deudor', codigo: 'AAA111', recordar: true });
  assert.ok(deudor.marca.includes('Max-Age=28800'));
});

test('consulta y cierra la sesión', async () => {
  const env = entorno();
  const admin = await entrar(env, { tipo: 'admin', clave: 'clave-segura' });
  const actual = await (await llamar(env, '/api/sesion', { cookie: admin.cookie })).json();
  assert.equal(actual.rol, 'admin');
  assert.equal((await llamar(env, '/api/sesion')).status, 401);
  const cierre = await llamar(env, '/api/salir', { metodo: 'POST', cuerpo: {} });
  assert.match(cierre.headers.get('set-cookie'), /^__Host-sesion=;.*Max-Age=0/);
});

test('rechaza escrituras sin origen propio o sin JSON', async () => {
  const env = entorno();
  const { cookie } = await entrar(env, { tipo: 'admin', clave: 'clave-segura' });
  const enviar = (opciones) => llamar(env, '/api/datos', { metodo: 'PUT', cookie, cuerpo: { version: 0, prestamos: [] }, ...opciones });
  assert.equal((await enviar({ origen: null })).status, 403);
  assert.equal((await enviar({ origen: 'https://otro.test' })).status, 403);
  assert.equal((await enviar({ tipo: 'text/plain' })).status, 403);
  assert.equal((await enviar({})).status, 200);
  assert.equal((await llamar(env, '/api/login', { metodo: 'POST', cuerpo: { tipo: 'admin', clave: 'clave-segura' }, origen: null })).status, 403);
});

test('rechaza credenciales inválidas y limita los intentos', async () => {
  const env = entorno();
  for (let i = 0; i < 8; i++) assert.equal((await llamar(env, '/api/login', { metodo: 'POST', cuerpo: { tipo: 'admin', clave: 'mal' }, ip: '9.9.9.9' })).status, 401);
  assert.equal((await llamar(env, '/api/login', { metodo: 'POST', cuerpo: { tipo: 'admin', clave: 'clave-segura' }, ip: '9.9.9.9' })).status, 429);
  assert.equal((await llamar(env, '/api/login', { metodo: 'POST', cuerpo: { tipo: 'deudor', codigo: 'ZZZ999' }, ip: '8.8.8.8' })).status, 401);
});

test('detecta versiones desactualizadas y datos manipulados', async () => {
  const env = entorno();
  const { cookie } = await entrar(env, { tipo: 'admin', clave: 'clave-segura' });
  const enviar = (cuerpo) => llamar(env, '/api/datos', { metodo: 'PUT', cookie, cuerpo });
  assert.equal((await enviar({ version: 0, prestamos: [prestamo(1, 'Ana', 'AAA111')] })).status, 200);
  assert.equal((await enviar({ version: 0, prestamos: [] })).status, 409);
  assert.equal((await enviar({ version: 1, prestamos: [{ ...prestamo(1, 'Ana', 'AAA111'), total: 1 }] })).status, 400);
  const actual = await (await llamar(env, '/api/datos', { cookie })).json();
  assert.equal(actual.version, 1);
  assert.equal(actual.prestamos.length, 1);
});

test('sirve los archivos estáticos fuera de /api y exige configuración', async () => {
  const env = entorno();
  assert.equal(await (await llamar(env, '/')).text(), 'estatico');
  assert.equal((await llamar({ ...env, ADMIN_PASSWORD: '' }, '/api/login', { metodo: 'POST', cuerpo: {} })).status, 500);
  const salud = await llamar(env, '/api/salud');
  assert.equal(salud.headers.get('cache-control'), 'no-store');
  assert.equal(salud.headers.get('cross-origin-resource-policy'), 'same-origin');
});

const TREINTA_DIAS = 30 * 24 * 3600;
const admin = { tipo: 'admin', clave: 'clave-segura' };

test('lista, descarga y restaura copias de seguridad, y la restauración se puede deshacer', async () => {
  const env = entorno();
  await env.PAYMENTS.put('backup:2020-01-01', JSON.stringify({ version: 3, prestamos: [prestamo(7, 'Zoe', 'ZZZ777')] }), { expirationTtl: TREINTA_DIAS });
  const { cookie } = await entrar(env, admin);
  const guardar = (version, prestamos) => llamar(env, '/api/datos', { metodo: 'PUT', cookie, cuerpo: { version, prestamos } });
  assert.equal((await guardar(0, [prestamo(1, 'Ana', 'AAA111'), prestamo(2, 'Luis', 'BBB222')])).status, 200);

  const { respaldos } = await (await llamar(env, '/api/respaldos', { cookie })).json();
  assert.equal(respaldos.length, 2);
  const [reciente, antigua] = respaldos;
  assert.equal(reciente.tipo, 'diaria');
  assert.equal(reciente.prestamos, 0);
  assert.equal(antigua.id, '2020-01-01');
  assert.equal(antigua.prestamos, 1);
  assert.ok(antigua.bytes > 0);
  assert.ok(Date.parse(antigua.creado) <= Date.parse(reciente.creado));
  assert.ok(Date.parse(antigua.vence) > Date.now());

  const descarga = await (await llamar(env, '/api/respaldos/2020-01-01', { cookie })).json();
  assert.equal(descarga.prestamos[0].nombre, 'Zoe');

  const restaurar = (id, version) => llamar(env, '/api/respaldos/' + id + '/restaurar', { metodo: 'POST', cookie, cuerpo: { version } });
  assert.equal((await restaurar('2020-01-01', 0)).status, 409);
  const hecho = await restaurar('2020-01-01', 1);
  assert.equal(hecho.status, 200);
  assert.deepEqual(await hecho.json(), { version: 2, prestamos: 1 });
  const actual = await (await llamar(env, '/api/datos', { cookie })).json();
  assert.deepEqual(actual.prestamos.map((p) => p.nombre), ['Zoe']);
  assert.equal(actual.version, 2);

  const lista = (await (await llamar(env, '/api/respaldos', { cookie })).json()).respaldos;
  const previo = lista.find((c) => c.tipo === 'previo');
  assert.equal(previo.prestamos, 2);
  assert.equal((await restaurar(previo.id, 2)).status, 200);
  const deshecho = await (await llamar(env, '/api/datos', { cookie })).json();
  assert.deepEqual(deshecho.prestamos.map((p) => p.nombre), ['Ana', 'Luis']);
});

test('las copias exigen rol de prestamista, identificadores válidos y contenido íntegro', async () => {
  const env = entorno();
  assert.equal((await llamar(env, '/api/respaldos')).status, 401);
  const { cookie } = await entrar(env, admin);
  await llamar(env, '/api/datos', { metodo: 'PUT', cookie, cuerpo: { version: 0, prestamos: [prestamo(1, 'Ana', 'AAA111')] } });
  const deudor = await entrar(env, { tipo: 'deudor', codigo: 'AAA111' });
  assert.equal((await llamar(env, '/api/respaldos', { cookie: deudor.cookie })).status, 403);
  assert.equal((await llamar(env, '/api/respaldos/2026-11-01/restaurar', { metodo: 'POST', cookie: deudor.cookie, cuerpo: { version: 1 } })).status, 403);

  assert.equal((await llamar(env, '/api/respaldos/datos', { cookie })).status, 404);
  assert.equal((await llamar(env, '/api/respaldos/..%2Fdatos', { cookie })).status, 404);
  assert.equal((await llamar(env, '/api/respaldos/2026-01-01', { cookie })).status, 404);
  assert.equal((await llamar(env, '/api/respaldos', { metodo: 'DELETE', cookie })).status, 405);

  const dañada = { version: 1, prestamos: [{ ...prestamo(9, 'Eva', 'EEE555'), total: 1 }] };
  await env.PAYMENTS.put('backup:2026-11-02', JSON.stringify(dañada), { expirationTtl: TREINTA_DIAS });
  const rechazo = await llamar(env, '/api/respaldos/2026-11-02/restaurar', { metodo: 'POST', cookie, cuerpo: { version: 1 } });
  assert.equal(rechazo.status, 422);
  const intacto = await (await llamar(env, '/api/datos', { cookie })).json();
  assert.equal(intacto.version, 1);
  assert.deepEqual(intacto.prestamos.map((p) => p.nombre), ['Ana']);
});