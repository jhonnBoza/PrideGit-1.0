# Guion de la exposición

Acompaña a [PrideGit-presentacion.pptx](PrideGit-presentacion.pptx). El mismo texto está en las notas de cada lámina. Dura unos **18:05** a ritmo tranquilo (calculado a 125 palabras por minuto; falta cronometrarlo); el máximo es 20:00.

## Antes de grabar

- Rostro visible y bien iluminado **todo el video**, con la pantalla compartida.
- Cierra correos, chats y cualquier archivo con claves (`.env.local`).
- El reto pide mostrar también configuración y desarrollo: ten abierto el repositorio para las láminas de arquitectura y detección.
- No lo leas palabra por palabra: di la idea con tus palabras. Lo que va entre [corchetes] es una indicación para ti.
- Ensáyalo una vez con cronómetro.

## Problema y oportunidad

### 1. PrideGit (0:00 a 0:35)

Hola, soy Jhon Boza Nuñez, egresado de Diseño y Desarrollo de Software de TECSUP. Les presento PrideGit: una app para que un equipo que trabaja remoto no repita trabajo ni pierda contexto. Ya está publicada, así que la pueden probar mientras me escuchan. Hoy les cuento qué problema resuelve, cómo funciona pantalla por pantalla, cómo la construí y qué resultados medí.

### 2. Un equipo remoto pierde tiempo por falta de contexto (0:35 a 1:20)

Pensé en equipos de tres a diez personas que trabajan remoto. Les pasan tres cosas. Uno: Ana arregla el login y dos días después Luis hace lo mismo sin saberlo. Dos: Carlos vuelve de vacaciones y no sabe qué se decidió. Tres: nadie recuerda por qué se eligió Redis, porque la respuesta quedó perdida en un chat. Mi usuario principal es el desarrollador; el segundo es el líder técnico, que quiere saber cómo va todo sin estar preguntando a cada rato.

### 3. Detectar duplicados ya existe; cruzar fuentes, no tanto (1:20 a 2:10)

Al investigar me llevé una sorpresa. Mi plan decía que Linear, Jira y GitHub no detectaban trabajo repetido. Lo verifiqué en sus páginas oficiales y es falso: ya lo hacen. Así que corregí el enfoque. Lo que noté es que cada uno mira su propio contenido: Linear sus issues, GitHub los suyos, Slack sus mensajes. Y en un equipo pequeño el trabajo se repite entre lugares: alguien escribe 'voy a arreglar el login' y ya hay un pull request abierto que lo hace. Ese es el hueco que ataca PrideGit.

### 4. PrideGit entiende, avisa y recuerda (2:10 a 2:45)

La solución se resume en tres verbos. Entiende: junta tareas e historial de GitHub y te explica el proyecto en palabras sencillas. Avisa: cuando alguien va a empezar algo que ya se está haciendo. Y recuerda: guarda decisiones y notas, y responde preguntas mostrando de dónde sacó la respuesta. Hay web y app móvil, y las dos usan el mismo servidor.

## Recorrido por la app

### 5. Entrar toma un clic (2:45 a 3:10)

Empezamos el recorrido. Se entra con GitHub, porque es la cuenta que ya tiene un desarrollador y permite traer sus repositorios, también los privados. O con correo, para que cualquiera la pruebe. Al principio también estaba Google, pero lo quité porque no aportaba.

### 6. Inicio responde qué me toca hoy (3:10 a 3:45)

Esta es la pantalla de inicio. Todo parte de una pregunta: en qué vas a trabajar. Escribes una línea y listo, no hay que llenar un formulario. Abajo están mis pendientes, a la derecha lo último en los repositorios y, en amarillo, si hay trabajo repetido por revisar. La cuenta es de Ana, una persona ficticia: todos los datos que verán son de ejemplo.

### 7. Avisa antes de que repitas trabajo (3:45 a 4:30)

Esta es la función principal. Ana escribe: 'La sesión se cierra sola a cada rato, lo voy a arreglar'. Al guardarla, la app encuentra dos cosas: Luis ya tiene una tarea para corregir el inicio de sesión, y hay un pull request abierto que renueva la sesión cuando vence el token. Fíjense en que las frases no usan las mismas palabras. La IA compara el significado, explica por qué lo cree y sugiere con quién hablar. Si no encuentra nada, también lo dice.

### 8. Cada alerta explica su porqué (4:30 a 5:05)

Todas las alertas quedan aquí. Se ven los dos trabajos lado a lado, el porqué y una sugerencia. Lo importante es que la IA no decide por el equipo: la persona responde si es repetido, si ya lo hablaron o si no lo es. Para mí era clave que siempre se vea la explicación, porque un aviso sin motivo se termina ignorando.

### 9. Un proyecto se entiende sin leer código (5:05 a 5:40)

Dentro de un proyecto, lo primero es el resumen. La IA lee tareas, historial, decisiones y notas, y explica qué es, en qué va, los avances y qué sigue, sin tecnicismos. Le sirve a alguien nuevo y también al líder. Se genera con un botón a propósito: así no gasto una llamada a la IA cada vez que alguien entra.

