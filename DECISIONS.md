# Decisiones

Formato: opciones, elección, motivo y riesgo.

## 2026-12-24

### D1. Autenticación en el navegador, API con JWT
- **Opciones:** (a) `@supabase/ssr` con cookies y `proxy.ts`; (b) `supabase-js` en el navegador y `Authorization: Bearer` hacia la API.
- **Elección:** (b).
- **Motivo:** es el mismo contrato para web y móvil, y hay menos piezas que explicar.
- **Riesgo:** la sesión vive en `localStorage`, expuesta ante un XSS; las páginas no se renderizan en el servidor.

### D2. La API consulta como el usuario, no con `service_role`
- **Opciones:** (a) `service_role` y verificar el equipo a mano en cada ruta; (b) cliente con el JWT del usuario.
- **Elección:** (b). La app no necesita la `service_role`.
- **Motivo:** RLS protege aunque una ruta olvide un filtro.
- **Riesgo:** un usuario podría escribir directo en la base (dentro de su equipo) sin pasar por la detección, por ejemplo insertar una alerta falsa.

### D3. Permisos más estrictos que "todo el equipo escribe"
- Nadie puede cambiar su `team_id` ni su `role` editando el perfil (permiso solo sobre `display_name` y `last_seen_at`).
- Cada persona edita solo sus propios trabajos; las alertas las puede resolver cualquiera del equipo y solo se cambia `status`.
- **Riesgo:** el líder no puede cerrar trabajos ajenos. Se revisará si la demo lo necesita.

### D4. Equipos con código de invitación
- **Opciones:** invitaciones por correo, o código.
- **Elección:** `teams.join_code` y las funciones SQL `create_team` / `join_team`. Se agregó a lo previsto en el modelo de datos.
- **Riesgo:** quien tenga el código puede unirse; no hay expiración ni rotación.

### D5. Embeddings `gte-small` (384 dimensiones)
- **Opciones:** `gte-small` en Supabase (gratuito) u OpenAI.
- **Elección:** `gte-small`, la opción por defecto del plan. La columna es `vector(384)`.
- **Riesgo:** está entrenado sobre todo en inglés y aquí los textos son en español. **Falta medirlo** con la evaluación antes de darlo por bueno.

### D6. Plantilla de Next.js 16 simplificada
- Se quitaron `cacheComponents` y `partialPrefetching`: toda la app es privada y dinámica.

### D7. Probar la migración con PGlite
- **Motivo:** permite probar esquema y RLS sin Docker ni proyecto en la nube.
- **Riesgo:** imita `auth` con un sustituto mínimo; hay que comprobarlo también en Supabase real.

### D8. `.env.example` dentro de `web/`
- Next.js lee las variables desde su propia carpeta.

## 2026-12-28

### D9. Recorte de alcance por el plazo
- **Elección:** solo P0. Resumen, chat, notas de reunión y móvil (P1) quedan fuera por ahora.
- **Motivo:** es el día límite estimado y vale más un flujo completo, probado y explicado.

### D10. Juez: Claude Haiku 5.5
- **Motivo:** es la opción más barata y la tarea es una clasificación corta. Configurable con `LLM_MODEL`; salida validada con Zod, un reintento.
- **Riesgo:** calidad sin medir todavía.

### D11. Embeddings en una Edge Function `embed`
- `gte-small` corre dentro de Supabase; la API la llama con el JWT del usuario.

### D12. No alertar sobre trabajos propios
- El problema es la duplicidad entre personas; además ahorra llamadas al LLM.

### D13. Si la IA falla, el trabajo se guarda igual
- La respuesta lleva `checked: false` y la pantalla lo dice. Riesgo: no hay reintento posterior.

### D14. Seed como script, no como `POST /api/seed`
- **Motivo:** se necesitan varias personas; el script usa registro y API reales, sin `service_role` ni alertas inventadas.

### D15. Sin etiquetas en los trabajos
- Eran opcionales en el plan y no estaban en el modelo de datos.

## 2026-12-28: ingreso social

### D16. Google y GitHub, además de correo
- **Pedido por Jhon.** Flujo PKCE de Supabase Auth.
- Se conserva correo y contraseña: lo usa el seed y permite evaluar sin cuenta de Google o GitHub.
- **Riesgo:** cada proveedor exige su app OAuth y una lista de URLs de redirección.

### D17. Hallazgo: `gte-small` separa mal los textos en español
Prueba real del 28/12 contra "Arreglar el login" (muestra mínima, no es la evaluación):

| Texto comparado | Relación | Similitud |
|---|---|---|
| Corregir el inicio de sesion | duplicado | 0.828 |
| Configurar el pipeline de despliegue | ninguna | 0.816 |
| Exportar reportes a PDF | ninguna | 0.775 |

