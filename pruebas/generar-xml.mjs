// Genera N CFDI de EJEMPLO INVENTADOS (RFC con fechas imposibles, UUID inventados, sellos falsos) para probar la
// herramienta con muchos archivos. Uso: node pruebas/generar-xml.mjs <carpeta> [cantidad=2000] [semilla=7]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [carpeta, cantidadTxt = '2000', semillaTxt = '7'] = process.argv.slice(2);
if (!carpeta) {
  console.error('Uso: node pruebas/generar-xml.mjs <carpeta> [cantidad] [semilla]');
  process.exit(2);
}
const cantidad = Number(cantidadTxt);
let semilla = Number(semillaTxt);
// mulberry32: azar reproducible con enteros de 32 bits (sin perder precisión).
const azar = () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const entre = (a, b) => a + Math.floor(azar() * (b - a + 1));
const centavos = (c) => (c / 100).toFixed(2);

const MIO = { rfc: 'MIA991331AB1', nombre: 'MI EMPRESA DE EJEMPLO', regimen: '601' };
const OTROS = Array.from({ length: 25 }, (_, i) => ({ rfc: `OTR9913${String(31 + (i % 60)).padStart(2, '0')}A${String.fromCharCode(65 + (i % 26))}${i % 10}`, nombre: `PROVEEDOR O CLIENTE ${i + 1} DE EJEMPLO`, regimen: i % 3 ? '601' : '612' }));
const uuid = (n) => `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`;
const fecha = () => `2026-${String(entre(1, 6)).padStart(2, '0')}-${String(entre(1, 28)).padStart(2, '0')}T${String(entre(8, 19)).padStart(2, '0')}:${String(entre(0, 59)).padStart(2, '0')}:00`;
const TFD = (u, f) => `<tfd:TimbreFiscalDigital Version="1.1" UUID="${u}" FechaTimbrado="${f}" RfcProvCertif="PAC991331AA1" SelloCFD="SELLO-FALSO-DE-EJEMPLO" NoCertificadoSAT="00000000000000000000" SelloSAT="SELLO-SAT-FALSO-DE-EJEMPLO"/>`;
const CAB = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- CFDI DE EJEMPLO INVENTADO por Cumplida para pruebas de xml-a-excel. No es un comprobante real ni sirve ante el SAT. -->\n';
const NS = 'xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital" xmlns:pago20="http://www.sat.gob.mx/Pagos20" xmlns:nomina12="http://www.sat.gob.mx/nomina12"';
const COMUN = 'NoCertificado="00000000000000000000" Certificado="CERTIFICADO-FALSO-DE-EJEMPLO" Sello="SELLO-FALSO-DE-EJEMPLO" Exportacion="01" LugarExpedicion="45010"';
const partes = (e, r, uso, regRec = r.regimen) => `<cfdi:Emisor Rfc="${e.rfc}" Nombre="${e.nombre}" RegimenFiscal="${e.regimen}"/><cfdi:Receptor Rfc="${r.rfc}" Nombre="${r.nombre}" DomicilioFiscalReceptor="45010" RegimenFiscalReceptor="${regRec}" UsoCFDI="${uso}"/>`;

function factura(n, tipo) {
  const emitida = azar() < 0.5;
  const otro = OTROS[entre(0, OTROS.length - 1)];
  const [e, r] = emitida ? [MIO, otro] : [otro, MIO];
  const f = fecha();
  let sub = 0;
  let iva = 0;
  const conceptos = [];
  const traslados = new Map();
  for (let k = 0, m = entre(1, 4); k < m; k++) {
    const imp = entre(100, 500000);
    const tasa0 = azar() < 0.2;
    const ivac = tasa0 ? 0 : Math.round(imp * 0.16);
    sub += imp;
    iva += ivac;
    const t = tasa0 ? '0.000000' : '0.160000';
    const g = traslados.get(t) || { base: 0, imp: 0 };
    g.base += imp;
    g.imp += ivac;
    traslados.set(t, g);
    conceptos.push(`<cfdi:Concepto ClaveProdServ="${tasa0 ? '50181900' : '80101500'}" Cantidad="1" ClaveUnidad="E48" Descripcion="Concepto ${k + 1} de ejemplo" ValorUnitario="${centavos(imp)}" Importe="${centavos(imp)}" ObjetoImp="02"><cfdi:Impuestos><cfdi:Traslados><cfdi:Traslado Base="${centavos(imp)}" Impuesto="002" TipoFactor="Tasa" TasaOCuota="${t}" Importe="${centavos(ivac)}"/></cfdi:Traslados></cfdi:Impuestos></cfdi:Concepto>`);
  }
  const tr = [...traslados].map(([t, g]) => `<cfdi:Traslado Base="${centavos(g.base)}" Impuesto="002" TipoFactor="Tasa" TasaOCuota="${t}" Importe="${centavos(g.imp)}"/>`).join('');
  const total = sub + iva;
  return `${CAB}<cfdi:Comprobante ${NS} Version="4.0" Serie="${tipo}" Folio="${n}" Fecha="${f}" FormaPago="03" MetodoPago="PUE" SubTotal="${centavos(sub)}" Moneda="MXN" Total="${centavos(total)}" TipoDeComprobante="${tipo}" ${COMUN}>${tipo === 'E' ? `<cfdi:CfdiRelacionados TipoRelacion="01"><cfdi:CfdiRelacionado UUID="${uuid(1)}"/></cfdi:CfdiRelacionados>` : ''}${partes(e, r, tipo === 'E' ? 'G02' : 'G03')}<cfdi:Conceptos>${conceptos.join('')}</cfdi:Conceptos><cfdi:Impuestos TotalImpuestosTrasladados="${centavos(iva)}"><cfdi:Traslados>${tr}</cfdi:Traslados></cfdi:Impuestos><cfdi:Complemento>${TFD(uuid(n), f)}</cfdi:Complemento></cfdi:Comprobante>\n`;
}