### 10. Las tareas y GitHub viven en el mismo lugar (5:40 a 6:15)

A la izquierda, el tablero: por hacer, en curso y hecho. A la derecha, el historial que viene de GitHub: commits, pull requests e issues, y se puede filtrar por persona. Tener los dos juntos es lo que permite avisar que una tarea ya existe como pull request. El código fuente no se lee: solo títulos y descripciones.

### 11. Las decisiones no se pierden (6:15 a 6:45)

Aquí vive la memoria. Cada decisión guarda su porqué: usamos Redis porque Postgres sumaba 200 milisegundos. Abajo están las notas de reunión: pegas el texto y la IA separa acuerdos, pendientes con responsable y lo que quedó sin resolver. Los pendientes son propuestas; la persona decide cuáles se convierten en tarea.

### 12. Pregunta y te muestra de dónde lo sacó (6:45 a 7:20)

Y como todo quedó guardado, se puede preguntar. '¿Por qué usamos Redis para el carrito?' Responde y muestra la decisión en la que se basó, para poder comprobarla. Algo que probé a propósito: si le preguntas cuánto se paga de alquiler, contesta que no encontró información. Prefiero que diga que no sabe a que invente.

### 13. Vuelves de vacaciones y te pones al día (7:20 a 7:45)

Este es el caso de Carlos, el que vuelve de vacaciones. Elige el periodo, toca 'Ponme al día' y recibe un resumen. Primero lo que le toca a él y después lo que pasó en cada proyecto.

### 14. El equipo conversa y se conoce (7:45 a 8:20)

También hay chat en vivo, el mismo en la web y en el celular. Si alguien escribe algo importante, ese mensaje se convierte en tarea o en decisión. La IA no lee el chat: solo entra a la memoria lo que alguien guarda. A la derecha está el equipo: en qué anda cada uno y sus habilidades, para saber a quién preguntarle.

### 15. Varios equipos, sin mezclarlos (8:20 a 8:50)

Una persona suele estar en varios grupos: trabajo, tesis, un proyecto con amigos. Cada equipo tiene sus propios proyectos, chat y alertas, y no se mezclan. 'Mi día' es la excepción útil: junta solo lo que me toca a mí en todos los grupos, ordenado por fecha.

### 16. Tus proyectos y tu perfil, a tu manera (8:50 a 9:15)

Dos pantallas más. Los proyectos llevan el nombre y la categoría que tú quieras, con o sin repositorio. Y en el perfil pones tus habilidades y tu usuario de GitHub, que sirve para que la app no te avise de tus propios commits.

### 17. El celular lleva lo esencial (9:15 a 9:45)

Esta es la app móvil, hecha en Flutter. No repite toda la web: lleva lo que uno necesita lejos de la computadora. Registrar en qué trabajas, ver alertas con su explicación, responderlas y preguntarle a la memoria del equipo. Toda la inteligencia está en el servidor, así que web y móvil siempre responden igual.

### 18. Chat, perfiles y todos tus equipos en el bolsillo (9:45 a 10:15)

También están Mi día, el chat, los perfiles y el cambio de equipo. Hay un instalador para Android. Y como para instalar en un iPhone hace falta una Mac, la misma app también se abre en el navegador, en pridegit punto vercel punto app barra movil.

## Cómo está hecho

### 19. Un solo servidor para la web y el celular (10:15 a 11:25)

Ahora, cómo está hecho. Hay dos clientes, la web en Next.js y el móvil en Flutter, y un solo servidor con la lógica. Así una regla se escribe una vez. Supabase me da la base Postgres, el ingreso y el tiempo real. Con pgvector busco por significado en la misma base, sin sumar otro servicio. Gemini hace los textos y las comparaciones. Y la seguridad está en la base: cada consulta va con la sesión del usuario y Postgres solo devuelve lo de su equipo. Aunque yo olvidara un filtro en el código, la base no entrega datos de otro equipo. [Muestra aquí el repositorio en pantalla unos segundos: web, mobile, supabase y eval.]

### 20. La detección va en dos pasos: filtrar y juzgar (11:25 a 12:45)

Este es el corazón técnico. Cuando guardas una tarea, el texto se convierte en un vector de 384 números que representa su significado. Con eso la base encuentra lo más parecido. Filtro: solo trabajo de otras personas, vigente y de los últimos sesenta días, con un máximo de cuatro. Recién ahí entra el segundo paso: un modelo de lenguaje hace de juez y decide si es repetido, parcial, relacionado o nada que ver. ¿Por qué dos pasos? El vector es rápido y barato, pero no sabe explicar. El juez explica y evita falsas alarmas, pero cuesta más, así que solo mira esos pocos. A la derecha está la instrucción real que le doy: ante la duda, no avisar. [Aquí puedes abrir el archivo detect.ts y mostrar pickCandidates.]

### 21. Detecta 24 de 26 trabajos repetidos en la prueba (12:45 a 13:50)

