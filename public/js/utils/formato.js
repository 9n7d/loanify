export const r2 = (n) => Math.round(n * 100) / 100;

export const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function formatoNombre(texto) {
  return String(texto || '')
    .toLocaleLowerCase('es')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(^|[\s'’-])(\p{L})/gu, (m, separador, letra) => separador + letra.toLocaleUpperCase('es'));
}