function pago(n) {
  const otro = OTROS[entre(0, OTROS.length - 1)];
  const f = fecha();
  const docs = [];
  let monto = 0;
  for (let k = 0, m = entre(1, 2); k < m; k++) {
    const ant = entre(10000, 300000);
    const pagado = Math.min(ant, entre(5000, 300000));
    monto += pagado;
    docs.push(`<pago20:DoctoRelacionado IdDocumento="${uuid(100000 + n * 10 + k)}" MonedaDR="MXN" EquivalenciaDR="1" NumParcialidad="${entre(1, 3)}" ImpSaldoAnt="${centavos(ant)}" ImpPagado="${centavos(pagado)}" ImpSaldoInsoluto="${centavos(ant - pagado)}" ObjetoImpDR="01"/>`);
  }
  return `${CAB}<cfdi:Comprobante ${NS} Version="4.0" Serie="P" Folio="${n}" Fecha="${f}" SubTotal="0" Moneda="XXX" Total="0" TipoDeComprobante="P" ${COMUN}>${partes(MIO, otro, 'CP01')}<cfdi:Conceptos><cfdi:Concepto ClaveProdServ="84111506" Cantidad="1" ClaveUnidad="ACT" Descripcion="Pago" ValorUnitario="0" Importe="0" ObjetoImp="01"/></cfdi:Conceptos><cfdi:Complemento><pago20:Pagos Version="2.0"><pago20:Totales MontoTotalPagos="${centavos(monto)}"/><pago20:Pago FechaPago="${f}" FormaDePagoP="03" MonedaP="MXN" TipoCambioP="1" Monto="${centavos(monto)}">${docs.join('')}</pago20:Pago></pago20:Pagos>${TFD(uuid(n), f)}</cfdi:Complemento></cfdi:Comprobante>\n`;
}

function nomina(n) {
  const f = fecha();
  const sueldo = entre(300000, 1500000);
  const exento = entre(0, 20000);
  const isr = Math.round(sueldo * 0.12);
  const imss = Math.round(sueldo * 0.025);
  const ded = isr + imss;
  const per = sueldo + exento;
  const trab = { rfc: `TRA9913${String(31 + (n % 60)).padStart(2, '0')}AB${n % 10}`, nombre: `TRABAJADOR ${n} DE EJEMPLO`, regimen: '605' };
  return `${CAB}<cfdi:Comprobante ${NS} Version="4.0" Serie="N" Folio="${n}" Fecha="${f}" FormaPago="99" MetodoPago="PUE" SubTotal="${centavos(per)}" Descuento="${centavos(ded)}" Moneda="MXN" Total="${centavos(per - ded)}" TipoDeComprobante="N" ${COMUN}>${partes(MIO, trab, 'CN01')}<cfdi:Conceptos><cfdi:Concepto ClaveProdServ="84111505" Cantidad="1" ClaveUnidad="ACT" Descripcion="Pago de nómina" ValorUnitario="${centavos(per)}" Importe="${centavos(per)}" Descuento="${centavos(ded)}" ObjetoImp="01"/></cfdi:Conceptos><cfdi:Complemento><nomina12:Nomina Version="1.2" TipoNomina="O" FechaPago="${f.slice(0, 10)}" FechaInicialPago="${f.slice(0, 8)}01" FechaFinalPago="${f.slice(0, 10)}" NumDiasPagados="15.000" TotalPercepciones="${centavos(per)}" TotalDeducciones="${centavos(ded)}"><nomina12:Emisor RegistroPatronal="Z0000000000"/><nomina12:Receptor Curp="TRAB991331HJCRRR0${n % 10}" NumSeguridadSocial="00000000000" TipoContrato="01" TipoRegimen="02" NumEmpleado="${n}" PeriodicidadPago="04" ClaveEntFed="JAL"/><nomina12:Percepciones TotalSueldos="${centavos(per)}" TotalGravado="${centavos(sueldo)}" TotalExento="${centavos(exento)}"><nomina12:Percepcion TipoPercepcion="001" Clave="P001" Concepto="Sueldo" ImporteGravado="${centavos(sueldo)}" ImporteExento="0.00"/><nomina12:Percepcion TipoPercepcion="010" Clave="P010" Concepto="Premio de puntualidad" ImporteGravado="0.00" ImporteExento="${centavos(exento)}"/></nomina12:Percepciones><nomina12:Deducciones TotalOtrasDeducciones="${centavos(imss)}" TotalImpuestosRetenidos="${centavos(isr)}"><nomina12:Deduccion TipoDeduccion="001" Clave="D001" Concepto="Seguridad social" Importe="${centavos(imss)}"/><nomina12:Deduccion TipoDeduccion="002" Clave="D002" Concepto="ISR" Importe="${centavos(isr)}"/></nomina12:Deducciones></nomina12:Nomina>${TFD(uuid(n), f)}</cfdi:Complemento></cfdi:Comprobante>\n`;
}

mkdirSync(carpeta, { recursive: true });
for (let n = 1; n <= cantidad; n++) {
  const x = azar();
  const xml = x < 0.7 ? factura(n, 'I') : x < 0.8 ? factura(n, 'E') : x < 0.9 ? pago(n) : nomina(n);
  writeFileSync(join(carpeta, `${uuid(n)}.xml`), xml);
}
console.log(`${cantidad} CFDI de ejemplo en ${carpeta} (mi RFC: ${MIO.rfc})`);
