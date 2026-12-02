# Rediseño visual de Imperium — diseño

Fecha: 2026-12-02 · Estado: borrador para aprobar

## Por qué

Matías quiere que Imperium se vea tan profesional como IronFit (ironfit-ar.vercel.app), para poder venderla. Lo que hace que IronFit se vea así, según el recorrido completo de su app:

1. Fotos de borde a borde (bienvenida, tarjeta del entreno del día, ejercicios).
2. Tipografía de títulos muy gruesa, angosta y en mayúsculas; números enormes.
3. Un solo color fuerte con brillo, botones grandes tipo píldora.
4. Bienvenida guiada: una pregunta por pantalla con barra de pasos y animación final "Armando tu plan".
5. Pantallas con contenido real (consejo del día, tablero de tarjetas, botón "+" central).

Imperium tiene que tomar esas **cualidades** con su propia identidad. No es un clon.

## Decidido por Matías

- **El color no cambia nunca**: el naranja #FF5C22 y la paleta actual (fondo #111111, paneles #181818 y #202020, líneas #2a2a2a) quedan como están.
- **La Arena no se toca.**
- **Imágenes: camino A.** Fotos de esculturas clásicas (gladiadores, guerreros, cuerpos de mármol) de colecciones de museos con licencia libre (CC0 o dominio público), tratadas en blanco y negro con un leve tono naranja.
- **Orden**: primero este rediseño, después la sección de comida y calorías, que ya se construye con el estilo nuevo.

## Opciones de imágenes que se consideraron

| | Qué es | A favor | En contra |
|---|---|---|---|
| **A (elegida)** | Esculturas clásicas de museos (CC0) | Encaja con "Imperium" y los rangos romanos; ninguna app de gimnasio se ve así; uso comercial libre | No muestra gente real entrenando |
| B | Fotos de stock de gente entrenando (Unsplash, Pexels) | Lo más parecido a IronFit | Fotos repetidas en mil apps; se ve genérica |
| C | Sin fotos: tipografía y degradados | Rápido y liviano | Menos impacto |

## Restricciones

- La app es vanilla JS, se sirve desde GitHub Pages y funciona sin conexión (service worker). No se agregan frameworks.
- La política de seguridad del sitio solo permite imágenes y fuentes propias (`img-src 'self'`, `font-src 'self'`). Las fotos se descargan una vez, se procesan y se guardan en el repositorio (`img/`).
- Peso total de las fotos: menos de 1 MB. Cada una pesa entre 60 y 150 KB, en WebP. Las de la bienvenida y el inicio van en la precarga del service worker; el resto se guarda en caché al usarse.
- Cada foto lleva su fuente y su licencia en `docs/CREDITOS.md`. Solo se aceptan obras marcadas como dominio público o CC0 por el propio museo (por ejemplo, la colección abierta del Metropolitan Museum, que publica un campo `isPublicDomain`).
- Para descargarlas hace falta habilitar la red de la sesión para el museo elegido. Matías aprueba ese permiso cuando aparezca.
- Texto legible sobre las fotos: degradado oscuro debajo del texto y contraste mínimo de 4.5:1 para el texto normal.
- Al publicar se cambia la versión del service worker y se fusiona en `main`, como en cada cambio.

## Diseño

### Tipografía
- **Títulos y números grandes**: Archivo, la fuente que la app ya incluye. Se usa en su versión más angosta (ancho 62%) y más gruesa (peso 800–900), en mayúsculas. No hace falta agregar ningún archivo nuevo.
- **Encabezado en dos líneas**: una línea chica y liviana arriba y una grande abajo. Por ejemplo, "Buenas tardes," arriba y "MATÍAS" abajo, o "Tu rutina" arriba y "SEMANA" abajo.
- **Cinzel** queda solo para la marca: el logo "IMPERIUM" y los nombres de rango (Recluta, Legionario…). Es lo que separa la identidad romana de IronFit.
- El texto común sigue igual (Archivo normal).

### Imágenes
- Entre 6 y 8 fotos de esculturas, procesadas así: blanco y negro, contraste alto, sombra oscura en los bordes y un tono naranja leve que sale de la misma paleta.
- Dónde van:
  - fondo de la bienvenida;
  - fondo de la pantalla de inicio de sesión;
  - tarjeta grande "Hoy" en el inicio;
  - tarjeta del rango en el inicio;
  - pantalla de entrenamiento terminado.