- **Consecuencia:** con umbral 0.75 pasan los tres al juez; quien decide de verdad es el LLM (máximo 5 candidatos por trabajo).
- **Riesgo:** con muchos trabajos, un duplicado real podría quedar fuera del top 5.
- **Pendiente:** medir con la evaluación y decidir entre subir el umbral, ampliar el top K o usar un modelo multilingüe.

### D18. La función `embed` acepta la clave pública
- No exige sesión de usuario. **Riesgo:** cualquiera con la clave pública podría consumir cómputo del proyecto.

### D19. Juez: Gemini 3.5 Flash-Lite (reemplaza a D10)
- **Opciones:** Claude Haiku 5.5 (pago) o Gemini (nivel gratuito).
- **Elección de Jhon:** Gemini, porque la demo es de un día y sin producción masiva.
- **Cómo:** SDK `@google/genai`, API Interactions, JSON con esquema generado desde Zod y un reintento.
- **Riesgos:** en el nivel gratuito Google puede usar el contenido para mejorar sus productos (solo datos ficticios); los límites de uso no están publicados en la página consultada y cada trabajo puede disparar hasta 5 llamadas en paralelo.

### D20. Repositorio de GitHub (pedido de Jhon)
- Lista commits y los analiza con el mismo detector. Se importa de uno en uno: hay avance visible y no se excede el tiempo de una función.
- **Privados:** OAuth de GitHub con permiso `repo`. **Riesgo:** ese permiso también permite escribir, aunque la app solo lee. El token se guarda solo en la pestaña (`sessionStorage`), no en la base.
- **Alternativa para después:** GitHub App con permiso de solo lectura.
- Límite de 10 commits y 3 candidatos por commit para cuidar el nivel gratuito. Sin webhook ni sincronización automática.
- **Riesgo:** quien registra trabajos a mano y además hace commits cuenta como dos personas.

### D21. Móvil mínimo, sin librería de estado
- **Elección:** tres pantallas (ingreso, Hoy, Alertas) con `setState` y `FutureBuilder`, en lugar de Riverpod o BLoC.
- **Motivo:** no hay estado compartido y el plazo es de horas. El chat no existe en el backend, así que se reemplaza por Hoy.
- **Riesgo:** si crece, habrá que introducir gestión de estado. Solo ingreso con correo; sin caché offline ni push.

### D22. Se quita el ingreso con Google (reemplaza parte de D16)
- **Elección de Jhon:** quedan GitHub y correo.
- **Motivo:** Google pedía configurar otro proveedor, en modo de prueba no admite al evaluador y GitHub encaja con un equipo de desarrollo.

## 2026-12-28: la app gira alrededor de proyectos

### D23. Proyectos como centro, no commits
- **Motivo:** Jhon probó la versión anterior y no le encontró sentido: ver commits ya se puede en GitHub. El valor está en explicar, recordar y avisar.
- **Elección:** proyecto con nombre y categoría propios; dentro, resumen, tareas, historial, memoria y chat. Reemplaza el recorte D9 y la pantalla de commits.
- **Riesgo:** más superficie que mantener y probar.

### D24. Embeddings de Gemini en vez de `gte-small`
Contra "Arreglar el login", 384 dimensiones (muestra mínima, no es la evaluación):

| Texto | Relación | gte-small | gemini-embedding-2 |
|---|---|---|---|
| Corregir el inicio de sesión | duplicado | 0.828 | 0.760 |
| Los usuarios no pueden entrar cuando vence el token | mismo problema | sin medir | 0.795 |
| Configurar el pipeline de despliegue | ninguna | 0.816 | 0.626 |
| Exportar reportes a PDF | ninguna | 0.775 | 0.625 |

- **Elección:** `gemini-embedding-2`. `gemini-embedding-001` dio 0.901 al primer duplicado, pero solo 0.665 al segundo, que no comparte palabras: justo el caso que interesa.
- **Umbral provisional: 0.70.** Se calibró después: ver D30.
- Reemplaza D5, D11 y D17; ya no hace falta la Edge Function.
- **Riesgo:** depende del límite gratuito de Gemini.

### D25. El historial de GitHub va en su propia tabla (`activity`)
- **Motivo:** un commit no es una tarea: no tiene responsable ni estado que mover. Además permite avisar "ya hay un PR abierto que hace esto".

### D26. Lo simple va directo a Supabase; la API queda para IA y GitHub
- **Motivo:** evita rutas que solo repetirían lo que RLS ya valida.
- **Riesgo:** las reglas viven en SQL; por eso se prueban en `migration.test.ts`.

### D27. Cualquiera del equipo puede mover y asignar tareas
- Cambia D3: en un tablero compartido, bloquearlo estorba. No se puede cambiar el autor, asignar a otro equipo ni borrar lo ajeno (salvo el líder).

