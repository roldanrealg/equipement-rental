# Alquileres

Quote → order → approved → active → renewal / swap → return → closed.

## La máquina de estados es un archivo

`shared/rentalStateMachine.ts` define las transiciones permitidas. Los routers del servidor y los tests la importan, así que una transición ilegal en la máquina es ilegal en todas partes. Cambiá los flujos allí primero.

Los estados terminales son `completed`, `cancelled`, `rejected`.

## Los efectos secundarios son reclamables, no "fire-and-forget"

Alcanzar un estado tiene consecuencias: generar el PDF del contrato, conciliar la factura, notificar. Se modelan como **efectos del ciclo de vida** (`server/services/rentalLifecycle.ts`, tabla `rental_lifecycle_effects`) que se reclaman, ejecutan y liquidan. Una falla entre dos efectos reintenta el pendiente en lugar de dejar el pedido a mitad de transición, y un cron de reintento (`server/jobs/rentalLifecycleEffectsCron.ts`) limpia lo que quede atascado.

Si agregás un efecto, agregalo a `getLifecycleEffectsForStatus` **y** manejalo en ambas rutas de ejecución (la ruta del router en línea y el cron de reintento). Habilitar solo uno de ellos produce un bug que parece intermitente.

## La disponibilidad se deriva, nunca se almacena dos veces

`server/services/fleetAvailability.ts` calcula si una unidad está libre a partir de bloqueos reales: un alquiler activo, una orden de trabajo abierta, una devolución pendiente. La etiqueta de la lista y el desplegable de asignación leen la misma función, por lo que no pueden discrepar — una versión anterior guardaba una columna de estado al lado y las dos se desincronizaron.

## Alquileres mensuales abiertos

Los alquileres mensuales sin fecha de fin se liquidan por ciclo (`rollingSettlement.ts`, `rollingSettlementCron.ts`) en lugar de al momento de la devolución. `rental_rolling_terms` guarda el ciclo; `OPEN_ENDED_END_DATE` es el centinela.

## Archivos clave

- Routers: `rentalRequests`, `rollingRentals`, `rentalCharges`,
  `rentalPrepayments`, `extensionRequests`, `rentalAssetProgress`, `dispatch`,
  `workOrders`, `damageClaims`, `quotations`
- Servicios: `fleetAvailability`, `fleetRelease`, `assetAssignment`,
  `chargeWaiver`, `extensionApproval`, `editableGuard`
- UI: `client/src/pages/admin/RentalManagement/`