- Las fotos son decoración: llevan `alt=""` y la app funciona igual si no cargan.

### Componentes
- **Botón principal**: píldora alta (52–56 px) en naranja, con un degradado sutil del mismo naranja y un leve resplandor naranja debajo.
- **Tarjeta héroe "Hoy"**: foto de fondo, nombre del día de la rutina en letras grandes ("PECHO Y TRÍCEPS"), cantidad de ejercicios y minutos estimados, y un botón "Entrenar". Si el día es de descanso, lo dice con un consejo corto.
- **Tira de días**: los 7 días de la semana en círculos, con el de hoy marcado y un punto debajo de los días entrenados.
- **Tarjetas**: los mismos colores; títulos chicos en mayúsculas espaciadas y números grandes en la letra angosta.
- **Barra de pasos** en la bienvenida.
- La barra inferior y el botón central se mantienen y se ajustan a la letra y las píldoras nuevas.

### Pantalla por pantalla
- **Inicio**: saludo en dos líneas, tira de días, tarjeta héroe "Hoy", tarjeta de rango con foto (rango actual, siguiente y puntos que faltan, igual que ahora) y estadísticas del mes en números grandes. Campañas igual que ahora, con la tipografía nueva.
- **Bienvenida**: pantalla de entrada con foto a pantalla completa, "IMPERIUM" y un botón "Empezar". Después, una pregunta por pantalla con barra de pasos: nombre, objetivo, días por semana y rutina sugerida. Termina con la animación "Armando tu plan" y la rutina queda cargada. Las respuestas son las mismas que pide hoy, repartidas en más pantallas.
- **Entrenar (en vivo)**: nombre del ejercicio en letras grandes, "SERIE 1/3" bien visible, botones de peso y repeticiones más grandes y botón "Serie completada" en píldora.
- **Fin del entrenamiento**: pantalla con foto, resumen en números grandes y el botón de compartir que ya existe.
- **Rutina, Progreso, Correr, Caminata, Fútbol, Metas, Ajustes, Inicio de sesión**: mismo contenido y mismas funciones, con la tipografía, los encabezados, las tarjetas y los botones nuevos. Los gráficos no cambian.
- **Arena**: no se toca su contenido ni su diseño. *(Ver la pregunta abierta 1.)*
- **Privacidad y términos**: solo la tipografía.

## No se hace

- Fotos por ejercicio ("cómo se hace") ni el muñeco del cuerpo con músculos. Quedan para más adelante.
- Cambios en los datos, en la sincronización con Supabase o en las reglas de puntos.
- La sección de comida y calorías: es el próximo proyecto.

## Sería un fracaso si

- Se parece a un clon de IronFit: color verde, sus fotos, sus textos o sus pantallas copiadas tal cual.
- La app queda más lenta, pesa mucho o deja de funcionar sin conexión.
- El texto sobre las fotos no se lee bien.
- Se rompe algo de lo que ya funciona. Las pruebas actuales tienen que seguir pasando.

## Cómo se prueba

- Las pruebas de Playwright que ya existen (onboarding, historial, compartir, arena, gráficos, etc.), ajustadas si cambian los textos de la bienvenida.
- Capturas antes y después de cada pantalla a 390 px de ancho, y revisión a 320 px (teléfono chico).
- Contraste del texto sobre las fotos.
- Funcionamiento sin conexión después de la primera carga.

## Queda a criterio de quien lo construya

- Qué estatuas concretas usar, siempre dentro de CC0 o dominio público, con buena resolución y sin desnudos explícitos, porque es una app para vender.
- Los tamaños exactos, los espaciados y la animación de "Armando tu plan".
- Si el encabezado en dos líneas se arma como un componente compartido o pantalla por pantalla.

## Preguntas abiertas para Matías

1. **¿La Arena hereda los cambios generales?** Por ejemplo, la letra nueva de los títulos, los botones en píldora y la barra superior e inferior. Propuesta: el contenido y el orden de la Arena no se tocan, pero sí toma la letra y los botones nuevos, para que no parezca de otra app. La alternativa es dejarla exactamente como está hoy.