### D28. La IA que resume se activa con un botón
- **Motivo:** no gastar en cada visita. Los pendientes que saca de una reunión son propuestas: la persona decide cuáles se vuelven tareas.

### D29. El permiso de GitHub vive solo en la pestaña
- **Opciones:** guardarlo en la base para sincronizar solo, o en `sessionStorage`.
- **Elección:** `sessionStorage`. El permiso `repo` también permite escribir y no conviene guardarlo.
- **Riesgo:** hay que reconectar al cerrar la pestaña y la actualización es manual. Mejora futura: una GitHub App con permiso de solo lectura.

### D30. Umbral de similitud: 0.60 (antes 0.70)
- **Datos:** 48 pares etiquetados, mitad para elegir y mitad para comprobar (`docs/eval-results.md`).
- **Motivo:** con 0.70 se detectaban 20 de 26 repetidos o parciales; con 0.60, 24 de 26, sin falsas alarmas en ninguno de los dos. Lo que se perdía eran sobre todo frases de chat (6 de 9 pasaban el umbral).
- **Por qué no 0.65:** detecta lo mismo, pero el par repetido o parcial menos parecido dio 0.666: no deja margen.
- **Costo:** la IA lee más pares (38 de 48 en vez de 31); el máximo sigue siendo 4 por tarea.
- **Riesgo:** los pares son pocos, inventados y etiquetados por la IA; falta que Jhon los revise.
- **Hallazgo:** la evaluación salía bien y la app seguía sin avisar. Un punto final bajaba el parecido de una frase corta de 0.70 a 0.48. Ahora se quita al guardar y al buscar (`textToEmbed`). Los vectores guardados antes no se recalcularon.

### D31. Despliegue en AWS Amplify en vez de Vercel (pedido de Jhon)
- **Motivo:** mostrar un despliegue real en AWS. Amplify admite Next.js 16 con respuestas de servidor, publica con cada push a `main` y su plan Basic cuesta 0 USD.
- **Qué no se mueve:** la base, el ingreso y el chat en vivo siguen en Supabase. Pasarlos a AWS obligaría a rehacer RLS y Realtime sin ganar funciones.
- **Configuración:** `web/amplify.jsonc`; la carpeta raíz en la consola es `web`.
- **Probado:** el paquete de Amplify se generó desde una copia limpia del repo y su servidor respondió en local, incluida la IA. Falta probarlo ya publicado.
- **Riesgo:** el plan Basic se pausa al agotar su cupo mensual y cada consulta tiene un máximo de 60 segundos.

### D32. Publicado primero en Vercel; AWS queda preparado
- **Motivo:** la cuenta de AWS no estaba disponible y Vercel da un enlace público sin esperar. La configuración de Amplify (D31) sigue en el repo.
- **Dirección:** https://pridegit.vercel.app. Cada push a `main` publica una versión nueva.

### D33. La app móvil también se abre en el navegador (`/movil`)
- **Motivo:** instalarla en un iPhone exige una Mac. Flutter genera la misma app para el navegador y se puede agregar a la pantalla de inicio.
- **Cómo:** `npm run build:movil` la compila y la deja en `web/public/movil`. Se sube ya compilada porque Vercel no trae Flutter. Al estar en la misma dirección, comparte la sesión y la API con la web.
- **Riesgo:** si cambia el código móvil hay que volver a compilarla. El paquete incluye la clave pública de Supabase, igual que la web; lo que protege los datos es RLS.

### D34. Chat del equipo sin lectura de la IA (pedido de Jhon)
- **Elección:** los mensajes van directo a Supabase y llegan en vivo. La IA no los lee; un mensaje se puede convertir en tarea o decisión, y ahí sí entra a la memoria.
- **Motivo:** privacidad y no gastar IA en cada mensaje.
- **Riesgo:** un acuerdo que nadie guarda no aparece en las respuestas.

### D35. Varios equipos por persona, uno activo (pedido de Jhon)
- **Opciones:** mostrar todo mezclado, o un equipo activo a la vez.
- **Elección:** un equipo activo. "Mi día" y "Mis equipos" son las únicas vistas que juntan los propios.
- **Motivo:** no mezclar trabajo, estudios y amigos, y mantener simple la regla de seguridad.
- **Riesgo:** el activo se guarda por persona: cambiarlo en el móvil también lo cambia en la web.

### D36. La diferencia no es "detectar duplicados"
- **Hallazgo:** al verificar el benchmark, Linear, Jira y GitHub ya sugieren duplicados. El plan inicial decía lo contrario.
- **Elección:** presentar PrideGit por lo que cruza (tareas, commits, pull requests, issues, decisiones y notas) y por explicarlo en español sencillo.
- **Riesgo:** un equipo que ya paga esas herramientas encuentra menos valor.
