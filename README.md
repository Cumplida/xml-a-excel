<!-- cumplida:cabecera -->
<p align="center">
  <a href="https://cumplida.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/marca/logo-oscuro.svg">
      <img src=".github/marca/logo-claro.svg" alt="Cumplida" width="176">
    </picture>
  </a>
</p>

<h1 align="center">xml-a-excel</h1>

<p align="center">Convierte los XML de sus CFDI, sueltos o en ZIP, a un Excel con comprobantes, conceptos, pagos, nómina y resumen por mes. En su navegador, sin subir nada.</p>

<p align="center">
  <a href="https://github.com/Cumplida/xml-a-excel/actions/workflows/ci.yml"><img alt="Pruebas" src="https://img.shields.io/github/actions/workflow/status/Cumplida/xml-a-excel/ci.yml?branch=main&label=pruebas&style=flat-square&labelColor=67645c&color=1a2b4a"></a>
  <a href="https://github.com/Cumplida/xml-a-excel/blob/main/LICENSE"><img alt="Licencia" src="https://img.shields.io/badge/licencia-MIT-1a2b4a?style=flat-square&labelColor=67645c"></a>
  <a href="https://github.com/Cumplida/xml-a-excel/blob/main/CHANGELOG.md"><img alt="Versión" src="https://img.shields.io/github/package-json/v/Cumplida/xml-a-excel?label=versi%C3%B3n&style=flat-square&labelColor=67645c&color=1a2b4a"></a>
</p>

<p align="center">
  <a href="https://cumplida.github.io/xml-a-excel/">Abrir la herramienta</a> ·
  <a href="#qué-trae-el-excel">Qué trae el Excel</a> ·
  <a href="#privacidad">Privacidad</a> ·
  <a href="#límites">Límites</a>
</p>
<!-- /cumplida:cabecera -->

## Para qué sirve y para quién

