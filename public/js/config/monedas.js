export const MONEDAS = [
  {
    region: 'América del Norte',
    paises: [
      { id: 'CA', pais: 'Canadá', prefijo: 'CAD' },
      { id: 'US', pais: 'Estados Unidos', prefijo: '$' },
      { id: 'MX', pais: 'México', prefijo: 'MXN' }
    ]
  },
  {
    region: 'América del Sur',
    paises: [
      { id: 'AR', pais: 'Argentina', prefijo: 'ARS' },
      { id: 'BO', pais: 'Bolivia', prefijo: 'Bs.' },
      { id: 'BR', pais: 'Brasil', prefijo: 'R$' },
      { id: 'CL', pais: 'Chile', prefijo: 'CLP' },
      { id: 'CO', pais: 'Colombia', prefijo: 'COP' },
      { id: 'EC', pais: 'Ecuador', prefijo: '$' },
      { id: 'GY', pais: 'Guyana', prefijo: 'G$' },
      { id: 'PY', pais: 'Paraguay', prefijo: '₲' },
      { id: 'PE', pais: 'Perú', prefijo: 'S/' },
      { id: 'SR', pais: 'Surinam', prefijo: 'SRD' },
      { id: 'UY', pais: 'Uruguay', prefijo: '$U' },
      { id: 'VE', pais: 'Venezuela', prefijo: 'VES' }
    ]
  }
];

export const LISTA_MONEDAS = MONEDAS.flatMap((grupo) => grupo.paises);

export const MONEDA_DEFECTO = 'US';
