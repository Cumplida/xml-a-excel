// xml-a-excel: la página. Lee los XML (o ZIP) en el navegador, por lotes, y descarga el Excel o el CSV.
// No hace ninguna petición de red con los archivos: la política de seguridad de la página (connect-src 'none') lo impide.
import { leerCfdi, VERSION as VERSION_LECTOR } from './lib/cfdi-lector.js';
import { construirHojas, depurar, hojaAcercaDe, hojaACsv, sentidoDe, COLUMNAS_COMPROBANTES, COLUMNAS_POR_OMISION } from './convertir.js';
import { escribirXlsx } from './xlsx.js';

const $ = (id) => document.getElementById(id);
const zona = $('zona');
const entradaArchivos = $('archivos');
const entradaCarpeta = $('carpeta');
const progreso = $('progreso');
const barra = $('barra');
const textoProgreso = $('texto-progreso');
const resultado = $('resultado');
const cifras = $('cifras');
const vista = $('vista');
const miRfc = $('mi-rfc');
const ayudaRfc = $('ayuda-rfc');
const listaColumnas = $('lista-columnas');
const error = $('error');

const LOTE = 40;
const enteros = new Intl.NumberFormat('es-MX');
const pesos = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const TIPOS = { I: 'Ingreso', E: 'Egreso', T: 'Traslado', N: 'Nómina', P: 'Pago' };

let registros = [];
let omitidos = 0;
let ocupado = false;

function guardar(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento: no pasa nada */ }
}
function recuperar(clave, omision) {
  try { const v = localStorage.getItem(clave); return v ? JSON.parse(v) : omision; } catch { return omision; }
}

// --- Columnas ---------------------------------------------------------------------------------------------------
let columnas = recuperar('xml-a-excel:columnas', COLUMNAS_POR_OMISION).filter((id) => COLUMNAS_COMPROBANTES.some((c) => c.id === id));
if (!columnas.length) columnas = [...COLUMNAS_POR_OMISION];
function pintarColumnas() {
  listaColumnas.replaceChildren();
  const grupos = new Map();
  for (const c of COLUMNAS_COMPROBANTES) {
    if (!grupos.has(c.grupo)) grupos.set(c.grupo, []);
    grupos.get(c.grupo).push(c);
  }
  for (const [grupo, cols] of grupos) {
    const fs = document.createElement('fieldset');
    const lg = document.createElement('legend');
    lg.textContent = grupo;
    fs.append(lg);
    for (const c of cols) {
      const l = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = c.id;
      cb.checked = columnas.includes(c.id);
      cb.addEventListener('change', () => {
        columnas = COLUMNAS_COMPROBANTES.filter((x) => (x.id === c.id ? cb.checked : columnas.includes(x.id))).map((x) => x.id);
        guardar('xml-a-excel:columnas', columnas);
      });
      l.append(cb, ' ', c.titulo);
      fs.append(l);
    }
    listaColumnas.append(fs);
  }
}
$('columnas-todas').addEventListener('click', () => { columnas = COLUMNAS_COMPROBANTES.map((c) => c.id); guardar('xml-a-excel:columnas', columnas); pintarColumnas(); });
$('columnas-omision').addEventListener('click', () => { columnas = [...COLUMNAS_POR_OMISION]; guardar('xml-a-excel:columnas', columnas); pintarColumnas(); });
pintarColumnas();

// --- Mi RFC -----------------------------------------------------------------------------------------------------
function rfcElegido() {
  const v = miRfc.value.trim().toUpperCase();
  if (!v) return '';
  return /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(v) ? v : null;
}
miRfc.addEventListener('input', () => {
  const v = rfcElegido();
  ayudaRfc.textContent = v === null ? 'Ese RFC no tiene la forma de uno (12 o 13 caracteres).' : v ? `Se separarán en hojas «Emitidos» y «Recibidos» de ${v}.` : 'Opcional. Con él, el Excel separa emitidos y recibidos.';
  if (registros.length) pintarResultado();
});

