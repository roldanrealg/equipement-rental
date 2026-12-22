# Despliegue y recuperación

## Primera instalación

Compilá el Dockerfile provisto con Node 22. Incluye la app compilada y la herramienta de bootstrap; las dependencias de tiempo de ejecución excluyen Vite y la cadena de herramientas de compilación.
Configurá `DATABASE_URL`, `BOOTSTRAP_ADMIN_PASSWORD` (20+ caracteres aleatorios), `APP_TIMEZONE`, con `VITE_APP_TIMEZONE` coincidente en tiempo de compilación, `CRON_TIMEZONE`, `SITE_URL` y `VITE_APP_URL`. Usá `admin` o configurá `BOOTSTRAP_ADMIN_USERNAME`.

La transacción de arranque toma un bloqueo advisory de PostgreSQL. Solo se inicializa un schema público vacío. El administrador recibe un hash de bcrypt; no se instalan cuentas demo, clientes ni registros financieros. Un schema externo parcialmente inicializado falla cerrado. Los usuarios y configuraciones existentes nunca se sobrescriben. Registrá la contraseña del administrador en un gestor de contraseñas; no se imprime en los logs.

Usá una base de datos y un servicio dedicados. Este repositorio es separado del servicio Mr Bin Rentals del operador original. Nunca lo desplegues sobre esa base de datos sin un plan de migración explícito y verificado.

## Puertas de despliegue

1. `npm ci` y `npm run verify`: tipos, lint sin advertencias, paridad de locale, tests y bundle de producción.
2. `OPENRENTAL_TEST_DB=<unique_scratch_name> bash e2e/run-all.sh`: API real, roles, precios, facturas, depósitos y ciclo de vida de devoluciones en una nueva DB local.
3. Login en el navegador, dashboard, deep links de facturas, navegación de tablas, búsqueda, diseños 390/768/1440px, chino/inglés, comportamiento de errores/reintentos.
4. `npm audit --omit=dev`. Las advertencias de desarrollo restantes deben estar documentadas.
5. Ejecutá el artefacto construido con dependencias de producción, ejecutá el bootstrap dos veces, verificá un administrador, probá la disponibilidad y luego verificá el SIGTERM ordenado.
6. Hacé una copia de seguridad de la base de datos de destino y guardá la identidad del despliegue actual antes de reemplazar una versión en ejecución. `railway up` usa `railway.json` y solo se vuelve saludable cuando `/health/ready` funciona. Verificá la versión/revisión desplegada, el login y las rutas del navegador tras el despliegue.

`/health` es la vitalidad del proceso; `/health/ready` verifica una tabla de base de datos requerida, devuelve 503 en caso de fallo y nunca emite detalles de conexión. `APP_REVISION` debe identificar el artefacto subido exacto, especialmente para una compilación local sin commitear.

## Reversión

Mantené disponible el despliegue exitoso anterior de Railway. Si fallan las verificaciones post-despliegue, re-desplegá ese artefacto y repetí las verificaciones de disponibilidad y login. Este release no agrega cambios de schema a bases de datos existentes, por lo que la reversión de la aplicación no requiere revertir datos financieros. No restaurés una copia de seguridad de base de datos sobre transacciones de clientes más recientes sin reconciliarlas. Usá una base de datos separada para probar la restauración de una copia de seguridad antes de cualquier futura migración de schema.

El programador 2.0 mantiene un bloqueo advisory de sesión de PostgreSQL en una conexión reservada para cada trabajo, además del `noOverlap` local. Se prueban la contención de dos procesos y la recuperación de excepciones. Mantené el despliegue en una réplica hasta una aceptación más amplia de escalado y carga; los bloqueos no prometen una ejecución exactamente una vez después de una pérdida de conexión o un fallo. Los reintentos de efectos secundarios conservan su libro mayor existente y no deben inferirse como exitosos a partir de un tick de cron.

## Mantenimiento automático

La tarea de Codex del propietario tiene una continuación horaria para inspeccionar evidencias, implementar actualizaciones acotadas, validar y desplegar cambios autorizados. Las propuestas de dependencias están configuradas semanalmente en Dependabot. Las actualizaciones mayores deben tratarse individualmente; no se configura una fusión automática general. Los flujos de trabajo de GitHub surten efecto solo tras la publicación del repositorio. Nunca consideres una edición local de un flujo de trabajo una ejecución de CI exitosa.

Las integraciones de notificaciones de negocio permanecen deshabilitadas hasta que se configuren explícitamente. El despliegue y el mantenimiento no deben crear pagos de clientes ni enviar mensajes de prueba a clientes reales. Los logs contienen IDs de solicitud y campos de credenciales redactados; correlacioná un error usando el `X-Request-ID` de la respuesta.

## Política de copias de seguridad de instancia verificada

El despliegue dedicado usa snapshots diarios (retención de seis días) y snapshots semanales (retención de 27 días), más un snapshot RC1 capturado manualmente. Se restauró una copia de seguridad lógica en una base de datos local aislada. El estado de PITR continuo no está habilitado; no prometás recuperación a un segundo arbitrario. El mantenimiento horario local de Codex requiere que el host permanezca disponible; el hosting de Railway y la programación de copias de seguridad de volúmenes son independientes de ese host.
