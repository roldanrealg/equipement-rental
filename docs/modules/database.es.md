# Base de datos y migraciones

## Reglas

- **La línea base es un archivo único.** `sql/000_baseline.sql` crea las 63 tablas.
  Aplicálo con `npm run db:baseline`.
- **Las migraciones son SQL escrito a mano, numeradas**: `sql/NNN_description.sql`,
  crecientes y **idempotentes** — con guards de valores, `ON CONFLICT`, `IF NOT EXISTS`.
  Volver a ejecutar la carpeta debe ser seguro.
- **Nunca edites una migración que ya se haya enviado.** Escribí una correctiva.
- **No se usan `drizzle-kit push` / `migrate`.** `drizzle/schema.ts` es un
  espejo mantenido a mano que existe para que el query builder esté tipado; no es
  la fuente de verdad y hacer push desde ahí hará que tu esquema se desvíe. Cuando
  agregues una columna en SQL, espejalo ahí en el mismo commit — un espejo faltante
  compila bien localmente y rompe en runtime.
- **Verificá cualquier cosa que involucre PL/pgSQL contra una base de datos real.**
  Los mocks no ejecutan los cuerpos de función.

## Trampas

- **`numeric` vuelve como un string.** postgres.js no hace coerción; `parseFloat`
  en el sitio de lectura. Ordenar una columna numérica como un string está mal
  de una manera que parece correcta — ver `client/src/lib/tableSort.ts`.
- **Las fechas son fechas de calendario en `APP_TIMEZONE`**, no instantes UTC. Usá
  los helpers en `server/_core/dateUtils.ts`; no hagás tu propio `AT TIME ZONE`.
- **No bindeés un `Date` de JS dentro de un fragmento `sql\`\`` crudo.** postgres.js tira
  `ERR_INVALID_ARG_TYPE` antes de que se envíe la consulta, y si el llamante lo traga
  la falla aparece como un cero. Interpolá `date.toISOString()`.

## Archivos

- `sql/000_baseline.sql` — esquema completo
- `drizzle/schema.ts` — espejo tipado
- `server/db/core.ts` — pool y conexión
- `server/db/seed.ts`, `server/db/seedDemo.ts` — datos base y demo
