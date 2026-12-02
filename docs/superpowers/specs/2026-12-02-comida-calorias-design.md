# Comida y calorías: diseño

> **Actualización 2026-12-02:** Matías pidió sacar la foto del plato ("no es necesario"). Se eliminaron la foto, la función `calorias`, la tabla `food_scans` y el cambio de CSP. Quedan la tabla de alimentos, la carga a mano y la meta diaria con ajuste. Lo que sigue sobre la foto queda solo como registro.

Fecha: 2026-12-02 · Estado: pedido por Matías ("haz todo y sigue con las fotos y calorías"); no revisó este documento. Las decisiones marcadas *(criterio propio)* las tomé yo y él las puede cambiar.

## Por qué

Matías quiere sacarle una foto al plato y que la app le diga cuántas calorías tiene. Esas calorías se van sumando en el día y se comparan con una meta diaria calculada para llegar a su objetivo de peso. El cálculo tiene que apoyarse en evidencia o en cómo lo resuelven otras apps. Se acepta algo de error. Por ahora es para uso propio; la arquitectura tiene que servir también si la app se vende.

## Qué se construye

1. **Pantalla Comida** (`#/comida`). Se entra desde una tarjeta "Comida de hoy" en el inicio. La barra inferior no cambia *(criterio propio: ya tiene 7 accesos)*. Muestra:
   - un anillo con las calorías comidas frente a la meta;
   - barras de proteína, carbohidratos y grasas;
   - la lista de comidas del día;
   - tres formas de cargar comida: foto, buscar un alimento o cargarla a mano.
2. **Foto del plato.** Se saca con la cámara o se elige de la galería. La app achica la imagen a 1024 px como máximo y la manda a una función de Supabase, `calorias`, que la analiza con Claude (modelo `claude-opus-5-5`, visión). Vuelve una lista de alimentos, cada uno con gramos estimados, kcal, proteína, carbohidratos y grasas, y qué tan segura está la estimación.
   - Antes de guardar, la app muestra esa lista. Se pueden cambiar los gramos de cada alimento (las kcal se recalculan en proporción) o borrar alimentos que no correspondan. Corregir la porción es lo que más achica el error.
   - La foto no se guarda en ningún lado; solo se guardan los números.
3. **Buscar un alimento.** Una tabla incluida en la app con unos 40 alimentos comunes y sus valores cada 100 g, sacados de la base del USDA (FoodData Central). Se elige el alimento, se ponen los gramos y listo. Funciona sin internet.
4. **Carga a mano.** Nombre, kcal y, si se sabe, proteína.
5. **Meta diaria**, configurable en una hoja "Tu meta":
   - **Datos:** sexo, edad, altura, nivel de actividad (baja, media o alta) y objetivo (bajar grasa, mantener o ganar músculo). El peso sale del último "Peso corporal" cargado en Progreso → Cuerpo; si no hay, se pide.
   - **Gasto en reposo:** fórmula de Mifflin-St Jeor, `10·kg + 6,25·cm − 5·edad + 5` para hombres y `−161` en lugar de `+5` para mujeres. Es la de mejor precisión en la revisión de Frankenfield et al., 2005.
   - **Gasto del día:** gasto en reposo × 1,375 (baja), 1,55 (media) o 1,725 (alta).
   - **Ritmo:**
     - bajar: −0,5 % del peso por semana;
     - mantener: 0;
     - ganar: +0,25 % del peso por semana.
     - Se usa 7700 kcal por kg. La meta queda en gasto del día + ritmo × 7700 / 7, y nunca baja de 1500 kcal en hombres ni de 1200 en mujeres.
   - **Macros:**
     - proteína 1,8 g por kg (Morton et al., 2018: el beneficio se estabiliza en ~1,6 g/kg, con un límite superior de ~2,2);
     - grasas 25 % de las kcal;
     - carbohidratos, el resto.
6. **Ajuste con tus datos reales** (como hace MacroFactor). Necesita al menos 14 días con comidas cargadas en los últimos 28 y al menos 3 pesajes que abarquen 10 días o más. Con eso:
   1. Se calcula la tendencia del peso (regresión lineal sobre los pesajes) y el promedio de kcal de los días cargados.
   2. El gasto real observado es `promedio kcal − pendiente kg/día × 7700`, limitado a ±25 % del calculado con la fórmula.
   3. El gasto usado es una mezcla de los dos: el observado pesa hasta 80 % a medida que hay más días cargados.
   4. La pantalla indica "Ajustado con tus datos de las últimas semanas".
   - Así, si la foto calcula sistemáticamente de menos, la meta se corrige sola mirando la balanza.

## Cómo se construye

- **Datos.** Se guardan en el mismo estado local que ya se sincroniza:
  - `state.food = [{ id, date, t, name, kcal, p, c, f, g, src }]`, con `src` = `foto`, `tabla` o `mano`. Se limpia en `sanitizeState` con topes: hasta 20 000 registros, kcal entre 0 y 5000 por alimento.
  - `state.nutri = { sex, age, cm, act, goal }`.
- **Función de Supabase** `supabase/functions/calorias/index.ts` (Deno):
  - Solo atiende a usuarios con sesión iniciada. Supabase verifica el token por defecto y la función lo vuelve a leer para saber quién llama.
  - Rechaza imágenes de más de 1,5 MB.
  - Permite hasta 40 fotos por usuario por día *(criterio propio)*, contadas en la tabla `food_scans` (RLS activado, sin acceso desde el cliente; la función escribe con la clave de servicio).
  - Llama a Claude con `@anthropic-ai/sdk`, salida estructurada (JSON Schema), `effort: "medium"` y, por defecto, la red de respaldo del servidor ante rechazos (`fallbacks: "default"`).
  - La clave `ANTHROPIC_API_KEY` vive como secreto de Supabase. Nunca llega al teléfono.
- **Sin cuenta o sin la función instalada.** El botón de foto explica qué falta, y la búsqueda y la carga a mano siguen funcionando.
- **Privacidad.** La página de privacidad suma que la foto se envía a Anthropic solo para analizarla y no se guarda. Las comidas y la meta no se comparten en la Arena.

## No se hace

- Escanear códigos de barras.
- Una base de alimentos grande.
- Micronutrientes.
- Recetas.

## Sería un fracaso si

- La clave de la IA queda expuesta en el teléfono.
- Se pierden comidas al sincronizar.
- La meta da números peligrosos, por ejemplo menos de 1200 kcal.
- La app deja de funcionar sin conexión.

## Lo que tiene que hacer Matías (una sola vez)

1. Crear una clave en console.anthropic.com.
2. En Supabase: crear la función `calorias` pegando `supabase/functions/calorias/index.ts` y guardar el secreto `ANTHROPIC_API_KEY`.
3. Volver a correr `supabase/schema.sql` para crear la tabla `food_scans`.

Los pasos detallados están en `docs/COMIDA.md`.
