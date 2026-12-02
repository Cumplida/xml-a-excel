# Cómo contribuir

Gracias por su interés en `xml-a-excel`. Las primeras secciones de este documento son iguales en todos los
repositorios abiertos de Cumplida; la última dice lo propio de éste.

## Antes de empezar

- Lea el [código de conducta](CODE_OF_CONDUCT.md).
- Para un error o una propuesta, abra primero un *issue* con la plantilla que corresponda: «Error», «Error en un texto
  legal o en un dato» o «Propuesta». Un *issue* con la entrada, lo que esperaba y lo que obtuvo es igual de útil que
  una corrección.
- No incluya datos reales de personas ni de contribuyentes (RFC, CURP, nombres, CFDI, montos de un cliente): invente
  uno que reproduzca el problema.
- Una vulnerabilidad no va en un *issue* público: siga [`SECURITY.md`](SECURITY.md).

## Reglas comunes

1. **Un cambio por *pull request*,** chico y con su motivo.
2. **Todo dato oficial lleva su fuente** (DOF u otra publicación oficial), su liga y su fecha. Nunca se estima ni se
   extrapola un dato que no se ha publicado.
3. **Los textos van en español llano y de usted,** sin emojis ni signos de exclamación, y dicen por qué y qué revisar.
4. **Las pruebas del repositorio pasan** antes de pedir revisión.
5. **El cambio se anota** en [`CHANGELOG.md`](CHANGELOG.md), en la sección «Sin publicar», cuando el repositorio lo
   lleva.

## Licencia de las contribuciones

Al contribuir, usted acepta que su aportación se publique con la licencia de este repositorio (MIT).

## En este repositorio

La herramienta es la página estática de [`docs/`](docs/): sin servidor, sin analítica y con
`connect-src 'none'` en su política de seguridad.

1. **Nada sale del navegador.** No se aceptan cambios que hagan peticiones de red con datos, agreguen analítica o
   carguen scripts de otro origen que cdnjs con versión exacta y huella SRI.
2. **La lectura es de [cfdi-lector](https://github.com/Cumplida/cfdi-lector)**, copiado en versión fija con
   `herramientas/actualizar-lector.py`. Un error al leer un CFDI se corrige allá, con su caso, y aquí se sube la versión.
3. **Los XML de prueba son inventados** (los de `pruebas/ejemplos/` y los de `pruebas/generar-xml.mjs`). Nunca suba un
   CFDI real.
4. Antes de abrir el *pull request*:

   ```sh
   npm install && npm test
   python3 herramientas/actualizar-lector.py --revisar
   ```