**[Abra la herramienta: cumplida.github.io/xml-a-excel](https://cumplida.github.io/xml-a-excel/)**

Convierte los XML de sus CFDI en un Excel ordenado, sin instalar nada y sin subir sus archivos a ningún lado. Suelte uno
o miles de XML, una carpeta o el ZIP que descargó del SAT, y descargue el libro. Para el contador que necesita revisar
las facturas emitidas y recibidas de un cliente, cuadrar el IVA del mes, ver qué facturas pagó un complemento de pago o
sacar los totales de una nómina.

- **Qué hace:** lee CFDI 4.0 y 3.3 (ingresos, egresos, pagos, nómina y traslados) y arma hojas de comprobantes,
  conceptos, pagos, nómina, resumen por mes y avisos.
- **Qué no hace:** no descarga sus XML del SAT, no verifica si un CFDI está vigente o cancelado y no valida el sello.
- **Dónde ocurre:** en su navegador. Ningún archivo sale de su computadora (vea [Privacidad](#privacidad)).

## Uso en cinco líneas

1. Abra [cumplida.github.io/xml-a-excel](https://cumplida.github.io/xml-a-excel/).
2. Suelte sus XML, la carpeta o el ZIP (o elíjalos con el botón; en el teléfono también funciona).
3. Si quiere separar emitidos y recibidos, escriba su RFC.
4. Descargue el Excel (o el CSV).
5. Revise la hoja «Avisos»: ahí está lo que no se pudo leer y los repetidos.

### Para quien programa

La lectura la hace [cfdi-lector](https://github.com/Cumplida/cfdi-lector) (JavaScript y Python, sin dependencias),
copiado a `docs/lib/` en una versión fija. Las hojas las arma [`docs/convertir.js`](docs/convertir.js) y el `.xlsx` lo
escribe [`docs/xlsx.js`](docs/xlsx.js), un generador propio de SpreadsheetML. Los dos corren igual en Node.

## Demostración en línea

[cumplida.github.io/xml-a-excel](https://cumplida.github.io/xml-a-excel/) es la herramienta misma: una página
estática en GitHub Pages, sin servidor detrás.

## Qué trae el Excel

| Hoja | Una fila por | Columnas |
| --- | --- | --- |
| Comprobantes | CFDI | Fecha, mes, serie, folio, UUID, tipo, RFC y nombre de emisor y receptor, uso del CFDI, método y forma de pago, moneda, tipo de cambio, subtotal, descuento, IVA 16 %, IVA 8 %, IVA trasladado total, base de IVA 0 %, base exenta, IEPS, ISR retenido, IVA retenido, impuestos locales trasladados y retenidos, total, total en pesos, monto de los pagos, CFDI relacionados, archivo, «No verificado ante el SAT» y avisos. Se pueden elegir; otras (versión, regímenes, fecha de timbrado, IEPS retenido, lugar de expedición) se agregan. |
| Emitidos / Recibidos | CFDI | Las mismas, separadas si escribe su RFC (y «De terceros» si alguno no es suyo). |
| Conceptos | concepto | Clave de producto o servicio, descripción, cantidad, unidad, valor unitario, importe, descuento, objeto de impuesto, base y tasa de IVA, IVA, IEPS, ISR e IVA retenidos. |
| Pagos | factura pagada | Pago (fecha, forma, moneda, tipo de cambio, monto, número de operación), factura que paga, parcialidad, saldo anterior, importe pagado, saldo insoluto e impuestos del pago. |
| Nómina | recibo | Periodo, días, trabajador (RFC, CURP, NSS, número de empleado, puesto), percepciones gravadas y exentas, deducciones, ISR retenido, seguridad social, otros pagos, subsidio causado y neto. |
| Resumen | mes y tipo | Número de CFDI y sumas de subtotal, descuento, IVA, IEPS, retenciones, impuestos locales y total; abajo, por tipo en todo el periodo. |
| Avisos | aviso | Archivo, UUID, código y mensaje de lo que no se pudo leer o no cuadra (total, saldo de un pago), repetidos y archivos dañados. |
| Acerca de | dato | Cuándo y con qué versión se generó, y qué no se verificó. |

Encabezados fijos, filtros, fechas como fechas de Excel, montos con formato de miles y dos decimales, y anchos de
columna. Los importes van como vienen en cada XML, en su moneda; los egresos, en positivo; «Total en pesos» multiplica
por el tipo de cambio del comprobante. Un CFDI repetido (mismo UUID) se cuenta una vez y se anota en «Avisos».

## Privacidad

Todo ocurre en su navegador y es comprobable:

- La página es estática (GitHub Pages) y no tiene servidor propio ni analítica.
- Su política de seguridad (`Content-Security-Policy`, en la cabecera de [`docs/index.html`](docs/index.html)) declara
  `connect-src 'none'` y `form-action 'none'`: el navegador le prohíbe hacer peticiones con datos o enviar formularios.
- Lo único que descarga de fuera es [JSZip 3.10.1](https://cdnjs.com/libraries/jszip/3.10.1) desde cdnjs, con su
  huella de integridad (SRI); la tipografía va en el mismo sitio.
- Antes de publicar cada versión se recorre con un navegador automatizado que registra cada petición: sólo salen las
  de la página, la tipografía y JSZip, ninguna con el contenido de los archivos.

## Rendimiento

Lee por lotes de 40 archivos con una barra de avance, sin colgar la pestaña. Se prueba con 2,000 XML generados
(`pruebas/generar-xml.mjs`): el tiempo medido está en el [registro de cambios](CHANGELOG.md).

## Fundamento legal

Textos leídos el 1 de diciembre de 2026 en la [Biblioteca fiscal de Cumplida](https://github.com/Cumplida/biblioteca-fiscal-mcp):
los artículos 29 (vigente desde el 1 de enero de 2022, DOF del 12 de noviembre de 2021) y 29-A (vigente desde el 1 de
enero de 2026, DOF del 7 de noviembre de 2025) del Código Fiscal de la Federación, que obligan a expedir el CFDI con los
requisitos y las especificaciones técnicas que publica el SAT (Anexo 20 de la Resolución Miscelánea Fiscal y sus
esquemas). Los nombres de los campos y los catálogos siguen esos esquemas; el detalle está en
[cfdi-lector](https://github.com/Cumplida/cfdi-lector#fundamento-legal).

## Límites

- **No consulta al SAT:** cada fila dice «No verificado ante el SAT». Un CFDI cancelado se ve igual que uno vigente.
- No valida el sello digital ni el certificado; un XML alterado se lee igual.
- No descarga los XML del SAT: usted los trae (de la descarga masiva del SAT, de su proveedor o de su correo).
- No lee CFDI de retenciones ni los complementos que no son pago, nómina o impuestos locales (los nombra en el JSON
  del lector, no en el Excel).
- Un ZIP dentro de otro ZIP no se abre: se avisa.
- Con decenas de miles de XML, el límite es la memoria de su navegador.

## Cómo citar

> Cumplida (2026). *xml-a-excel: conversión de CFDI a Excel en el navegador* (versión 0.1.0). https://github.com/Cumplida/xml-a-excel

También en [`CITATION.cff`](CITATION.cff).

## Desarrollo

```sh
npm install                                    # sólo JSZip, para las pruebas en Node
npm test                                       # hojas, .xlsx y cuadre con 300 XML generados
node pruebas/generar-xml.mjs /ruta/xml 2000    # 2,000 CFDI de ejemplo inventados
python3 pruebas/cuadrar.py libro.xlsx /ruta/xml  # el Excel cuadra con los XML (lector independiente)
python3 -m http.server -d docs 8080            # la página en http://localhost:8080
python3 herramientas/actualizar-lector.py v0.1.0   # cambia la versión fija de cfdi-lector
```

Los XML de [`pruebas/ejemplos/`](pruebas/ejemplos/) y los generados son **inventados** (RFC con fechas imposibles,
UUID inventados, sellos falsos). Cómo contribuir: [`CONTRIBUTING.md`](CONTRIBUTING.md). Soporte:
[`SUPPORT.md`](SUPPORT.md). Seguridad: [`SECURITY.md`](SECURITY.md).

## English summary

`xml-a-excel` converts Mexican electronic invoices (CFDI 4.0 and 3.3 XML files, loose, in a folder or in a ZIP) into a
tidy Excel workbook, entirely in the browser: invoices, line items, payment complements, payroll, a monthly summary and
a warnings sheet. No file ever leaves the computer: it is a static page whose Content-Security-Policy forbids any data
connection (`connect-src 'none'`). It does not download invoices from SAT, check their status or verify signatures.
Tested with 2,000 files. MIT licensed. Made by [Cumplida](https://cumplida.com).

<!-- cumplida:pie -->
---

## Sobre Cumplida

Cumplida es software de auditoría y cumplimiento fiscal para despachos contables de México. Con la e.firma de cada cliente descarga del SAT sus CFDI y declaraciones y los concilia todos los días para decirle al despacho qué falta, qué no cuadra y qué riesgo tiene.

[cumplida.com](https://cumplida.com) · [Biblioteca fiscal](https://cumplida.com/biblioteca) · [Descargar los CFDI de toda la cartera](https://cumplida.com/respuestas/descargar-cfdi-de-toda-la-cartera) · [Todas las herramientas abiertas](https://github.com/Cumplida) · [hola@cumplida.com](mailto:hola@cumplida.com)

### Otras herramientas abiertas de Cumplida

| Repositorio | Qué hace | Para quién |
| --- | --- | --- |
| [biblioteca-fiscal-mcp](https://github.com/Cumplida/biblioteca-fiscal-mcp) | Ley fiscal y jurisprudencia de México por MCP, vigentes a una fecha y listas para citar. Sin cuenta, sólo lectura. | Asistentes de inteligencia artificial |
| [rfc-mx](https://github.com/Cumplida/rfc-mx) | Valida RFC y CURP con su dígito verificador y explica por qué no son válidos. JavaScript, Python y línea de comandos. | Contadores y fiscalistas · Quienes programan |
| [dias-habiles-fiscales](https://github.com/Cumplida/dias-habiles-fiscales) | Cuenta plazos fiscales en días hábiles conforme al artículo 12 del CFF, con los días inhábiles del SAT. JavaScript y Python. | Contadores y fiscalistas · Quienes programan |
| [recargos-y-actualizacion](https://github.com/Cumplida/recargos-y-actualizacion) | Calcula la actualización y los recargos de una contribución (CFF 17-A y 21) con el INPC y las tasas oficiales. JavaScript y Python. | Contadores y fiscalistas · Quienes programan |
| [calculadoras-de-nomina-mx](https://github.com/Cumplida/calculadoras-de-nomina-mx) | Calculadoras de nómina en línea y biblioteca de JavaScript y Python: ISR de sueldos con subsidio, aguinaldo, prima vacacional, PTU, finiquito y liquidación, y cuotas del IMSS e INFONAVIT. | Contadores y fiscalistas · Quienes programan |
| [datos-fiscales-mx](https://github.com/Cumplida/datos-fiscales-mx) | Datos fiscales de fuente oficial en JSON, CSV y Excel: tarifas del ISR y del RESICO, UMA, salarios mínimos, INPC, recargos, cuotas del IMSS y el calendario fiscal 2027. | Contadores y fiscalistas · Quienes programan |
| [herramientas-fiscales-mcp](https://github.com/Cumplida/herramientas-fiscales-mcp) | Servidor MCP local para su asistente de inteligencia artificial: valida RFC y CURP, cuenta plazos en días hábiles, calcula recargos, lee CFDI, cruza el 69-B y calcula ISR de sueldos, aguinaldo y finiquito, con su fundamento. | Asistentes de inteligencia artificial |
| [skills-fiscales-mx](https://github.com/Cumplida/skills-fiscales-mx) | Skills para Claude: consulta de ley fiscal con la versión vigente a la fecha del hecho, explicar un CFDI, contar un plazo fiscal y revisar proveedores en el 69-B. | Asistentes de inteligencia artificial |
| [listas-69b-mx](https://github.com/Cumplida/listas-69b-mx) | Las listas de los artículos 69 y 69-B del CFF publicadas por el SAT, normalizadas y con historial. | Contadores y fiscalistas · Quienes programan |
| [cfdi-lector](https://github.com/Cumplida/cfdi-lector) | Lee CFDI 4.0 y 3.3 (ingreso, egreso, traslado, pago y nómina) con sus complementos y los entrega como datos. JavaScript, Python y línea de comandos. | Quienes programan |
| [plantillas-fiscales-mx](https://github.com/Cumplida/plantillas-fiscales-mx) | Plantillas de Excel y formatos de Word para contadores: control de cartera, recargos, plazos en días hábiles, IVA mensual, ISR de sueldos y validación de RFC, sin macros y con su fundamento. | Contadores y fiscalistas |

<sub>© 2026 Cumplida · Zapopan, Jalisco, México · Licencia de este repositorio: [MIT](LICENSE) · No constituye asesoría fiscal ni legal.</sub>
<!-- /cumplida:pie -->
