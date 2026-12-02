# Comida y calorías: cómo activar la foto del plato

La sección **Comida** funciona sin configurar nada: podés calcular tu meta, buscar
alimentos en la tabla y cargar comidas a mano.

Para que **Foto del plato** funcione hace falta, una sola vez, instalar la función
`calorias` en Supabase y darle una clave de la IA (Claude, de Anthropic). La clave
queda guardada en Supabase y nunca llega al teléfono.

## 1. Crear la clave de la IA

1. Entrá a **console.anthropic.com** y creá una cuenta (o iniciá sesión).
2. En **Billing**, cargá crédito. Cada foto cuesta entre 2 y 5 centavos de dólar aproximadamente (incluye el razonamiento de la IA). Con 5 fotos por día son unos 3 a 8 dólares por mes.
3. En **API Keys**, tocá **Create Key**, ponele de nombre `imperium` y copiá la clave
   (empieza con `sk-ant-`). Solo se muestra una vez.

## 2. Guardar la clave en Supabase

1. En tu proyecto de Supabase: **Edge Functions → Secrets** (o **Project Settings → Edge Functions**).
2. Agregá un secreto con nombre `ANTHROPIC_API_KEY` y como valor la clave del paso 1.

## 3. Crear la función

1. **Edge Functions → Deploy a new function → Via Editor**.
2. Nombre: `calorias` (exactamente así).
3. Borrá el código de ejemplo y pegá todo el contenido de
   `supabase/functions/calorias/index.ts`.
4. Tocá **Deploy**. Dejá activada la opción **Verify JWT** (viene así por defecto): así solo
   pueden usarla personas con sesión iniciada.

> Si preferís la terminal: `supabase functions deploy calorias` y
> `supabase secrets set ANTHROPIC_API_KEY=sk-ant-...`.

## 4. Actualizar la base de datos

En **SQL Editor**, pegá todo `supabase/schema.sql` y ejecutalo. Se puede correr las veces
que quieras: crea la tabla `food_scans`, que cuenta las fotos de cada persona por día
(máximo 40). Si no corrés este paso, las fotos funcionan igual pero **sin límite diario** (la función lo avisa en sus registros).

## 5. Probar

En la app, con tu cuenta: **Inicio → Comida de hoy → Foto del plato**. Si aparece
"La función de fotos todavía no está instalada", revisá que el nombre sea `calorias`.

## Qué tan exacto es

- La IA identifica los alimentos y **estima** la porción. El error típico de una estimación
  por foto está en los gramos, sobre todo de aceite y salsas. Por eso, antes de guardar,
  la app muestra cada alimento con sus gramos para que los corrijas.
- La meta diaria sale de la fórmula de **Mifflin-St Jeor** (la más precisa en la revisión de
  Frankenfield y colegas, 2005), con proteína de 1,8 g por kg (Morton y colegas, 2018).
- Cuando tenés **14 días cargados y 3 pesajes en 10 días o más**, la app compara lo que comiste
  con cómo cambió tu peso real y ajusta la meta sola, como hace MacroFactor. Así, si las
  fotos calculan de menos o de más de forma sistemática, la meta se corrige mirando la balanza.
