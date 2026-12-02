// xml-a-excel: de los CFDI leídos (cfdi-lector) a las hojas del libro. Sin dependencias; corre en el navegador y en Node.
// Una hoja es { nombre, columnas: [{ titulo, tipo, ancho }], filas: [[valor, ...]], filtroHasta? }.
// Tipos de columna: texto, numero (dos decimales), entero, tc (tipo de cambio), fecha (AAAA-MM-DD), fechahora.

import { describir } from './lib/cfdi-lector.js';

export const ESTATUS = 'No verificado ante el SAT';
const TIPOS = { I: 'Ingreso', E: 'Egreso', T: 'Traslado', N: 'Nómina', P: 'Pago' };

/** Columnas de la hoja de comprobantes. «porOmision: false» las deja fuera hasta que la persona las elige. */
export const COLUMNAS_COMPROBANTES = [
  { id: 'fecha', titulo: 'Fecha', tipo: 'fechahora', ancho: 19, grupo: 'Comprobante' },
  { id: 'mes', titulo: 'Mes', tipo: 'texto', ancho: 9, grupo: 'Comprobante' },
  { id: 'serie', titulo: 'Serie', tipo: 'texto', ancho: 8, grupo: 'Comprobante' },
  { id: 'folio', titulo: 'Folio', tipo: 'texto', ancho: 10, grupo: 'Comprobante' },
  { id: 'uuid', titulo: 'UUID (folio fiscal)', tipo: 'texto', ancho: 38, grupo: 'Comprobante' },
  { id: 'tipo', titulo: 'Tipo', tipo: 'texto', ancho: 10, grupo: 'Comprobante' },
  { id: 'version', titulo: 'Versión', tipo: 'texto', ancho: 8, grupo: 'Comprobante', porOmision: false },
  { id: 'emisorRfc', titulo: 'RFC emisor', tipo: 'texto', ancho: 15, grupo: 'Emisor y receptor' },
  { id: 'emisorNombre', titulo: 'Nombre emisor', tipo: 'texto', ancho: 34, grupo: 'Emisor y receptor' },
  { id: 'emisorRegimen', titulo: 'Régimen emisor', tipo: 'texto', ancho: 9, grupo: 'Emisor y receptor', porOmision: false },
  { id: 'receptorRfc', titulo: 'RFC receptor', tipo: 'texto', ancho: 15, grupo: 'Emisor y receptor' },
  { id: 'receptorNombre', titulo: 'Nombre receptor', tipo: 'texto', ancho: 34, grupo: 'Emisor y receptor' },
  { id: 'receptorRegimen', titulo: 'Régimen receptor', tipo: 'texto', ancho: 9, grupo: 'Emisor y receptor', porOmision: false },
  { id: 'usoCfdi', titulo: 'Uso del CFDI', tipo: 'texto', ancho: 42, grupo: 'Pago' },
  { id: 'metodoPago', titulo: 'Método de pago', tipo: 'texto', ancho: 9, grupo: 'Pago' },
  { id: 'formaPago', titulo: 'Forma de pago', tipo: 'texto', ancho: 36, grupo: 'Pago' },
  { id: 'moneda', titulo: 'Moneda', tipo: 'texto', ancho: 8, grupo: 'Pago' },
  { id: 'tipoCambio', titulo: 'Tipo de cambio', tipo: 'tc', ancho: 11, grupo: 'Pago' },
  { id: 'subtotal', titulo: 'Subtotal', tipo: 'numero', ancho: 15, grupo: 'Importes' },
  { id: 'descuento', titulo: 'Descuento', tipo: 'numero', ancho: 13, grupo: 'Importes' },
  { id: 'iva16', titulo: 'IVA 16 %', tipo: 'numero', ancho: 13, grupo: 'Importes' },
  { id: 'iva8', titulo: 'IVA 8 %', tipo: 'numero', ancho: 12, grupo: 'Importes' },
  { id: 'ivaTotal', titulo: 'IVA trasladado total', tipo: 'numero', ancho: 14, grupo: 'Importes' },
  { id: 'baseIva0', titulo: 'Base IVA 0 %', tipo: 'numero', ancho: 13, grupo: 'Importes' },
  { id: 'baseExenta', titulo: 'Base exenta de IVA', tipo: 'numero', ancho: 13, grupo: 'Importes' },
  { id: 'ieps', titulo: 'IEPS trasladado', tipo: 'numero', ancho: 13, grupo: 'Importes' },
  { id: 'isrRetenido', titulo: 'ISR retenido', tipo: 'numero', ancho: 13, grupo: 'Importes' },
  { id: 'ivaRetenido', titulo: 'IVA retenido', tipo: 'numero', ancho: 13, grupo: 'Importes' },
  { id: 'iepsRetenido', titulo: 'IEPS retenido', tipo: 'numero', ancho: 12, grupo: 'Importes', porOmision: false },
  { id: 'localesTrasladados', titulo: 'Impuestos locales trasladados', tipo: 'numero', ancho: 14, grupo: 'Importes' },
  { id: 'localesRetenidos', titulo: 'Impuestos locales retenidos', tipo: 'numero', ancho: 14, grupo: 'Importes' },
  { id: 'total', titulo: 'Total', tipo: 'numero', ancho: 15, grupo: 'Importes' },
  { id: 'totalMxn', titulo: 'Total en pesos', tipo: 'numero', ancho: 15, grupo: 'Importes' },
  { id: 'montoPagos', titulo: 'Monto de los pagos (pesos)', tipo: 'numero', ancho: 15, grupo: 'Importes' },
  { id: 'relacionados', titulo: 'CFDI relacionados', tipo: 'texto', ancho: 42, grupo: 'Otros datos' },
  { id: 'fechaTimbrado', titulo: 'Fecha de timbrado', tipo: 'fechahora', ancho: 19, grupo: 'Otros datos', porOmision: false },
  { id: 'lugarExpedicion', titulo: 'Lugar de expedición', tipo: 'texto', ancho: 10, grupo: 'Otros datos', porOmision: false },
  { id: 'archivo', titulo: 'Archivo', tipo: 'texto', ancho: 30, grupo: 'Otros datos' },
  { id: 'estatus', titulo: 'Estatus ante el SAT', tipo: 'texto', ancho: 24, grupo: 'Otros datos' },
  { id: 'avisos', titulo: 'Avisos', tipo: 'texto', ancho: 22, grupo: 'Otros datos' },
];

