# Benchmark

Revisado el 28/12/2026 en las páginas oficiales de cada producto. No se probó cada herramienta con una cuenta: esto resume lo que documentan.

| Herramienta | Qué resuelve bien | ¿Avisa de trabajo repetido? | Qué queda sin cubrir para nuestro usuario |
|---|---|---|---|
| [Linear](https://linear.app/docs/triage-intelligence) | Gestión de tareas ágil | **Sí.** Sugiere issues duplicados o relacionados por significado y muestra el motivo | La función completa es de los planes Business y Enterprise y trabaja sobre los issues que entran a Triage |
| [Jira (Rovo)](https://support.atlassian.com/organization-administration/docs/atlassian-intelligence-features-in-jira-software/) | Procesos de equipos grandes | **Sí.** Muestra posibles duplicados al crear un elemento | Viene en planes de pago (Standard en adelante) y exige que el equipo ya trabaje con tickets |
| [GitHub Issues](https://github.blog/changelog/2026-06-18-duplicate-detection-and-issue-fields-mcp-support-for-github-issues/) | Código y revisiones | **Sí, en vista previa.** Hasta tres issues parecidos al crear uno | Compara contra issues del mismo repositorio; el anuncio no menciona pull requests ni tareas fuera de él |
| [Slack](https://slack.com/help/articles/25076892548883-Guide-to-AI-features-in-Slack) | Conversación, resúmenes y respuestas con citas | No lo documenta | Resume lo que se conversó, no quién hace qué. Los resúmenes diarios y las respuestas son de Business+ en adelante |
| [Notion](https://www.notion.com/help/enterprise-search) | Documentos y búsqueda con fuentes en varias apps | No lo documenta | Hay que ir a preguntar: no avisa. La búsqueda es de Business y Enterprise |
| [Geekbot](https://help.geekbot.com/en/articles/14007711-geekbot-features) | Reporte diario asíncrono con resúmenes | No lo documenta | Junta lo que dice cada persona, pero no lo relaciona |

## Qué aprendimos

**La detección de duplicados por sí sola ya no es una novedad.** El plan inicial suponía que Linear, Jira y GitHub no la tenían; al verificarlo resultó falso y se corrigió. También confirma que el problema es real: tres productos grandes invirtieron en él.

## El hueco

Cada herramienta mira **su propio contenido**: Linear sus issues, GitHub los suyos, Slack sus mensajes. En un equipo pequeño el trabajo repetido ocurre **entre** lugares: alguien escribe "voy a arreglar el login" y ya existe un pull request abierto que lo hace.

PrideGit apuesta por:

1. **Cruzar fuentes.** Una tarea escrita en una frase se compara con las tareas de otras personas y con commits, pull requests e issues.
2. **Avisar antes de empezar** y explicar el porqué en español sencillo.
3. **Una sola memoria.** Las mismas tareas, decisiones y notas responden preguntas, con sus fuentes.
4. **No exigir un proceso.** Funciona con una línea de texto, con o sin repositorio.

## Por qué la IA aporta aquí

"Corregir que el login se cierra solo" y "Renovar la sesión cuando vence el token" no comparten ninguna palabra importante, pero son el mismo trabajo. Una búsqueda por palabras no los une; comparar significados sí.

## Límites frente a la competencia

PrideGit es un prototipo: no se integra con Slack ni con Jira, el historial de GitHub se actualiza con un botón y sus resultados se midieron con pocos casos ([evaluación](eval-results.md)). Para un equipo que ya paga y usa bien Linear o Jira, la ventaja es menor.
