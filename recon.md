# Mapa de estudio: IdentityIQ (web)

Parte elegida: reparación de crédito (revisar informe, disputar errores, seguir el caso)
Para: uso personal de la dueña del proyecto
Fecha: 2026-12-27

## Fuentes (solo páginas públicas)

| # | fuente | URL | notas |
| --- | --- | --- | --- |
| 1 | Inicio | https://www.identityiq.com | funciones generales |
| 2 | Partes del informe | https://www.identityiq.com/articles/how-to-read-your-identityiq-credit-report | datos por cuenta |
| 3 | Herramientas de crédito | https://www.identityiq.com/marketplace/credit-building-tools | las cartas están en CreditBuilderIQ, producto hermano |
| 4 | CreditBuilderIQ | https://www.creditbuilderiq.com/ | disputas y precios |
| 5 | Términos | https://www.identityiq.com/terms-of-service | NO se pudo leer: el texto no cargó |
| 6 | FTC, disputas | https://consumer.ftc.gov/articles/disputing-errors-your-credit-reports | qué lleva la carta, direcciones |
| 7 | CFPB, plazos | https://www.consumerfinance.gov/ask-cfpb/how-long-does-it-take-to-repair-an-error-on-a-credit-report-en-1339/ | 30 días, a veces 45 |

No se vio la cuenta de la usuaria ni ninguna pantalla con sesión iniciada.

## Uso principal

Ver un error en el informe, mandar una carta y seguir la respuesta.

## Pantallas propuestas (diseño propio)

| ID | pantalla | para qué | estados |
| --- | --- | --- | --- |
| S01 | Inicio | casos abiertos y próximas fechas | vacío, con datos, atrasado |
| S02 | Errores | anotar cada error y en qué buró sale | vacío, con datos, dato faltante |
| S03 | Carta | crear, corregir e imprimir | borrador, lista |
| S04 | Seguimiento | envío, entrega, plazo, respuesta | enviada, en espera, resuelta, negada |
| S05 | Mis datos y copia | nombre, dirección, guardar/abrir copia | vacío, lleno, archivo malo |

## Flujos

F01 Disputar un error: S02 -> S03 -> S04
F02 Registrar la respuesta: S01 -> S04
F03 Guardar y recuperar una copia: S05

## Datos (deducidos)

Persona: nombre, dirección (confianza alta, FTC)
Error: empresa, últimos 4 números, qué está mal, por qué, burós (alta)
Carta: error, buró, texto, fecha (alta)
Seguimiento: enviada, recibida, límite, resultado, notas (media)

No se guarda el Seguro Social ni números completos de cuenta.

## Fuera de alcance

Ver features.csv, filas "skip".

## Tamaño

5 pantallas, 3 flujos, 4 tipos de datos. Tamaño S.
Partes difíciles: plazos bien calculados, no perder datos, carta que imprima bien.