export const COLUMNAS_POR_OMISION = COLUMNAS_COMPROBANTES.filter((c) => c.porOmision !== false).map((c) => c.id);

const SENTIDO = { titulo: 'Emitido o recibido', tipo: 'texto', ancho: 11 };

function normalizarRfc(rfc) {
  return (rfc || '').trim().toUpperCase().replace(/[\s-]/g, '');
}

/** «Emitido», «Recibido» o «De terceros» según «mi RFC». */
export function sentidoDe(r, miRfc) {
  const mio = normalizarRfc(miRfc);
  if (!mio) return '';
  if (r.emisor && r.emisor.rfc === mio) return 'Emitido';
  if (r.receptor && r.receptor.rfc === mio) return 'Recibido';
  return 'De terceros';
}

const suma = (lista, f) => lista.reduce((a, x) => a + (f(x) || 0), 0);
const redondear = (x) => Math.round((x + Number.EPSILON) * 1e6) / 1e6;

/** Los valores de una fila de comprobantes, por id de columna. */
export function valoresComprobante(r, archivo) {
  const s = r.resumen || {};
  const porTasa = s.ivaPorTasa || {};
  const tasa = (t) => (porTasa[t] ? porTasa[t].importe : 0);
  const tc = r.tipoCambio;
  const enPesos = r.total === null ? null : r.moneda && r.moneda !== 'MXN' && r.moneda !== 'XXX' && tc ? redondear(r.total * tc) : r.total;
  return {
    fecha: r.fecha,
    mes: r.fecha && /^\d{4}-\d{2}/.test(r.fecha) ? r.fecha.slice(0, 7) : '',
    serie: r.serie,
    folio: r.folio,
    uuid: r.timbre ? r.timbre.uuid : '',
    tipo: TIPOS[r.tipoDeComprobante] || r.tipoDeComprobante || '',
    version: r.version,
    emisorRfc: r.emisor ? r.emisor.rfc : '',
    emisorNombre: r.emisor ? r.emisor.nombre : '',
    emisorRegimen: r.emisor ? r.emisor.regimenFiscal : '',
    receptorRfc: r.receptor ? r.receptor.rfc : '',
    receptorNombre: r.receptor ? r.receptor.nombre : '',
    receptorRegimen: r.receptor ? r.receptor.regimenFiscalReceptor : '',
    usoCfdi: r.receptor ? describir('usoCFDI', r.receptor.usoCFDI) : '',
    metodoPago: r.metodoPago,
    formaPago: describir('formaPago', r.formaPago),
    moneda: r.moneda,
    tipoCambio: tc,
    subtotal: r.subTotal,
    descuento: r.descuento,
    iva16: tasa('16'),
    iva8: tasa('8'),
    ivaTotal: s.ivaTrasladado ?? 0,
    baseIva0: porTasa['0'] ? porTasa['0'].base : 0,
    baseExenta: s.ivaExentoBase ?? 0,
    ieps: s.iepsTrasladado ?? 0,
    isrRetenido: s.isrRetenido ?? 0,
    ivaRetenido: s.ivaRetenido ?? 0,
    iepsRetenido: s.iepsRetenido ?? 0,
    localesTrasladados: s.impuestosLocalesTrasladados ?? 0,
    localesRetenidos: s.impuestosLocalesRetenidos ?? 0,
    total: r.total,
    totalMxn: enPesos,
    montoPagos: r.pagos ? r.pagos.montoTotal : null,
    relacionados: r.relacionados.map((x) => `${x.tipoRelacion || ''}: ${x.uuid || ''}`).join('; '),
    fechaTimbrado: r.timbre ? r.timbre.fechaTimbrado : '',
    lugarExpedicion: r.lugarExpedicion,
    archivo,
    estatus: ESTATUS,
    avisos: r.avisos.map((a) => a.codigo).join(', '),
  };
}

