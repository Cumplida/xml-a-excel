// Pruebas de xml-a-excel: de los XML de ejemplo (inventados) al libro, y del libro de vuelta a las sumas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { leerCfdi } from '../docs/lib/cfdi-lector.js';
import { construirHojas, hojaACsv, hojaAcercaDe, sentidoDe } from '../docs/convertir.js';
import { escribirXlsx, serialDeFecha, columna } from '../docs/xlsx.js';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const ejemplos = join(aqui, 'ejemplos');
const registros = readdirSync(ejemplos).filter((f) => f.endsWith('.xml')).sort().map((f) => ({ archivo: f, r: leerCfdi(readFileSync(join(ejemplos, f))) }));
const hoja = (hojas, nombre) => hojas.find((h) => h.nombre === nombre);
const col = (h, titulo) => h.filas.map((f) => f[h.columnas.findIndex((c) => c.titulo === titulo)]);
const sumar = (xs) => Math.round(xs.reduce((a, x) => a + (typeof x === 'number' ? x : 0), 0) * 100) / 100;

test('Las hojas tienen una fila por CFDI, por concepto, por documento pagado y por recibo', () => {
  const { hojas, estadistica } = construirHojas(registros);
  assert.deepEqual(hojas.map((h) => h.nombre), ['Comprobantes', 'Conceptos', 'Pagos', 'Nómina', 'Resumen', 'Avisos']);
  assert.equal(estadistica.cfdi, 9);
  assert.equal(hoja(hojas, 'Comprobantes').filas.length, 9);
  assert.equal(hoja(hojas, 'Conceptos').filas.length, 11);
  assert.equal(hoja(hojas, 'Pagos').filas.length, 3);
  assert.equal(hoja(hojas, 'Nómina').filas.length, 1);
  const c = hoja(hojas, 'Comprobantes');
  assert.equal(sumar(col(c, 'Total')), 11590 + 19066.66 + 3570 + 1160 + 1000 + 6450);
  assert.equal(sumar(col(c, 'IVA 16 %')), 1520 + 3200 + 480 + 160);
  assert.equal(sumar(col(c, 'ISR retenido')), 2000 + 650);
  assert.equal(sumar(col(c, 'Impuestos locales trasladados')), 90);
  assert.equal(sumar(col(c, 'Total en pesos')), 11590 + 19066.66 + 3570 + 1160 + 20500 + 6450);
  assert.ok(col(c, 'Estatus ante el SAT').every((x) => x === 'No verificado ante el SAT'));
  const p = hoja(hojas, 'Pagos');
  assert.deepEqual(col(p, 'Saldo insoluto'), [500, 9066.66, 0]);
  assert.equal(sumar(col(hoja(hojas, 'Nómina'), 'ISR retenido')), 650);
});

test('Con «mi RFC» separa emitidos, recibidos y de terceros', () => {
  const { hojas } = construirHojas(registros, { miRfc: 'emp991331ab1' });
  assert.equal(hoja(hojas, 'Emitidos').filas.length, 6);
  assert.equal(hoja(hojas, 'Recibidos').filas.length, 2);
  assert.equal(hoja(hojas, 'De terceros').filas.length, 1);
  assert.equal(hoja(hojas, 'Conceptos').columnas[0].titulo, 'Emitido o recibido');
  assert.equal(sentidoDe(registros[0].r, ''), '');
});

test('Elegir columnas y CSV con BOM', () => {
  const { hojas } = construirHojas(registros, { columnas: ['uuid', 'total'] });
  const c = hoja(hojas, 'Comprobantes');
  assert.deepEqual(c.columnas.map((x) => x.titulo), ['UUID (folio fiscal)', 'Total']);
  const csv = hojaACsv(c);
  assert.ok(csv.startsWith('﻿UUID (folio fiscal),Total\r\n'));
  assert.equal(csv.trim().split('\r\n').length, 10);
});

test('Repetidos y archivos que no son CFDI van a «Avisos»', () => {
  const dobles = [...registros, { archivo: 'copia.xml', r: registros[0].r }, { archivo: 'roto.xml', r: leerCfdi('no es xml') }, { archivo: 'x.xml', error: 'No se pudo abrir el archivo.' }];
  const { hojas, estadistica } = construirHojas(dobles);
  assert.equal(estadistica.cfdi, 9);
  assert.equal(estadistica.duplicados, 1);
  const codigos = col(hoja(hojas, 'Avisos'), 'Código');
  assert.ok(codigos.includes('DUPLICADO') && codigos.includes('NO_ES_XML') && codigos.includes('NO_SE_ABRIO'));
});

test('Fechas a número de serie de Excel y letras de columna', () => {
  assert.equal(serialDeFecha('1900-03-01'), 61);
  assert.equal(serialDeFecha('2026-01-15T12:00:00'), 46037.5);
  assert.equal(serialDeFecha('no'), null);
  assert.deepEqual([columna(0), columna(25), columna(26), columna(701), columna(702)], ['A', 'Z', 'AA', 'ZZ', 'AAA']);
});

test('El .xlsx se arma y se vuelve a abrir: hojas, encabezado fijo, filtro y cadenas compartidas', async () => {
  const { hojas } = construirHojas(registros);
  hojas.push(hojaAcercaDe({ fecha: '2026-12-01', leidos: 9, cfdi: 9, miRfc: '', version: '0.1.0' }));
  const bytes = await escribirXlsx(JSZip, hojas, { tipo: 'uint8array', fecha: new Date('2026-12-01T00:00:00Z') });
  const zip = await JSZip.loadAsync(bytes);
  const wb = await zip.file('xl/workbook.xml').async('string');
  assert.match(wb, /<sheet name="Comprobantes" sheetId="1"/);
  assert.match(wb, /<sheet name="Acerca de"/);
  const s1 = await zip.file('xl/worksheets/sheet1.xml').async('string');
  assert.match(s1, /state="frozen"/);
  assert.match(s1, /<autoFilter ref="A1:[A-Z]+10"\/>/);
  assert.equal((s1.match(/<row /g) || []).length, 10);
  const sst = await zip.file('xl/sharedStrings.xml').async('string');
  assert.match(sst, /No verificado ante el SAT/);
});

test('Con 300 XML generados, el Excel cuadra contra un lector independiente (pruebas/cuadrar.py)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'xml-a-excel-'));
  try {
    execFileSync(process.execPath, [join(aqui, 'generar-xml.mjs'), join(dir, 'xml'), '300', '11']);
    const regs = readdirSync(join(dir, 'xml')).map((f) => ({ archivo: f, r: leerCfdi(readFileSync(join(dir, 'xml', f))) }));
    const { hojas } = construirHojas(regs, { miRfc: 'MIA991331AB1' });
    writeFileSync(join(dir, 'libro.xlsx'), await escribirXlsx(JSZip, hojas, { tipo: 'uint8array' }));
    const salida = execFileSync('python3', [join(aqui, 'cuadrar.py'), join(dir, 'libro.xlsx'), join(dir, 'xml')], { encoding: 'utf8' });
    assert.doesNotMatch(salida, /FAIL/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
