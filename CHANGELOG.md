# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones según
[SemVer](https://semver.org/lang/es/).

## Sin publicar

## [0.1.0] — 2026-12-01

Primera versión.

- Página en GitHub Pages que convierte XML de CFDI 4.0 y 3.3 (sueltos, en carpeta o en ZIP) a Excel en el navegador.
- Hojas: Comprobantes (o Emitidos y Recibidos con «mi RFC»), Conceptos, Pagos, Nómina, Resumen por mes y tipo, Avisos
  y Acerca de; encabezados fijos, filtros, formatos de fecha y número y anchos.
- Columnas a elegir, descarga en CSV (comprobantes o todas las hojas en un ZIP) y repetidos por UUID anotados.
- Lectura con cfdi-lector 0.1.0 (copia fija con su huella) y JSZip 3.10.1 desde cdnjs con SRI.
- Política de seguridad `connect-src 'none'`: la página no puede enviar datos.
- Pruebas en Node con 300 XML generados y un cuadre independiente en Python (`pruebas/cuadrar.py`).
