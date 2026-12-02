# Seguridad

## Alcance

La página (`docs/`) lee los XML y arma el Excel en el navegador; su política de seguridad le prohíbe enviar datos (`connect-src 'none'`) y sólo carga JSZip de cdnjs con huella SRI. Son vulnerabilidades, por ejemplo, una forma de que la página envíe el contenido de un archivo a otro sitio, un XML o un ZIP que cuelgue la pestaña o agote la memoria, o una celda del Excel que se interprete como fórmula.

## Cómo reportar una vulnerabilidad

Escriba a **soporte@cumplida.com** con el asunto «Seguridad: xml-a-excel» e incluya:

- la entrada o la petición exacta que reproduce el problema;
- lo que esperaba y lo que obtuvo;
- la fecha y la hora, con zona horaria, en que lo observó.

No abra un *issue* público para una vulnerabilidad y no incluya datos personales ni de terceros. Cumplida acusa recibo
en un plazo de cinco días hábiles y da seguimiento por el mismo correo. La política general de seguridad de Cumplida
está en [cumplida.com/security](https://cumplida.com/security).

## Versiones con soporte

La versión publicada en https://cumplida.github.io/xml-a-excel/ (la rama main).

## Fuera de alcance

Que el Excel muestre un CFDI cancelado o con el sello alterado no es una vulnerabilidad: la herramienta no consulta al SAT ni valida sellos, y cada fila lo dice. Un dato que se lee mal se reporta con la plantilla «Error en un texto legal o en un dato».
