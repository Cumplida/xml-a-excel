# Cómo publicar una versión

`xml-a-excel` no es un paquete: no se publica en npm ni en PyPI (el `package.json` es privado y sólo sirve para las
pruebas). La herramienta es la página de `docs/`, que GitHub Pages sirve desde la rama `main`. Publicar es mergear a
`main`; estos pasos los hace quien administra la cuenta de Cumplida en GitHub.

## Antes de publicar

```sh
git pull
npm install && npm test
python3 herramientas/actualizar-lector.py --revisar --remoto
```

Y el recorrido en el navegador (en `MARCA.md` de la carpeta de repositorios): soltar 20 y 2,000 XML generados con
`pruebas/generar-xml.mjs` y un ZIP, descargar el Excel, cuadrarlo con `pruebas/cuadrar.py`, revisar la consola y que
en la pestaña de red no salga ninguna petición con datos.

## Cambiar la versión de cfdi-lector

La página usa una copia fija de [cfdi-lector](https://github.com/Cumplida/cfdi-lector). Cuando salga una etiqueta nueva
(por ejemplo `v0.2.0`):

```sh
python3 herramientas/actualizar-lector.py v0.2.0
npm test
```

El CI comprueba que `docs/lib/cfdi-lector.js` sea idéntico al de esa etiqueta (`docs/lib/LECTOR.json`).

## Cambiar la versión de JSZip

Se carga de cdnjs con versión exacta y huella SRI en `docs/index.html`. Para cambiarla, tome la huella de
`https://api.cdnjs.com/libraries/jszip/<versión>?fields=sri` y cambie también `devDependencies` en `package.json`.

## Etiqueta en GitHub

```sh
git tag -a v0.1.0 -m "v0.1.0"
git push origin v0.1.0
```

Y una *release* con el texto de `CHANGELOG.md` de esa versión.
