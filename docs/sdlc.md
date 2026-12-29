# Etapas del desarrollo (SDLC)

| Etapa | Qué se hizo | Apoyo de IA | Resultado |
|---|---|---|---|
| 1. Descubrimiento | Problema, usuario, tres historias concretas y [benchmark](benchmark.md) | Búsqueda en páginas oficiales | Hueco: relacionar trabajo entre fuentes distintas. Se corrigió un supuesto falso del plan |
| 2. Diseño | Alcance P0/P1/P2, modelo de datos, [arquitectura](architecture.md) y contratos de la [API](api.md) | Propuestas; Jhon eligió proveedor, ingreso, estilo visual y nombre | 36 decisiones con motivo y riesgo en [DECISIONS.md](../DECISIONS.md) |
| 3. Desarrollo | Web, API, base de datos con seguridad por equipo, IA y app móvil | Claude Code escribió el código; Jhon dirigió, probó y pidió los cambios | Ver [AI_LOG.md](../AI_LOG.md) |
| 4. Pruebas | 28 pruebas automáticas, 15 de punta a punta contra servicios reales y evaluación con 48 pares | Redacción de pruebas y casos | Todas pasan. Detecta 24 de 26 repetidos, sin falsas alarmas en esa muestra ([detalle](eval-results.md)) |
| 5. Despliegue | Web en Vercel, datos en Supabase, móvil como APK y en el navegador | Configuración | https://pridegit.vercel.app publicada y probada |
| 6. Documentación | Decisiones, bitácora, capturas, presentación y guion | Redacción | Esta carpeta |

## El cambio más importante

La primera versión cumplía el plan: detectaba duplicados. Al probarla, Jhon no le encontró sentido como producto. Se rehízo alrededor de **proyectos con memoria**: resumen, tareas, historial, decisiones y preguntas. La detección quedó como una función dentro de algo útil a diario.

## Dificultades y cómo se resolvieron

| Dificultad | Solución |
|---|---|
| El modelo de similitud inicial (`gte-small`) casi no separaba textos en español | Se comparó con otros y se cambió a `gemini-embedding-2` (D24) |
| La evaluación salía bien y la app no avisaba | Un punto final bajaba el parecido de 0.70 a 0.48; ahora se quita antes de comparar (D30) |
| El umbral de 0.70 perdía frases escritas como en un chat | Se midió y se bajó a 0.60 (D30) |
| Instalar en iPhone exige una Mac | La misma app se abre en el navegador, en `/movil` (D33) |
| La cuenta de AWS no estaba disponible | Se publicó en Vercel; la configuración de Amplify quedó lista (D31, D32) |

## Qué no se probó

- La app en un iPhone físico.
- Repositorios privados con una cuenta real.
- Uso con un equipo real ni con muchas personas a la vez.
- El despliegue en AWS ya publicado.

## Mejoras siguientes

1. Que una persona revise los 48 pares y sumar casos de equipos reales.
2. GitHub App con permiso de solo lectura y actualización automática.
3. Avisos al celular y calendario.
4. Integración con Slack.
