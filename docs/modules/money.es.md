# Dinero

Dos reglas lo gobiernan todo.

**Conservación.** Cada dólar que paga un cliente está en exactamente uno de tres
lugares: asignado a una factura, retenido como depósito en una orden, o en el
saldo a favor del cliente. Los tests verifican la suma, y los agregados que
hacen join se controlan contra el libro mayor crudo, así un join nunca puede
dejar escapar dinero en silencio.

**El historial es de solo agregar.** Una factura emitida no se edita. Un cargo
anulado se convierte en una nota de crédito compensatoria. Una reversión vuelve
por donde vino.

## Precios

`server/services/pricingResolution.ts` resuelve una tarifa por precedencia:
tarifa de contrato específica del cliente → predeterminado de categoría →
tarifa de activo. Los niveles son day / week / month / 28-day;
`multiItemPricing.ts` reparte el total de una orden entre unidades para que
el reporte de ingresos por unidad se mantenga honesto.

El envío se fija por banda de distancia (`shipping_pricing_*`), el seguro por una
tarifa configurable, los depósitos por una tabla de reglas indexada por la
duración del alquiler (`deposit_rules`).

## Facturas

`invoiceGenerator.ts` se construye a partir de la orden, guarda el desglose de
impuestos como texto en la factura, y es idempotente mediante un `sourceKey`.
Los impuestos vienen de `taxCalculation.ts`, que lee `tax_rates` por provincia:
HST solamente donde la provincia lo tiene, GST + PST donde no.

`status = 'sent'` significa **emitido** — contabilizado en cuentas por cobrar,
fecha de vencimiento corriendo. No dice nada sobre la entrega. Si el cliente lo
recibió realmente es `emailSentAt`, escrito solo después de que el proveedor
aceptó el mensaje.

## Depósitos y crédito

Un depósito se retiene contra la orden. Cuando la orden cierra debe ir a algún
lugar explícito: aplicado al alquiler (`appliedAt`) o movido al saldo del
cliente (`transferredToCreditAt`). Ambos marcadores quedan excluidos de
«retenido» — chequeá ambos, o la UI y la cola de trabajo no coincidirán sobre
el mismo dólar.

`customer_credit_entries` es un libro mayor, no una columna de saldo. Las
entradas recalculadas hacen upsert en un `sourceKey` para que un recálculo no
se componga; las entradas de evento se agregan al final.

## Cobranzas

`/admin/collections` ordena a los clientes por **monto adeudado × días de
atraso** — cualquiera de las dos dimensiones por sí sola entierra a la otra.
Los intentos de contacto se registran en `customer_interactions`; una fecha de
seguimiento futura saca a ese cliente de la lista de hoy hasta que llegue.