/**
 * Quita los repetidos (mismo UUID) y separa lo que no es CFDI. Devuelve { cfdi: [{archivo, r}], avisos: [[...]] }.
 * registros: [{ archivo, r }] con r = leerCfdi(...), o { archivo, error } si el archivo no se pudo abrir.
 */
export function depurar(registros) {
  const vistos = new Map();
  const cfdi = [];
  const avisos = [];
  for (const reg of registros) {
    if (reg.error) {
      avisos.push([reg.archivo, '', 'NO_SE_ABRIO', reg.error, '']);
      continue;
    }
    const r = reg.r;
    const uuid = r.timbre && r.timbre.uuid;
    for (const a of r.avisos) avisos.push([reg.archivo, uuid || '', a.codigo, a.mensaje, a.ruta]);
    if (!r.ok) continue;
    if (uuid && vistos.has(uuid)) {
      avisos.push([reg.archivo, uuid, 'DUPLICADO', `El mismo UUID ya venía en «${vistos.get(uuid)}»; esta copia no se sumó.`, '']);
      continue;
    }
    if (uuid) vistos.set(uuid, reg.archivo);
    cfdi.push(reg);
  }
  return { cfdi, avisos };
}

function ordenar(cfdi) {
  return [...cfdi].sort((a, b) => (a.r.fecha || '').localeCompare(b.r.fecha || '') || a.archivo.localeCompare(b.archivo));
}

/**
 * Arma las hojas del libro.
 * opciones: { miRfc: 'EMP991331AB1' (separa emitidos y recibidos), columnas: [ids de COLUMNAS_COMPROBANTES] }
 */
