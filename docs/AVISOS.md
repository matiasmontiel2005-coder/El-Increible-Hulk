# Avisos: notificación cuando alguien empieza a entrenar

Las notificaciones llegan aunque la app esté cerrada. Para que funcionen hace falta,
una sola vez, instalar la función `avisar` en Supabase y volver a correr `schema.sql`.
**No hace falta crear ninguna clave ni secreto**: la función crea sus propias claves la
primera vez que se usa.

## 1. Actualizar la base de datos

En Supabase, **SQL Editor**: pegá todo `supabase/schema.sql` y ejecutalo (se puede correr
las veces que quieras). Crea la tabla `push_subs` (los dispositivos de cada persona) y dos
tablas internas que ningún cliente puede leer: las claves de los avisos y el límite.

## 2. Instalar la función

1. **Edge Functions → Deploy a new function → Via Editor**.
2. Nombre: `avisar` (exactamente así).
3. Borrá el código de ejemplo y pegá todo `supabase/functions/avisar/index.ts`.
4. Tocá **Deploy**. Dejá activada la opción **Verify JWT**.

> Con la terminal: `supabase functions deploy avisar`.

## 3. Activarlos en cada teléfono

En la app, con tu cuenta: **Ajustes → Avisos → "Avisarme cuando un rival empiece a
entrenar"**. El navegador pide permiso. Después tocá **Probar aviso**: tiene que llegarte
una notificación "Los avisos funcionan".

- **Android (Chrome):** funciona directo.
- **iPhone:** hace falta iOS 16.4 o más nuevo **y la app instalada** (Compartir → Agregar a
  pantalla de inicio). Se activa desde la app instalada, no desde Safari.

## Cómo funciona

- Al empezar un entrenamiento de gimnasio (de tu rutina o libre), la app le avisa a la función.
- La función manda la notificación a quienes ven tu progreso: tu grupo, o la Arena abierta si
  no tenés grupo. Solo a quienes tienen activado **Compartir mi progreso** y activaron los avisos.
  No te llega a vos. Si tenés **Compartir mi progreso** apagado, no avisás a nadie.
- Límite: **un aviso cada 20 minutos por persona**, para que nadie reciba spam si cancela y
  vuelve a empezar.
- Tocar la notificación abre la Arena, donde se ve el entrenamiento en vivo.
- Si alguien desinstala la app o bloquea los avisos, su dispositivo se borra solo de la lista.

## Costo y privacidad

- Los avisos no tienen costo: usan el servicio de notificaciones del propio navegador (Google,
  Apple o Mozilla según el dispositivo) y la función de Supabase, que para este uso entra de sobra
  en el plan gratis.
- Cada aviso lleva el nombre de gladiador de quien empieza y el nombre de su entrenamiento. Va
  cifrado de punta a punta entre la función y el dispositivo.
- La página de privacidad de la app ya lo explica.
