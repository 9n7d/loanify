import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../worker/index.js';
import { firmar } from '../../worker/token.js';
import { generarCodigo } from '../../public/js/core/prestamos.js';
import { estado } from '../../public/js/core/estado.js';

const ORIGEN = 'https://cobros.test';
const memoria = () => {
  const datos = new Map();
  return {
    escrituras: 0,
    async get(c, t) { if (!datos.has(c)) return null; const { valor } = datos.get(c); return t === 'json' ? JSON.parse(valor) : valor; },
    async put(c, v) { this.escrituras++; datos.set(c, { valor: String(v) }); },
    async list() { return { keys: [], list_complete: true }; }
  };
};
const entorno = (extra = {}) => ({ PAYMENTS: memoria(), ADMIN_PASSWORD: 'clave-segura', SESSION_SECRET: 's'.repeat(40), ASSETS: { fetch: async () => new Response('x') }, ...extra });
const llamar = (env, ruta, { metodo = 'GET', cuerpo, cookie, ip = '1.1.1.1', origen = ORIGEN, base = ORIGEN, extra = {} } = {}) => {
  const cab = { 'CF-Connecting-IP': ip, 'Content-Type': 'application/json', Origin: origen, ...extra };
  if (cookie) cab.Cookie = cookie;
  return worker.fetch(new Request(base + ruta, { method: metodo, headers: cab, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env);
};
const entrar = async (env, cuerpo, op = {}) => {
  const r = await llamar(env, '/api/login', { metodo: 'POST', cuerpo, ...op });
  const marca = r.headers.get('set-cookie');
  return { r, marca, cookie: marca ? marca.split(';')[0] : '' };
};
const admin = { tipo: 'admin', clave: 'clave-segura' };

test('el limitador de Cloudflare corta antes de tocar KV', async () => {
  let llamadas = 0;
  const env = entorno({ LOGIN_LIMITER: { limit: async ({ key }) => { llamadas++; assert.equal(key, '7.7.7.7'); return { success: llamadas <= 2 }; } } });
  assert.equal((await entrar(env, { tipo: 'admin', clave: 'mal' }, { ip: '7.7.7.7' })).r.status, 401);
  assert.equal((await entrar(env, admin, { ip: '7.7.7.7' })).r.status, 200);
  const antes = env.PAYMENTS.escrituras;
  assert.equal((await entrar(env, admin, { ip: '7.7.7.7' })).r.status, 429);
  assert.equal(env.PAYMENTS.escrituras, antes);
});

test('sin el binding el login sigue funcionando', async () => {
  assert.equal((await entrar(entorno(), admin)).r.status, 200);
});

test('Recordar: cookie de 30 días, HttpOnly, Secure, Strict y sincronización KV intacta', async () => {
  const env = entorno();
  const { r, marca, cookie } = await entrar(env, { ...admin, recordar: true });
  assert.equal(r.status, 200);
  assert.match(marca, /^__Host-sesion=/);
  assert.match(marca, /Max-Age=2592000/);
  for (const bandera of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(marca.includes(bandera), bandera);
  assert.equal((await llamar(env, '/api/sesion', { cookie })).status, 200);
  const guardado = await llamar(env, '/api/datos', { metodo: 'PUT', cookie, cuerpo: { version: 0, prestamos: [] } });
  assert.equal(guardado.status, 200);
  assert.equal((await (await llamar(env, '/api/datos', { cookie })).json()).version, 1);
});

test('cambiar ADMIN_PASSWORD invalida las sesiones del admin pero no las de deudores', async () => {
  const env = entorno();
  const a = await entrar(env, { ...admin, recordar: true });
  await llamar(env, '/api/datos', { metodo: 'PUT', cookie: a.cookie, cuerpo: { version: 0, prestamos: [{ id: 1, nombre: 'Ana', tel: '', dir: '', codigo: 'AAA111', monto: 100, interes: 20, total: 120, modo: 'diario', cuotas: 30, inicio: '2026-11-08', dia: '1', excluidos: [], pagos: [], recargos: [] }] } });
  const d = await entrar(env, { tipo: 'deudor', codigo: 'aaa111' });
  assert.equal((await llamar(env, '/api/datos', { cookie: a.cookie })).status, 200);
  env.ADMIN_PASSWORD = 'otra-clave-distinta';
  assert.equal((await llamar(env, '/api/datos', { cookie: a.cookie })).status, 401);
  assert.equal((await llamar(env, '/api/sesion', { cookie: a.cookie })).status, 401);
  assert.equal((await llamar(env, '/api/cuenta', { cookie: d.cookie })).status, 200);
  assert.equal((await entrar(env, { tipo: 'admin', clave: 'otra-clave-distinta' })).r.status, 200);
});

test('un token de admin sin huella (formato anterior) deja de valer', async () => {
  const env = entorno();
  const viejo = await firmar({ rol: 'admin', exp: Math.floor(Date.now() / 1000) + 3600 }, env.SESSION_SECRET);
  assert.equal((await llamar(env, '/api/datos', { cookie: '__Host-sesion=' + viejo })).status, 401);
  const falso = await firmar({ rol: 'admin', exp: Math.floor(Date.now() / 1000) + 3600, h: 'AAAAAAAAAAAAAAAA' }, env.SESSION_SECRET);
  assert.equal((await llamar(env, '/api/datos', { cookie: '__Host-sesion=' + falso })).status, 401);
});

test('la huella del token no revela la clave y el deudor no lleva huella', async () => {
  const env = entorno();
  const a = await entrar(env, admin);
  const carga = JSON.parse(Buffer.from(a.cookie.split('=')[1].split('.')[0], 'base64url').toString());
  assert.equal(carga.h.length, 16);
  assert.ok(!JSON.stringify(carga).includes('clave-segura'));
  const d = await entrar(env, { tipo: 'deudor', codigo: 'zzz999' });
  assert.equal(d.r.status, 401);
});

test('login: cuerpo sobredimensionado se rechaza y cuenta como intento fallido', async () => {
  const env = entorno();
  const r = await llamar(env, '/api/login', { metodo: 'POST', cuerpo: { tipo: 'admin', clave: 'x'.repeat(3000) }, extra: { 'Content-Length': '3100' } });
  assert.equal(r.status, 401);
  assert.equal(await env.PAYMENTS.get('rl:1.1.1.1'), '1');
  assert.equal((await entrar(env, admin)).r.status, 200);
});

test('HTTPS obligatorio fuera de localhost', async () => {
  const env = entorno();
  const http = await llamar(env, '/api/login', { metodo: 'POST', cuerpo: admin, base: 'http://cobros.test', origen: 'http://cobros.test' });
  assert.equal(http.status, 400);
  assert.equal(http.headers.get('set-cookie'), null);
  const local = await llamar(env, '/api/login', { metodo: 'POST', cuerpo: admin, base: 'http://localhost:8787', origen: 'http://localhost:8787' });
  assert.equal(local.status, 200);
  assert.match(local.headers.get('set-cookie'), /^sesion=/);
});

test('los códigos de deudor se generan con alfabeto válido y sin sesgo evidente', () => {
  estado.loans = [];
  const conteo = {};
  for (let i = 0; i < 3000; i++) for (const c of generarCodigo()) conteo[c] = (conteo[c] || 0) + 1;
  const letras = Object.keys(conteo);
  assert.equal(letras.length, 32);
  assert.ok(letras.every((c) => /[A-HJ-NP-Z2-9]/.test(c)));
  const valores = Object.values(conteo);
  assert.ok(Math.max(...valores) / Math.min(...valores) < 1.3);
  assert.match(generarCodigo(), /^[A-HJ-NP-Z2-9]{6}$/);
});