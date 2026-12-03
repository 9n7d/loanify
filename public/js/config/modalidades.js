export const PLANES = {
  diario: {
    nombre: 'Diario',
    plan: 'diario',
    unidad: 'Días',
    cuotas: 30,
    etiquetaInicio: 'Inicio',
    usaDia: false,
    usaExcluidos: true,
    cuotasFijas: false,
    ayuda: 'Una cuota por cada día de cobro, saltando los días sin cobro.'
  },
  semanal: {
    nombre: 'Semanal',
    plan: 'semanal',
    unidad: 'Semanas',
    cuotas: 4,
    etiquetaInicio: 'Inicio',
    usaDia: true,
    usaExcluidos: false,
    cuotasFijas: false,
    ayuda: 'Una cuota por semana, siempre el día de cobro elegido.'
  },
  quincenal: {
    nombre: 'Quincenal',
    plan: 'quincenal',
    unidad: 'Quincenas',
    cuotas: 4,
    etiquetaInicio: 'Inicio',
    usaDia: false,
    usaExcluidos: true,
    cuotasFijas: false,
    ayuda: 'Una cuota cada 15 días desde el inicio. Si cae en un día sin cobro, pasa al siguiente día.'
  },
  mensual: {
    nombre: 'Mensual',
    plan: 'mensual',
    unidad: 'Meses',
    cuotas: 3,
    etiquetaInicio: 'Inicio',
    usaDia: false,
    usaExcluidos: true,
    cuotasFijas: false,
    ayuda: 'Una cuota cada mes, el mismo día del inicio. Si cae en un día sin cobro, pasa al siguiente día.'
  },
  unico: {
    nombre: 'Pago único',
    plan: 'pago único',
    unidad: 'Cuotas',
    cuotas: 1,
    etiquetaInicio: 'Fecha de pago',
    usaDia: false,
    usaExcluidos: true,
    cuotasFijas: true,
    ayuda: 'Todo el préstamo se liquida en una sola cuota en la fecha de pago. Si cae en un día sin cobro, pasa al siguiente día.'
  }
};

export const MODOS = Object.keys(PLANES);

export const planDe = (modo) => PLANES[modo] || PLANES.diario;

export const etiquetaPlan = (modo, cuotas) => (modo === 'unico' ? planDe(modo).nombre : planDe(modo).nombre + ' × ' + cuotas);