export function construirHojas(registros, opciones = {}) {
  const miRfc = normalizarRfc(opciones.miRfc);
  const ids = opciones.columnas && opciones.columnas.length ? opciones.columnas : COLUMNAS_POR_OMISION;
  const elegidas = COLUMNAS_COMPROBANTES.filter((c) => ids.includes(c.id));
  const { cfdi, avisos } = depurar(registros);
  const lista = ordenar(cfdi);
  const conSentido = Boolean(miRfc);
  const sentidos = new Map(lista.map((x) => [x, sentidoDe(x.r, miRfc)]));
  const pre = (x) => (conSentido ? [sentidos.get(x)] : []);
  const colPre = conSentido ? [SENTIDO] : [];

  const hojas = [];
  const hojaComprobantes = (nombre, filtro) => ({
    nombre,
    columnas: elegidas.map(({ titulo, tipo, ancho }) => ({ titulo, tipo, ancho })),
    filas: lista.filter(filtro).map((x) => {
      const v = valoresComprobante(x.r, x.archivo);
      return elegidas.map((c) => v[c.id]);
    }),
  });
  if (conSentido) {
    hojas.push(hojaComprobantes('Emitidos', (x) => sentidos.get(x) === 'Emitido'));
    hojas.push(hojaComprobantes('Recibidos', (x) => sentidos.get(x) === 'Recibido'));
    if (lista.some((x) => sentidos.get(x) === 'De terceros')) hojas.push(hojaComprobantes('De terceros', (x) => sentidos.get(x) === 'De terceros'));
  } else {
    hojas.push(hojaComprobantes('Comprobantes', () => true));
  }

  // Conceptos
  const conceptos = [];
  for (const x of lista) {
    const r = x.r;
    r.conceptos.forEach((k, i) => {
      const ivas = k.traslados.filter((t) => t.impuesto === '002');
      const tasaIva = ivas.length === 0 ? '' : ivas.map((t) => ((t.tipoFactor || '').toLowerCase() === 'exento' ? 'Exento' : t.tasaOCuota === null ? '' : `${redondear(t.tasaOCuota * 100)} %`)).join(', ');
      conceptos.push([
        ...pre(x), r.fecha, r.timbre ? r.timbre.uuid : '', TIPOS[r.tipoDeComprobante] || r.tipoDeComprobante || '',
        r.emisor ? r.emisor.rfc : '', r.receptor ? r.receptor.rfc : '', i + 1, k.claveProdServ, k.noIdentificacion, k.descripcion,
        k.cantidad, k.claveUnidad, k.unidad, k.valorUnitario, k.importe, k.descuento, describir('objetoImp', k.objetoImp),
        suma(ivas, (t) => t.base), tasaIva, suma(ivas, (t) => t.importe),
        suma(k.traslados.filter((t) => t.impuesto === '003'), (t) => t.importe),
        suma(k.retenciones.filter((t) => t.impuesto === '001'), (t) => t.importe),
        suma(k.retenciones.filter((t) => t.impuesto === '002'), (t) => t.importe),
        x.archivo,
      ]);
    });
  }
  hojas.push({
    nombre: 'Conceptos',
    columnas: [...colPre, ...[
      ['Fecha', 'fechahora', 19], ['UUID (folio fiscal)', 'texto', 38], ['Tipo', 'texto', 10], ['RFC emisor', 'texto', 15],
      ['RFC receptor', 'texto', 15], ['Núm.', 'entero', 6], ['Clave producto o servicio', 'texto', 12], ['No. identificación', 'texto', 14],
      ['Descripción', 'texto', 44], ['Cantidad', 'tc', 10], ['Clave unidad', 'texto', 8], ['Unidad', 'texto', 10],
      ['Valor unitario', 'numero', 14], ['Importe', 'numero', 14], ['Descuento', 'numero', 12], ['Objeto de impuesto', 'texto', 24],
      ['Base IVA', 'numero', 14], ['Tasa IVA', 'texto', 9], ['IVA trasladado', 'numero', 13], ['IEPS trasladado', 'numero', 12],
      ['ISR retenido', 'numero', 12], ['IVA retenido', 'numero', 12], ['Archivo', 'texto', 30],
    ].map(([titulo, tipo, ancho]) => ({ titulo, tipo, ancho }))],
    filas: conceptos,
  });

  // Pagos: una fila por documento relacionado
  const pagos = [];
  for (const x of lista) {
    const r = x.r;
    if (!r.pagos) continue;
    for (const p of r.pagos.pagos) {
      const base = [
        ...pre(x), r.timbre ? r.timbre.uuid : '', r.fecha, r.emisor ? r.emisor.rfc : '', r.emisor ? r.emisor.nombre : '',
        r.receptor ? r.receptor.rfc : '', r.receptor ? r.receptor.nombre : '', p.fechaPago, describir('formaPago', p.formaDePagoP),
        p.monedaP, p.tipoCambioP, p.monto, p.numOperacion,
      ];
      const docs = p.documentos.length ? p.documentos : [null];
      for (const d of docs) {
        pagos.push([
          ...base,
          d ? d.idDocumento : '', d ? d.serie : '', d ? d.folio : '', d ? d.monedaDR : '',
          d ? (d.equivalenciaDR ?? d.tipoCambioDR) : null, d ? d.numParcialidad : null,
          d ? d.impSaldoAnt : null, d ? d.impPagado : null, d ? d.impSaldoInsoluto : null,
          d ? suma(d.traslados.filter((t) => t.impuesto === '002'), (t) => t.importe) : null,
          d ? suma(d.retenciones.filter((t) => t.impuesto === '001'), (t) => t.importe) : null,
          d ? suma(d.retenciones.filter((t) => t.impuesto === '002'), (t) => t.importe) : null,
          r.pagos.version, x.archivo,
        ]);
      }
    }
  }
  hojas.push({
    nombre: 'Pagos',
    columnas: [...colPre, ...[
      ['UUID del pago', 'texto', 38], ['Fecha de emisión', 'fechahora', 19], ['RFC emisor', 'texto', 15], ['Nombre emisor', 'texto', 30],
      ['RFC receptor', 'texto', 15], ['Nombre receptor', 'texto', 30], ['Fecha de pago', 'fechahora', 19], ['Forma de pago', 'texto', 36],
      ['Moneda del pago', 'texto', 8], ['Tipo de cambio del pago', 'tc', 11], ['Monto del pago', 'numero', 15], ['Número de operación', 'texto', 22],
      ['UUID de la factura que paga', 'texto', 38], ['Serie', 'texto', 8], ['Folio', 'texto', 10], ['Moneda de la factura', 'texto', 8],
      ['Equivalencia o tipo de cambio', 'tc', 11], ['Parcialidad', 'entero', 8], ['Saldo anterior', 'numero', 15], ['Importe pagado', 'numero', 15],
      ['Saldo insoluto', 'numero', 15], ['IVA trasladado del pago', 'numero', 13], ['ISR retenido del pago', 'numero', 13],
      ['IVA retenido del pago', 'numero', 13], ['Versión del complemento', 'texto', 8], ['Archivo', 'texto', 30],
    ].map(([titulo, tipo, ancho]) => ({ titulo, tipo, ancho }))],
    filas: pagos,
  });

  // Nómina: una fila por recibo
  const nomina = [];
  for (const x of lista) {
    const r = x.r;
    const nm = r.nomina;
    if (!nm) continue;
    const ded = nm.deducciones ? nm.deducciones.lista : [];
    const imss = suma(ded.filter((d) => d.tipoDeduccion === '001'), (d) => d.importe);
    const otras = redondear((nm.totalDeducciones || 0) - nm.isrRetenido - imss);
    nomina.push([
      ...pre(x), r.timbre ? r.timbre.uuid : '', nm.fechaPago, nm.fechaInicialPago, nm.fechaFinalPago, nm.numDiasPagados,
      nm.tipoNomina === 'O' ? 'Ordinaria' : nm.tipoNomina === 'E' ? 'Extraordinaria' : nm.tipoNomina || '',
      r.emisor ? r.emisor.rfc : '', nm.emisor ? nm.emisor.registroPatronal : '', r.receptor ? r.receptor.rfc : '',
      r.receptor ? r.receptor.nombre : '', nm.receptor ? nm.receptor.curp : '', nm.receptor ? nm.receptor.numSeguridadSocial : '',
      nm.receptor ? nm.receptor.numEmpleado : '', nm.receptor ? nm.receptor.departamento : '', nm.receptor ? nm.receptor.puesto : '',
      nm.receptor ? nm.receptor.salarioDiarioIntegrado : null, nm.totalPercepciones,
      nm.percepciones ? nm.percepciones.totalGravado : null, nm.percepciones ? nm.percepciones.totalExento : null,
      nm.totalDeducciones, nm.isrRetenido, imss, otras, nm.totalOtrosPagos, nm.subsidioCausado, r.total, x.archivo,
    ]);
  }
  hojas.push({
    nombre: 'Nómina',
    columnas: [...colPre, ...[
      ['UUID (folio fiscal)', 'texto', 38], ['Fecha de pago', 'fecha', 12], ['Periodo del', 'fecha', 12], ['Periodo al', 'fecha', 12],
      ['Días pagados', 'tc', 8], ['Tipo de nómina', 'texto', 13], ['RFC patrón', 'texto', 15], ['Registro patronal', 'texto', 14],
      ['RFC trabajador', 'texto', 15], ['Nombre trabajador', 'texto', 30], ['CURP', 'texto', 20], ['NSS', 'texto', 13],
      ['Núm. empleado', 'texto', 10], ['Departamento', 'texto', 18], ['Puesto', 'texto', 20], ['Salario diario integrado', 'numero', 12],
      ['Total percepciones', 'numero', 14], ['Percepciones gravadas', 'numero', 14], ['Percepciones exentas', 'numero', 14],
      ['Total deducciones', 'numero', 14], ['ISR retenido', 'numero', 13], ['Seguridad social', 'numero', 13],
      ['Otras deducciones', 'numero', 13], ['Otros pagos', 'numero', 12], ['Subsidio causado', 'numero', 12], ['Neto pagado', 'numero', 14],
      ['Archivo', 'texto', 30],
    ].map(([titulo, tipo, ancho]) => ({ titulo, tipo, ancho }))],
    filas: nomina,
  });

  // Resumen por mes y tipo, y por tipo en todo el periodo
  const grupos = new Map();
  const totalesTipo = new Map();
  for (const x of lista) {
    const v = valoresComprobante(x.r, x.archivo);
    const sentido = sentidos.get(x);
    for (const [mapa, clave, cab] of [[grupos, `${sentido}|${v.mes}|${v.tipo}`, [sentido, v.mes, v.tipo]], [totalesTipo, `${sentido}|${v.tipo}`, [sentido, 'Todo el periodo', v.tipo]]]) {
      if (!mapa.has(clave)) mapa.set(clave, { cab, n: 0, subtotal: 0, descuento: 0, iva: 0, ieps: 0, isr: 0, ivaRet: 0, locT: 0, locR: 0, total: 0, mxn: 0, pagos: 0 });
      const g = mapa.get(clave);
      g.n += 1;
      g.subtotal += v.subtotal || 0;
      g.descuento += v.descuento || 0;
      g.iva += v.ivaTotal || 0;
      g.ieps += v.ieps || 0;
      g.isr += v.isrRetenido || 0;
      g.ivaRet += v.ivaRetenido || 0;
      g.locT += v.localesTrasladados || 0;
      g.locR += v.localesRetenidos || 0;
      g.total += v.total || 0;
      g.mxn += v.totalMxn || 0;
      g.pagos += v.montoPagos || 0;
    }
  }
  const filaResumen = (g) => [
    ...(conSentido ? [g.cab[0]] : []), g.cab[1], g.cab[2], g.n, ...[g.subtotal, g.descuento, g.iva, g.ieps, g.isr, g.ivaRet, g.locT, g.locR, g.total, g.mxn, g.pagos].map(redondear),
  ];
  const orden = (a, b) => a.cab.join('|').localeCompare(b.cab.join('|'));
  const porMes = [...grupos.values()].sort(orden).map(filaResumen);
  const porTipo = [...totalesTipo.values()].sort(orden).map(filaResumen);
  const ancho = (conSentido ? 1 : 0) + 14;
  hojas.push({
    nombre: 'Resumen',
    columnas: [...colPre, ...[
      ['Mes', 'texto', 15], ['Tipo', 'texto', 10], ['CFDI', 'entero', 7], ['Subtotal', 'numero', 16], ['Descuento', 'numero', 14],
      ['IVA trasladado', 'numero', 15], ['IEPS trasladado', 'numero', 13], ['ISR retenido', 'numero', 14], ['IVA retenido', 'numero', 14],
      ['Locales trasladados', 'numero', 13], ['Locales retenidos', 'numero', 13], ['Total', 'numero', 16], ['Total en pesos', 'numero', 16],
      ['Monto de los pagos (pesos)', 'numero', 16],
    ].map(([titulo, tipo, ancho]) => ({ titulo, tipo, ancho }))],
    filas: [...porMes, Array(ancho).fill(null), ...porTipo],
    filtroHasta: porMes.length,
    negritasDesde: porMes.length + 1,
  });

  hojas.push({
    nombre: 'Avisos',
    columnas: [['Archivo', 'texto', 34], ['UUID', 'texto', 38], ['Código', 'texto', 22], ['Mensaje', 'texto', 110], ['Ruta en el XML', 'texto', 50]]
      .map(([titulo, tipo, ancho]) => ({ titulo, tipo, ancho })),
    filas: avisos,
  });

  return { hojas, estadistica: { leidos: registros.length, cfdi: lista.length, avisos: avisos.length, duplicados: avisos.filter((a) => a[2] === 'DUPLICADO').length } };
}

