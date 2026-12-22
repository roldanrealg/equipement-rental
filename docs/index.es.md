# Documentación

Empezá por el [README](../README.md) para saber qué es OpenRental y cómo ejecutarlo,
y [CONTRIBUTING](../CONTRIBUTING.md) para saber cómo se integra un cambio.

Estas páginas son el mapa que querés tener abierto mientras leés el código.

| Página | Cubre |
|---|---|
| [rentals.md](modules/rentals.md) | Ciclo de vida de la orden, la máquina de estados, disponibilidad, renovaciones |
| [money.md](modules/money.md) | Precios, facturas, depósitos, el libro de crédito, cobros |
| [customers.md](modules/customers.md) | Registros de clientes, clasificación, límites de crédito, acceso al portal |
| [database.md](modules/database.md) | Línea base del esquema, reglas de migración, el espejo de Drizzle |

## Estructura

```
server/
  _core/        express + tRPC wiring, auth, dates, logging
  routers/      one tRPC router per domain (47)
  services/     business logic, reusable across routers (70)
  jobs/         cron: reminders, late fees, overdue flips, lifecycle retries
  db/           connection, seeds
client/src/
  pages/admin/  back office
  pages/portal/ customer self-serve
  pages/        field PWA (inspections, deliveries, signatures)
  i18n/         en + zh message catalogues
shared/         code both sides import — state machine, pricing types, constants
drizzle/        hand-maintained typed schema mirror
sql/            000_baseline.sql + incremental migrations
tests/          1,429 unit tests
e2e/            python harness driving a scratch database
```
