export const pad = (n) => String(n).padStart(2, '0');

export const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

export const parse = (s) => new Date(s + 'T00:00:00');

export const hoy = () => iso(new Date());

export const fdate = (s) => s.split('-').reverse().join('/');

export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function addMonths(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const ultimo = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(d.getDate(), ultimo));
  return x;
}

export const fdm = (s) => s.slice(8) + '/' + s.slice(5, 7);

export const fcorta = (s) => {
  const p = s.split('-');
  return p[2] + '/' + p[1] + '/' + p[0].slice(2);
};