// --- Lectura ----------------------------------------------------------------------------------------------------
function mostrarError(mensaje) {
  error.textContent = mensaje;
  error.hidden = !mensaje;
}

function esperarPintado() {
  return new Promise((r) => setTimeout(r, 0));
}

async function tareasDe(archivos) {
  const tareas = [];
  for (const f of archivos) {
    const nombre = f.webkitRelativePath || f.relativo || f.name;
    const bajo = f.name.toLowerCase();
    if (bajo.endsWith('.xml')) {
      tareas.push({ archivo: nombre, obtener: () => f.arrayBuffer() });
    } else if (bajo.endsWith('.zip')) {
      if (!window.JSZip) {
        registros.push({ archivo: nombre, error: 'No se pudo cargar el componente que abre los ZIP (JSZip). Revise su conexión y recargue la página.' });
        continue;
      }
      textoProgreso.textContent = `Abriendo ${f.name}…`;
      let zip;
      try {
        zip = await window.JSZip.loadAsync(f);
      } catch {
        registros.push({ archivo: nombre, error: 'El ZIP está dañado o no es un ZIP.' });
        continue;
      }
      zip.forEach((ruta, entrada) => {
        if (entrada.dir) return;
        const b = ruta.toLowerCase();
        if (b.endsWith('.xml')) tareas.push({ archivo: `${f.name} › ${ruta}`, obtener: () => entrada.async('uint8array') });
        else if (b.endsWith('.zip')) registros.push({ archivo: `${f.name} › ${ruta}`, error: 'Es un ZIP dentro del ZIP: ábralo primero y suelte su contenido.' });
        else omitidos += 1;
      });
    } else {
      omitidos += 1;
    }
  }
  return tareas;
}

async function procesar(archivos) {
  if (ocupado || !archivos.length) return;
  ocupado = true;
  mostrarError('');
  document.body.dataset.estado = 'leyendo';
  progreso.hidden = false;
  barra.value = 0;
  const inicio = performance.now();
  try {
    const tareas = await tareasDe(archivos);
    for (let i = 0; i < tareas.length; i += LOTE) {
      const lote = tareas.slice(i, i + LOTE);
      for (const t of lote) {
        try {
          registros.push({ archivo: t.archivo, r: leerCfdi(await t.obtener()) });
        } catch {
          registros.push({ archivo: t.archivo, error: 'No se pudo abrir el archivo.' });
        }
      }
      const hechos = Math.min(i + LOTE, tareas.length);
      barra.value = Math.round((hechos / tareas.length) * 100);
      textoProgreso.textContent = `Leyendo ${enteros.format(hechos)} de ${enteros.format(tareas.length)} archivos…`;
      await esperarPintado();
    }
    const segundos = (performance.now() - inicio) / 1000;
    textoProgreso.textContent = `Listo: ${enteros.format(tareas.length)} archivos leídos en ${segundos.toFixed(1)} s.`;
    document.body.dataset.segundos = segundos.toFixed(2);
    pintarResultado();
  } catch (e) {
    mostrarError(`No se pudieron leer los archivos: ${e && e.message ? e.message : e}`);
  } finally {
    ocupado = false;
    document.body.dataset.estado = registros.length ? 'listo' : 'vacio';
  }
}

// Carpetas soltadas: se recorren con la API de entradas del navegador.
async function archivosDeEntrada(entrada, ruta = '') {
  if (entrada.isFile) {
    return new Promise((res) => entrada.file((f) => { f.relativo = ruta + f.name; res([f]); }, () => res([])));
  }
  if (entrada.isDirectory) {
    const lector = entrada.createReader();
    const todos = [];
    for (;;) {
      const tanda = await new Promise((res) => lector.readEntries(res, () => res([])));
      if (!tanda.length) break;
      for (const e of tanda) todos.push(...(await archivosDeEntrada(e, `${ruta}${entrada.name}/`)));
    }
    return todos;
  }
  return [];
}

zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('encima'); });
zona.addEventListener('dragleave', () => zona.classList.remove('encima'));
zona.addEventListener('drop', async (e) => {
  e.preventDefault();
  zona.classList.remove('encima');
  const items = [...(e.dataTransfer.items || [])];
  const entradas = items.map((it) => (it.webkitGetAsEntry ? it.webkitGetAsEntry() : null));
  if (entradas.some((x) => x && x.isDirectory)) {
    const archivos = [];
    for (const en of entradas) if (en) archivos.push(...(await archivosDeEntrada(en)));
    procesar(archivos);
  } else {
    procesar([...e.dataTransfer.files]);
  }
});
entradaArchivos.addEventListener('change', () => { procesar([...entradaArchivos.files]); entradaArchivos.value = ''; });
entradaCarpeta.addEventListener('change', () => { procesar([...entradaCarpeta.files]); entradaCarpeta.value = ''; });
$('elegir-carpeta').addEventListener('click', () => entradaCarpeta.click());

// --- Resultado --------------------------------------------------------------------------------------------------
function opciones() {
  const rfc = rfcElegido();
  return { miRfc: rfc || '', columnas };
}

function pintarResultado() {
  const { hojas, estadistica } = construirHojas(registros, opciones());
  resultado.hidden = false;
  const porTipo = new Map();
  for (const reg of registros) {
    if (!reg.r || !reg.r.ok) continue;
    const t = TIPOS[reg.r.tipoDeComprobante] || 'Otro';
    porTipo.set(t, (porTipo.get(t) || 0) + 1);
  }
  const conAvisos = new Set(registros.filter((x) => x.error || (x.r && x.r.avisos.length)).map((x) => x.archivo)).size;
  cifras.replaceChildren();
  const filas = [
    ['Archivos leídos', enteros.format(registros.length)],
    ['CFDI en el Excel', enteros.format(estadistica.cfdi)],
    ...[...porTipo].map(([t, n]) => [`  ${t}`, enteros.format(n)]),
    ['Repetidos (mismo UUID, no se suman)', enteros.format(estadistica.duplicados)],
    ['Archivos con avisos (hoja «Avisos»)', enteros.format(conAvisos)],
  ];
  if (omitidos) filas.push(['Archivos que no son XML (se omitieron)', enteros.format(omitidos)]);
  for (const [k, v] of filas) {
    const dt = document.createElement('dt');
    dt.textContent = k.trim();
    if (k.startsWith('  ')) dt.className = 'sub';
    const dd = document.createElement('dd');
    dd.textContent = v;
    cifras.append(dt, dd);
  }
  document.body.dataset.leidos = String(registros.length);
  document.body.dataset.cfdi = String(estadistica.cfdi);
  // Vista previa: las primeras filas de la primera hoja
  const primera = hojas[0];
  const quiero = ['Fecha', 'Tipo', 'RFC emisor', 'RFC receptor', 'Total', 'UUID (folio fiscal)'];
  const idx = quiero.map((t) => primera.columnas.findIndex((c) => c.titulo === t)).filter((i) => i >= 0);
  const tabla = document.createElement('table');
  const cab = document.createElement('tr');
  for (const i of idx) { const th = document.createElement('th'); th.textContent = primera.columnas[i].titulo; if (primera.columnas[i].tipo === 'numero') th.className = 'n'; cab.append(th); }
  tabla.append(cab);
  for (const f of primera.filas.slice(0, 8)) {
    const tr = document.createElement('tr');
    for (const i of idx) {
      const td = document.createElement('td');
      const v = f[i];
      if (typeof v === 'number') { td.textContent = pesos.format(v); td.className = 'n'; } else td.textContent = primera.columnas[i].tipo === 'fechahora' ? (v || '').replace('T', ' ') : v || '';
      tr.append(td);
    }
    tabla.append(tr);
  }
  const titulo = document.createElement('p');
  titulo.className = 'nota';
  titulo.textContent = primera.filas.length ? `Vista previa de la hoja «${primera.nombre}» (${enteros.format(primera.filas.length)} filas; se muestran ${Math.min(8, primera.filas.length)}):` : `La hoja «${primera.nombre}» quedó vacía.`;
  vista.replaceChildren(titulo, tabla);
}