/** Hoja «Acerca de»: qué es el archivo y qué no se hizo. */
export function hojaAcercaDe({ fecha, leidos, cfdi, miRfc, version }) {
  const filas = [
    ['Generado por', 'xml-a-excel de Cumplida · https://cumplida.github.io/xml-a-excel/'],
    ['Fecha', fecha],
    ['Archivos leídos', String(leidos)],
    ['CFDI en el libro', String(cfdi)],
    ['Mi RFC', miRfc || 'No se indicó (no se separaron emitidos y recibidos)'],
    ['Lector', `cfdi-lector ${version}`],
    ['Estatus ante el SAT', 'No verificado: este libro no consulta al SAT si un CFDI está vigente o cancelado, ni valida el sello digital.'],
    ['Dónde se hizo', 'En su navegador. Los archivos no se enviaron a ningún servidor.'],
    ['Importes', 'Como vienen en cada XML, en su moneda; «Total en pesos» multiplica por el tipo de cambio del comprobante. Los egresos van en positivo.'],
  ];
  return { nombre: 'Acerca de', columnas: [{ titulo: 'Dato', tipo: 'texto', ancho: 22 }, { titulo: 'Valor', tipo: 'texto', ancho: 130 }], filas, sinFiltro: true };
}

/** Una hoja como CSV (UTF-8 con BOM, separado por comas, CRLF), como lo abre Excel en español de México. */
export function hojaACsv(hoja) {
  const esc = (v) => {
    if (v === null || v === undefined) return '';
    const s = typeof v === 'number' ? String(v) : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lineas = [hoja.columnas.map((c) => esc(c.titulo)).join(',')];
  for (const f of hoja.filas) lineas.push(f.map(esc).join(','));
  return '﻿' + lineas.join('\r\n') + '\r\n';
}
