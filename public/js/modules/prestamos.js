import { fechas } from '../core/calendario.js';
import { money } from '../core/divisas.js';
import { abrirGrupo, esAdmin, estado } from '../core/estado.js';
import { armarPrestamo, find, generarCodigo } from '../core/prestamos.js';
import { abonoPrevio, pagado, saldo, sumaRecargos } from '../core/saldos.js';
import { guardar } from '../servicios/sincronizacion.js';
import { renderDetalle } from '../ui/vistas/detalle.js';
import { $, aviso } from '../ui/base/dom.js';
import { leerPlan } from '../ui/vistas/formularios.js';
import { irA } from '../ui/layout/navegacion.js';
import { render } from '../ui/layout/render.js';
import { fdate } from '../utils/fechas.js';
import { formatoNombre, r2 } from '../utils/formato.js';

export function crearPrestamo() {
  if (!esAdmin()) return;
  const nombre = formatoNombre($('nombre').value);
  const monto = parseFloat($('monto').value);
  const interes = parseFloat($('interes').value) || 0;
  const plan = leerPlan('n');
  if (!nombre) return aviso('Escribe el nombre del deudor.');
  if (!(monto > 0)) return aviso('El monto debe ser mayor que 0.');
  if (plan.error) return aviso(plan.error);
  const previo = estado.loans.find((x) => x.nombre === nombre);
  const l = armarPrestamo({ nombre, tel: $('tel').value.trim(), dir: $('dir').value.trim(), codigo: previo ? previo.codigo : generarCodigo() }, monto, interes, plan);
  estado.loans.push(l);
  estado.selId = l.id;
  abrirGrupo(l.codigo);
  estado.refAbierto = false;
  estado.editAbierto = false;
  ['nombre', 'tel', 'dir'].forEach((k) => { $(k).value = ''; });
  guardar();
  render();
  irA('prestamos');
  $('detalle').scrollIntoView({ behavior: 'smooth' });
}

export function borrarPrestamo(id) {
  if (!esAdmin()) return;
  const l = find(id);
  const previo = l && l.encadenadoDe ? find(l.encadenadoDe) : null;
  const pregunta = previo ? '¿Eliminar esta tarjeta con mora? La tarjeta anterior volverá a estar activa.' : '¿Eliminar este préstamo y todos sus pagos?';
  if (!confirm(pregunta)) return;
  if (previo && previo.encadenadoEn === id) {
    delete previo.estado;
    delete previo.encadenadoEn;
  }
  estado.loans = estado.loans.filter((x) => x.id !== id);
  if (estado.selId === id) estado.selId = previo ? previo.id : null;
  guardar();
  render();
}

export function seleccionar(id) {
  if (!esAdmin()) return;
  const elegido = find(id);
  if (elegido) abrirGrupo(elegido.codigo);
  estado.selId = id;
  estado.refAbierto = false;
  estado.editAbierto = false;
  render();
  irA('prestamos');
  $('detalle').scrollIntoView({ behavior: 'smooth' });
}

export function abrirRefinanciar() {
  estado.refAbierto = !estado.refAbierto;
  estado.editAbierto = false;
  renderDetalle();
}

export function refinanciar() {
  if (!esAdmin()) return;
  const l = find(estado.selId);
  const extra = parseFloat($('rExtra').value) || 0;
  const interes = parseFloat($('rInteres').value) || 0;
  const plan = leerPlan('r');
  const pendiente = saldo(l);
  if (plan.error) return aviso(plan.error);
  if (pendiente <= 0) return aviso('Este préstamo no tiene saldo pendiente.');
  if (extra < 0) return aviso('El dinero nuevo no puede ser negativo.');
  if (interes < 0) return aviso('El interés no puede ser negativo.');
  const capital = r2(pendiente + extra);
  const total = r2(capital * (1 + interes / 100));
  const mensaje = 'Se cerrará este préstamo (saldo real ' + money(pendiente) + ') y se creará uno nuevo:\nCapital ' + money(capital) +
    ' + ' + interes + '% = ' + money(total) + (plan.modo === 'unico'
      ? ' en un pago único el ' + fdate(fechas(plan)[0])
      : ' en ' + plan.cuotas + ' cuotas de ' + money(total / plan.cuotas)) + '.\n¿Continuar?';
  if (!confirm(mensaje)) return;
  const nuevo = armarPrestamo({ nombre: l.nombre, tel: l.tel, dir: l.dir, arrastre: pendiente, origen: l.id, codigo: l.codigo }, capital, interes, plan);
  l.estado = 'refinanciado';
  l.saldoTrasladado = pendiente;
  l.refinanciadoEn = nuevo.id;
  abrirGrupo(nuevo.codigo);
  estado.loans.push(nuevo);
  estado.selId = nuevo.id;
  estado.refAbierto = false;
  estado.editAbierto = false;
  guardar();
  render();
}

export function abrirEditar() {
  estado.editAbierto = !estado.editAbierto;
  estado.refAbierto = false;
  renderDetalle();
}

export function guardarEdicion() {
  if (!esAdmin()) return;
  const l = find(estado.selId);
  const nombre = formatoNombre($('eNombre').value);
  const monto = parseFloat($('eMonto').value);
  const interes = parseFloat($('eInteres').value);
  const codigo = $('eCodigo').value.trim().toUpperCase();
  const plan = leerPlan('e');
  if (!nombre) return aviso('Escribe el nombre del deudor.');
  if (!(monto > 0)) return aviso('El monto debe ser mayor que 0.');
  if (monto < (l.arrastre || 0)) return aviso('El monto no puede ser menor al saldo arrastrado (' + money(l.arrastre) + ').');
  if (!(interes >= 0)) return aviso('El interés no puede ser negativo.');
  if (plan.error) return aviso(plan.error);
  if (codigo.length < 4) return aviso('El código debe tener al menos 4 caracteres.');
  if (estado.loans.some((x) => x.id !== l.id && x.codigo === codigo && x.nombre !== nombre)) return aviso('Ese código ya pertenece a otro deudor.');
  const total = r2(monto * (1 + interes / 100) + (l.moraTotal || 0));
  if (pagado(l) + abonoPrevio(l) > total + sumaRecargos(l)) return aviso('El nuevo total (' + money(total) + ') es menor que lo ya pagado (' + money(pagado(l) + abonoPrevio(l)) + ').');
  Object.assign(l, { nombre, tel: $('eTel').value.trim(), dir: $('eDir').value.trim(), codigo, monto, interes, total },
    { modo: plan.modo, cuotas: plan.cuotas, inicio: plan.inicio, dia: plan.dia, excluidos: plan.excluidos });
  estado.editAbierto = false;
  guardar();
  render();
  aviso('Préstamo actualizado.');
}