function descargar(contenido, nombre, tipo) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function nombreBase() {
  const hoy = new Date();
  const f = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  const rfc = rfcElegido();
  return rfc ? `cfdi-${rfc}-${f}` : `cfdi-${f}`;
}

function hojasConAcercaDe() {
  const op = opciones();
  const { hojas, estadistica } = construirHojas(registros, op);
  const ahora = new Date();
  hojas.push(hojaAcercaDe({ fecha: ahora.toLocaleString('es-MX'), leidos: estadistica.leidos, cfdi: estadistica.cfdi, miRfc: op.miRfc, version: VERSION_LECTOR }));
  return hojas;
}

async function conBoton(boton, texto, trabajo) {
  if (ocupado) return;
  ocupado = true;
  const antes = boton.textContent;
  boton.disabled = true;
  boton.textContent = texto;
  mostrarError('');
  await esperarPintado();
  try {
    await trabajo();
  } catch (e) {
    mostrarError(`No se pudo armar el archivo: ${e && e.message ? e.message : e}`);
  } finally {
    boton.disabled = false;
    boton.textContent = antes;
    ocupado = false;
  }
}

$('bajar-excel').addEventListener('click', (e) => conBoton(e.currentTarget, 'Armando el Excel…', async () => {
  if (!window.JSZip) throw new Error('no se cargó el componente que arma el Excel (JSZip); revise su conexión y recargue la página');
  const blob = await escribirXlsx(window.JSZip, hojasConAcercaDe());
  descargar(blob, `${nombreBase()}.xlsx`);
  document.body.dataset.descargas = String(Number(document.body.dataset.descargas || 0) + 1);
}));

$('bajar-csv').addEventListener('click', (e) => conBoton(e.currentTarget, 'Armando el CSV…', async () => {
  const op = opciones();
  const { hojas } = construirHojas(registros, { columnas: op.columnas });
  const hoja = hojas[0];
  if (op.miRfc) {
    const { cfdi } = depurar(registros);
    const orden = [...cfdi].sort((a, b) => (a.r.fecha || '').localeCompare(b.r.fecha || '') || a.archivo.localeCompare(b.archivo));
    hoja.columnas = [{ titulo: 'Emitido o recibido', tipo: 'texto' }, ...hoja.columnas];
    hoja.filas = hoja.filas.map((f, i) => [sentidoDe(orden[i].r, op.miRfc), ...f]);
  }
  descargar(hojaACsv(hoja), `${nombreBase()}.csv`, 'text/csv;charset=utf-8');
}));

$('bajar-csv-todo').addEventListener('click', (e) => conBoton(e.currentTarget, 'Armando los CSV…', async () => {
  if (!window.JSZip) throw new Error('no se cargó el componente que arma el ZIP (JSZip); revise su conexión y recargue la página');
  const zip = new window.JSZip();
  for (const h of hojasConAcercaDe()) zip.file(`${h.nombre}.csv`, hojaACsv(h));
  descargar(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `${nombreBase()}-csv.zip`);
}));

$('limpiar').addEventListener('click', () => {
  if (ocupado) return;
  registros = [];
  omitidos = 0;
  resultado.hidden = true;
  progreso.hidden = true;
  document.body.dataset.estado = 'vacio';
});

if (!window.JSZip) mostrarError('No se cargó el componente que abre los ZIP y arma el Excel (JSZip, desde cdnjs). Puede leer XML sueltos, pero para descargar necesita recargar la página con conexión.');
document.body.dataset.estado = 'vacio';
