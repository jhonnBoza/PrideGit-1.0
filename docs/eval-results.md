# Evaluación de la detección de trabajo repetido

Generado por `npm run eval` (desde `web/`) con los 48 pares de `eval/cases.json`. Umbral elegido: **0.60** (motivo en `DECISIONS.md`, D30).

"Repetidos detectados" es el recall y "Avisos correctos" la precisión, contando como aviso `duplicate` y `partial`.

**Límites:** los pares y sus etiquetas los redactó la IA que ayudó a programar, antes de ver resultados; falta que los revise una persona. Son pocos, inventados y con una sola respuesta del juez por par. Se mide par contra par, no la búsqueda dentro de un equipo con muchas tareas.

## Por umbral: mitad de ajuste (24 pares)

| Umbral | Repetidos detectados | Avisos correctos | Falsas alarmas | Pares que lee la IA |
| --- | --- | --- | --- | --- |
| 0.50 | 92 % (12/13) | 100 % (12/12) | 0 | 24/24 |
| 0.55 | 92 % (12/13) | 100 % (12/12) | 0 | 22/24 |
| 0.60 | 92 % (12/13) | 100 % (12/12) | 0 | 20/24 |
| 0.65 | 92 % (12/13) | 100 % (12/12) | 0 | 18/24 |
| 0.70 | 77 % (10/13) | 100 % (10/10) | 0 | 16/24 |
| 0.75 | 54 % (7/13) | 100 % (7/7) | 0 | 11/24 |
| 0.80 | 46 % (6/13) | 100 % (6/6) | 0 | 6/24 |

## Por umbral: mitad de control (24 pares)

| Umbral | Repetidos detectados | Avisos correctos | Falsas alarmas | Pares que lee la IA |
| --- | --- | --- | --- | --- |
| 0.50 | 92 % (12/13) | 100 % (12/12) | 0 | 22/24 |
| 0.55 | 92 % (12/13) | 100 % (12/12) | 0 | 22/24 |
| 0.60 | 92 % (12/13) | 100 % (12/12) | 0 | 18/24 |
| 0.65 | 92 % (12/13) | 100 % (12/12) | 0 | 17/24 |
| 0.70 | 77 % (10/13) | 100 % (10/10) | 0 | 15/24 |
| 0.75 | 69 % (9/13) | 100 % (9/9) | 0 | 11/24 |
| 0.80 | 46 % (6/13) | 100 % (6/6) | 0 | 6/24 |

## Parecido según la etiqueta

| Etiqueta | Mínimo | Mediana | Máximo |
| --- | --- | --- | --- |
| duplicate | 0.679 | 0.812 | 0.911 |
| partial | 0.666 | 0.798 | 0.831 |
| related | 0.595 | 0.740 | 0.782 |
| unrelated | 0.424 | 0.553 | 0.609 |

## Repetidos o parciales que pasan el umbral, según cómo están escritos

| Estilo | 0.70 | 0.60 | 0.50 |
| --- | --- | --- | --- |
| formal | 94 % (16/17) | 100 % (17/17) | 100 % (17/17) |
| chat | 67 % (6/9) | 100 % (9/9) | 100 % (9/9) |

## Matriz de confusión del juez (los 48 pares, sin umbral)

| Etiqueta real ↓ / IA → | duplicate | partial | related | unrelated |
| --- | --- | --- | --- | --- |
| duplicate | 16 | 0 | 0 | 0 |
| partial | 0 | 8 | 2 | 0 |
| related | 0 | 0 | 12 | 0 |
| unrelated | 0 | 0 | 0 | 10 |

## Errores del juez al decidir si avisa

| Tarea nueva | Ya existe | Etiqueta | IA | Parecido | Motivo que dio |
| --- | --- | --- | --- | --- | --- |
| Yo hago los menús y la pantalla de opciones del juego | Diseñar el menú principal del videojuego | partial | related | 0.775 | Ambas tareas abordan la interfaz gráfica del juego, pero Ana se enfoca en los menús y la pantalla de opciones, mientras Luis diseña el menú principal. Son temas del mismo módulo con resultados distintos. |
| Actualizar todas las librerías del proyecto | Migrar React a la última versión | partial | related | 0.735 | Ambas tareas abordan la actualización de dependencias del proyecto, pero la de Luis se enfoca específicamente en React mientras que la de Ana es global. |