No quería decir 'funciona' sin medirlo. La medí con 48 pares de tareas etiquetados: 26 deberían avisar y 22 no. Con un umbral de 0.70 detectaba 20 de 26. Al bajarlo a 0.60 detecta 24, sin falsas alarmas. Bajarlo más no mejora y hace trabajar más a la IA. Los límites, con honestidad: son pocos casos, inventados, y los pares y etiquetas los redactó la IA; falta que los revise una persona y que se pruebe con equipos reales. Además, los dos que se le escapan son parciales: prefirió no avisar. [Si ya revisaste los pares antes de grabar, dilo aquí.]

### 22. Cinco decisiones que dieron forma al producto (13:50 a 14:50)

Estas son las decisiones que más defiendo. La primera es la más difícil: mi primera versión cumplía el plan, detectaba duplicados, pero al usarla no le encontré sentido. Pedí rehacerla alrededor de proyectos. Segunda: Gemini, porque su plan gratuito alcanza para una demo; por eso solo uso datos ficticios. Tercera: cambié el modelo de similitud porque el primero, entrenado sobre todo en inglés, casi no distinguía textos en español. Cuarta: el permiso de GitHub no se guarda en la base; vive en la pestaña, porque ese permiso también deja escribir. Y quinta: la IA propone y la persona decide. En el repositorio hay 36 decisiones con su motivo y su riesgo.

### 23. La IA escribió el código; yo dirigí el producto (14:50 a 16:00)

Quiero ser transparente con esto. Usé Claude Code y escribió el código. Mi trabajo fue definir el problema, elegir entre alternativas, probar la app y decir qué no servía. Rechacé la primera versión, pedí proyectos, chat, perfiles, varios equipos y el estilo parecido a GitHub, y elegí Gemini, el nombre y el logo. Todo quedó en una bitácora: qué se pidió, qué salió mal y qué no se probó. Lo que aprendí es que la IA acelera muchísimo, pero hay que probar: la evaluación salía perfecta y en la app un simple punto final hacía que no avisara. [Cuéntalo con tus palabras y agrega un ejemplo tuyo.]

### 24. Del problema a una app publicada, etapa por etapa (16:00 a 16:50)

Pasé por todo el ciclo. Descubrimiento, con usuario y benchmark. Diseño: alcance por prioridades, modelo de datos y arquitectura. Desarrollo de la web, la API y el móvil. Pruebas: 28 automáticas, que incluyen que un equipo no pueda ver datos de otro, y 15 de punta a punta contra los servicios reales, también sobre la web ya publicada. Despliegue en Vercel, donde cada cambio en GitHub se publica solo. También dejé preparada la configuración para AWS, aunque no llegué a publicarla ahí. Y documentación, durante todo el proceso.

## Cierre

### 25. Qué falta y qué haría después (16:50 a 17:30)

¿Qué falta? No la probé con un equipo real, ni en un iPhone físico, ni con repositorios privados de verdad. Dejé fuera a propósito facturación, roles complejos y la conexión con Slack o Jira. Lo siguiente sería, primero, probarla una semana con un equipo real y medir cuántos avisos fueron útiles. Después, que GitHub se actualice solo con un permiso de solo lectura, y avisos en el celular.

### 26. Pruébala ahora (17:30 a 18:05)

PrideGit está publicada y la pueden usar ahora mismo en pridegit punto vercel punto app. Si crean una cuenta, en Proyectos hay un botón que carga un ejemplo completo. En resumen: un equipo que sabe qué hace cada uno, no repite trabajo y no olvida por qué tomó sus decisiones. Muchas gracias por su tiempo.

## Preguntas que te pueden hacer

**¿En qué se diferencia de Linear o Jira?** Ellos ya detectan tickets duplicados. PrideGit cruza tareas con commits, pull requests e issues, guarda decisiones y no exige trabajar con tickets.

**¿Por qué no usar solo la IA, sin vectores?** Habría que mandarle todas las tareas cada vez: más lento y más caro. El vector deja como máximo cuatro.

**¿Y solo vectores?** No explican el motivo y confunden "mismo tema" con "mismo trabajo".

**¿Qué pasa si la IA falla o llega a su límite?** La tarea se guarda igual y la pantalla avisa que no se pudo revisar.

**¿Cómo se protegen los datos entre equipos?** Con reglas en la base (RLS). Hay pruebas automáticas que intentan leer y escribir en otro equipo, y fallan como deben.

**¿Qué datos ve Gemini?** Títulos y detalles de tareas, notas, decisiones, historial y README. No el código ni el chat. En el plan gratuito Google puede usar ese contenido; para producción haría falta un plan de pago.

**¿Son confiables los resultados?** Son una primera medida: 48 pares inventados. Sirvieron para elegir el umbral, no para prometer un porcentaje en producción.

**¿Escala?** No hice pruebas de carga. La búsqueda usa un índice de vectores y la API no guarda estado; el primer límite sería el cupo gratuito de Gemini.
