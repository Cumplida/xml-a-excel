// Escritor mínimo de .xlsx (SpreadsheetML de Office Open XML) con encabezados fijos, filtros, anchos y formatos de
// número y fecha. Recibe JSZip (la biblioteca que arma el ZIP) para que el mismo código corra en el navegador y en Node.

const ESTILO = { texto: 0, encabezado: 1, numero: 2, fechahora: 3, fecha: 4, tc: 5, entero: 6, numeroNegrita: 7, textoNegrita: 8 };

const ESTILOS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="3"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd\\ hh:mm:ss"/><numFmt numFmtId="165" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="166" formatCode="#,##0.0000##"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF1A2B4A"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7E5E0"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF67645C"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="9">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

const NO_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;

function escapar(s) {
  return String(s).replace(NO_XML, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function columna(n) {
  let s = '';
  n += 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** «2026-01-15T10:30:00» o «2026-01-15» a número de serie de Excel (días desde 1899-12-30), sin zona horaria. */
export function serialDeFecha(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(texto || '');
  if (!m) return null;
  const [, a, me, d, h = '0', mi = '0', s = '0'] = m;
  const dias = Date.UTC(+a, +me - 1, +d) / 86400000;
  if (!Number.isFinite(dias)) return null;
  return dias + 25569 + (+h * 3600 + +mi * 60 + +s) / 86400;
}

function hojaXml(hoja, cadenas) {
  const idCadena = (s) => {
    let i = cadenas.mapa.get(s);
    if (i === undefined) {
      i = cadenas.lista.length;
      cadenas.lista.push(s);
      cadenas.mapa.set(s, i);
    }
    cadenas.usos += 1;
    return i;
  };
  const cols = hoja.columnas;
  const ultima = columna(Math.max(cols.length - 1, 0));
  const totalFilas = hoja.filas.length + 1;
  const partes = [];
  partes.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">');
  partes.push(`<dimension ref="A1:${ultima}${totalFilas}"/>`);
  partes.push('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>');
  partes.push('<sheetFormatPr defaultRowHeight="15"/>');
  partes.push('<cols>' + cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho || 12}" customWidth="1"/>`).join('') + '</cols>');
  partes.push('<sheetData>');
  partes.push('<row r="1" ht="46" customHeight="1">' + cols.map((c, i) => `<c r="${columna(i)}1" t="s" s="${ESTILO.encabezado}"><v>${idCadena(c.titulo)}</v></c>`).join('') + '</row>');
  const negritas = hoja.negritasDesde ?? Infinity;
  for (let f = 0; f < hoja.filas.length; f++) {
    const fila = hoja.filas[f];
    const r = f + 2;
    const enNegrita = f >= negritas;
    let celdas = '';
    for (let i = 0; i < cols.length; i++) {
      const v = fila[i];
      if (v === null || v === undefined || v === '') continue;
      const ref = `${columna(i)}${r}`;
      const tipo = cols[i].tipo;
      if (typeof v === 'number' && Number.isFinite(v)) {
        let s = tipo === 'entero' ? ESTILO.entero : tipo === 'tc' ? ESTILO.tc : ESTILO.numero;
        if (enNegrita && s === ESTILO.numero) s = ESTILO.numeroNegrita;
        celdas += `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
      } else if ((tipo === 'fecha' || tipo === 'fechahora') && typeof v === 'string' && serialDeFecha(v) !== null) {
        celdas += `<c r="${ref}" s="${tipo === 'fecha' ? ESTILO.fecha : ESTILO.fechahora}"><v>${serialDeFecha(v)}</v></c>`;
      } else {
        celdas += `<c r="${ref}" t="s"${enNegrita ? ` s="${ESTILO.textoNegrita}"` : ''}><v>${idCadena(String(v))}</v></c>`;
      }
    }
    partes.push(`<row r="${r}">${celdas}</row>`);
  }
  partes.push('</sheetData>');
  if (!hoja.sinFiltro) {
    const hasta = (hoja.filtroHasta ?? hoja.filas.length) + 1;
    partes.push(`<autoFilter ref="A1:${ultima}${Math.max(hasta, 1)}"/>`);
  }
  partes.push('<pageMargins left="0.5" right="0.5" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>');
  partes.push('<pageSetup orientation="landscape"/>');
  partes.push('</worksheet>');
  return partes.join('');
}

/**
 * Escribe el libro y devuelve lo que pida `tipo` (blob, uint8array…) de JSZip.generateAsync.
 * @param {*} JSZip la clase JSZip
 * @param {{nombre, columnas, filas, filtroHasta?, sinFiltro?, negritasDesde?}[]} hojas
 */
export async function escribirXlsx(JSZip, hojas, { tipo = 'blob', autor = 'xml-a-excel · Cumplida', fecha = new Date() } = {}) {
  const zip = new JSZip();
  const cadenas = { lista: [], mapa: new Map(), usos: 0 };
  const nombres = hojas.map((h) => h.nombre.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
  hojas.forEach((h, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, hojaXml(h, cadenas)));
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>');
  const iso = fecha.toISOString().replace(/\.\d{3}Z$/, 'Z');
  zip.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>CFDI</dc:title><dc:creator>${escapar(autor)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${iso}</dcterms:modified></cp:coreProperties>`);
  zip.file('docProps/app.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>xml-a-excel</Application></Properties>');
  const definidos = hojas.map((h, i) => {
    if (h.sinFiltro) return '';
    const hasta = (h.filtroHasta ?? h.filas.length) + 1;
    return `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${escapar(nombres[i]).replace(/'/g, "''")}'!$A$1:$${columna(Math.max(h.columnas.length - 1, 0))}$${hasta}</definedName>`;
  }).join('');
  zip.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'
    + nombres.map((n, i) => `<sheet name="${escapar(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')
    + '</sheets>' + (definidos ? `<definedNames>${definidos}</definedNames>` : '') + '</workbook>');
  zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
    + `<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
    + `<Relationship Id="rId${hojas.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`);
  zip.file('xl/styles.xml', ESTILOS_XML);
  zip.file('xl/sharedStrings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${cadenas.usos}" uniqueCount="${cadenas.lista.length}">`
    + cadenas.lista.map((s) => `<si><t xml:space="preserve">${escapar(s)}</t></si>`).join('') + '</sst>');
  return zip.generateAsync({ type: tipo, compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
