# Arquitectura: Mi Crédito en Orden
| parte | elección | por qué |
| --- | --- | --- |
| app | un archivo HTML, sin librerías | se abre con doble clic, no instala nada |
| datos | localStorage del navegador | se quedan en la computadora |
| respaldo | archivo JSON que se baja y se abre | por si se borran los datos del navegador |
| cuentas, pagos, correo | ninguno | uso personal |

Datos (v2): personas[] (nombre, dirección, errores[]) con buros{EQ,EX,TU}: carta, enviada, recibida, plazo, respuesta, resultado, notas.
Red: bloqueada por la regla CSP del archivo. Los enlaces oficiales sí se abren.
Riesgos: borrar datos del navegador; cambiar de navegador; la copia no tiene contraseña.
