# Features-map — OpenRental

## 1. Visión general

Sistema de gestión de alquiler de equipos construido para yards de renta norteamericanos. Stack: TypeScript estricto, Express + tRPC, Drizzle sobre PostgreSQL, React + Vite + Tailwind, Vitest, PDFKit. Despliega como un único proceso Node.

- **63 tablas** (`sql/000_baseline.sql` + migraciones numeradas idempotentes en `sql/`)
- ~80k líneas de TypeScript, 1,442 tests unitarios
- Dos idiomas: en + zh (catálogos en `client/src/i18n/`)
- Zona horaria única autoritaria (`APP_TIMEZONE`); falla al boot si es inválida

## 2. Dominios de negocio

### Rentals — ciclo de vida de la orden

`quote → order → approved → active → renewal/swap → return → closed`

- Máquina de estados única: `shared/rentalStateMachine.ts` (terminales: completed, cancelled, rejected)
- Side effects como efectos de ciclo de vida claimable/ejecutado/settled (`rentalLifecycle.ts`, `rentalLifecycleEffects.ts`, tabla `rental_lifecycle_effects`); cron `rentalLifecycleEffectsCron.ts` reintenta los pendientes
- Disponibilidad derivada de bloqueos reales (renta activa, OT abierta, devolución pendiente): `fleetAvailability.ts`
- Rentas abiertas/rolling con ciclo de settlement: `rollingSettlement.ts`, `rollingSettlementCron.ts`
- Routers: `rentalRequests`, `rollingRentals`, `rentalCharges`, `rentalPrepayments`, `extensionRequests`, `rentalAssetProgress`, `dispatch`, `workOrders`, `damageClaims`, `quotations`, `rentalFleet`

### Money — precios, facturación, depósitos, cobros

- Regla de conservación: cada dólar está en exactamente un lugar (factura, depósito retenido o saldo de crédito del cliente)
- Precios por precedencia: tasa cliente → categoría → activo (`pricingResolution.ts`); niveles día/semana/mes/28-días; `multiItemPricing.ts` reparte entre unidades
- Entrega por banda de distancia (`shipping_pricing_*`); seguro por tasa configurable; depósitos por regla según longitud de renta (`deposit_rules`)
- Facturas append-only: `invoiceGenerator.ts` con `sourceKey` idempotente; desglose de impuestos guardado como texto en la factura (`taxCalculation.ts`, Canadá: HST o GST+PST por provincia)
- `status='sent'` = emitido (receivable); entrega real = `emailSentAt`
- Depósitos: al cerrar la orden van a renta (`appliedAt`) o a saldo de crédito (`transferredToCreditAt`)
- `customer_credit_entries` = ledger (upsert por `sourceKey`, no columna de saldo)
- Cobros: `/admin/collections` rankea por **monto adeudado × días atrasados**; interacciones en `customer_interactions`

### Customers — registros, clasificación, crédito, portal

- `customers`: soft-delete (`deletedAt`), merge log por duplicados de teléfono; el teléfono es el identificador fiable
- Clasificación: industria (primaria + secundarias) e idioma preferido (`en/zh/other`) — `shared/customerClassification.ts`
- Crédito: `creditLimit` + `creditEnforcement.ts`; `creditWarning.ts` para aviso en la orden; órdenes de crédito se cierran y no las reabre nadie bajo super admin
- Portal: auth por teléfono OTP (`customerAuth.ts`); ve solo sus propias órdenes/facturas

### Database — esquema y migraciones

- Baseline único + migraciones numeradas, idempotentes, nunca editadas una vez enviadas
- `drizzle/schema.ts` es espejo tipado mantenido a mano, no fuente de verdad
- `numeric` regresa como string → `parseFloat` en el sitio de lectura
- Fechas = fechas de calendario en `APP_TIMEZONE`, no instantes UTC (`server/_core/dateUtils.ts`)

## 3. Routers tRPC (servidor)

`server/routers/` — 47 routers, uno por dominio:

| Router | Qué expone |
|---|---|
| `app.router.ts` | Composición de todos los routers |
| `rentalRequests` | Órdenes de alquiler |
| `rollingRentals` | Rentas abiertas/mes a mes |
| `rentalCharges` | Cargos de renta |
| `rentalPrepayments` | Prepagos |
| `extensionRequests` | Extensiones de renta |
| `rentalAssetProgress` | Progreso del activo en renta |
| `dispatch` | Despacho |
| `workOrders` | Órdenes de trabajo |
| `damageClaims` | Reclamos por daños |
| `quotations` | Cotizaciones |
| `invoices` | Facturas |
| `payments` | Pagos |
| `depositRules` | Reglas de depósito |
| `customers` | Clientes |
| `customerCredit` | Crédito de cliente |
| `customerPricing` | Precios por cliente |
| `customerAuth` / `customerPortal` | Auth y portal cliente |
| `collections` | Cobranza |
| `equipmentCategories` / `equipmentModels` | Catálogo de equipos |
| `rentalFleet` | Flota |
| `drivers` | Conductores |
| `warehouses` | Almacenes |
| `inspections` | Inspecciones |
| `signatureEvidence` | Evidencia de firmas |
| `shipping` | Envíos |
| `promotions` | Promociones |
| `referralLedger` | Libro de referidos |
| `featureFlags` | Banderas de funcionalidad |
| `siteSettings` / `rentalSettings` | Configuración |
| `reports` | Reportes |
| `dashboard` | Panel |
| `operations` | Operaciones |
| `planning` | Planeación |
| `projects` | Proyectos |
| `users` / `rolePermissions` / `permissions` | Usuarios y permisos (5 roles) |
| `auditLog` | Log de auditoría |
| `recycleBin` | Papelera con restore |
| `contractTemplates` | Plantillas de contrato |
| `catalogSync` | Sincronización de catálogo |
| `availability` | Disponibilidad |
| `notifications` | Notificaciones |
| `loginSessions` | Sesiones |
| `search` | Búsqueda |

Auth middleware: `customerAuth.ts`, `fieldAuth.ts`, `adminAuthRoutes.ts`, `adminSession.ts`, `fieldSession.ts`.

## 4. Servicios de negocio (`server/services/`)

~70 servicios, agrupados por responsabilidad:

**Facturación y pagos:** `invoiceGenerator`, `invoicePDF`, `invoiceNumber`, `invoicePaymentReminder`, `invoiceReconciliation`, `invoiceOverdueSql`, `orderCharges`, `payments`, `contractLineItems`, `orderExtraChargesTax`

**Precios:** `pricingCalculation`, `pricingResolution`, `pricingConfig`, `priceVersions`, `priceRecalculation`, `customerPricingLookup`, `multiItemPricing`, `shiftPricing`, `taxCalculation`, `insuranceRate`, `freight`

**Depósitos y crédito:** `depositCalculation`, `creditEnforcement`, `creditWarning`, `customerCredit`, `chargeWaiver`, `prepaymentAllocation`, `heldDepositDefinition`

**Ciclo de renta:** `rentalLifecycle`, `rentalLifecycleEffects`, `rentalLineItemSync`, `rentalStatusSync`, `rentalOperationPolicies`, `rentalFleetConflict`, `midRentalSwap`, `rollingRentalOperations`, `rollingSettlement`, `rollingOverduePolicy`

**Flota y activos:** `fleetAvailability`, `fleetRelease`, `assetAssignment`, `assetEconomics`, `downtimeCalculation`, `downtimeEdit`

**Entrega y campo:** `dispatchPDF`, `inspectionPDF`, `shipping`, `signatureEvidence`, `deliveryMethod`, `fuelCalculation`

**Documentos:** `contractPDF`, `contractTemplateSeed`, `orderConfirmationPDF`, `workOrderPDF`, `workOrderNumber`, `pdfFontHelper`

**Cron/jobs:** `invoiceGenerator` (reconciliación), `lateFee`, `scheduledJobs`, `quotationGenerator`, `otp`, `smsNotify`, `notifications`

**Otros:** `auditLog`, `customerSegmentation`, `dashboardFinancials`, `dashboardOperations`, `internalWorkQueue`, `editableGuard`, `extensionApproval`, `featureFlags`, `financingPlan`, `rentalAssetProgress`, `siteSettingsHelper`, `storage`, `workOrderNumber`

## 5. Interfaz de usuario (`client/src/`)

### Admin (back office)

`client/src/pages/admin/`
- `Dashboard.tsx` — panel de operaciones (trabajo atrasado priorizado)
- `RentalManagement/` — gestión de rentas con banner de salud operativa
- `RentalFleet.tsx` — flota con badge de disponibilidad
- `Collections.tsx` — cobranza rankeada por monto × días
- `Customers.tsx`, `CustomerDetail.tsx`, `CustomerCredit.tsx`, `CustomerClassification.tsx`
- `Invoices.tsx` — detalle con precio desglosado (renta, seguro, impuesto, depósito)
- `WorkOrders.tsx`, `DamageClaims.tsx`, `Inspecciones.tsx`, `Dispatch.tsx`
- `Quotations.tsx`, `ExtensionRequests.tsx`, `Promotions.tsx`
- `Reports.tsx` y `Reports/` — utilización, ROI, ingresos por categoría/industria, planes de financiamiento, cartera vencida
- `RolePermissions.tsx`, `Users.tsx` — 5 roles con CRUD por módulo y overrides por usuario
- `AuditLog.tsx`, `RecycleBin.tsx` (restaurar), `SiteSettings.tsx`, `SystemSettings/`, `PDFTemplateSettings/`, `FeatureFlags.tsx`, `NotificationSettings/`
- `CatalogSync.tsx`, `CategoryManagement.tsx`, `CategoryPricing.tsx`, `Projects.tsx`, `Drivers.tsx`, `Warehouses.tsx`, `UserActivity.tsx`, `MobileAdminHome.tsx`
- `AdminLogin.tsx`

### Portal cliente (`client/src/pages/portal/`)

- `PortalLogin.tsx` — auth por OTP telefónico
- `PortalDashboard.tsx`, `PortalOrders.tsx`, `PortalOrderDetail.tsx`, `PortalInvoices.tsx`, `PortalDeposits.tsx`, `PortalSign.tsx`
- `PortalLayout.tsx`

### Field PWA (trabajo de campo, sin señal)

- `FieldDashboard.tsx`, `FieldDeliveries.tsx`, `FieldInspection.tsx`, `FieldAccess.tsx`
- `DriverDeliveryConfirm.tsx`, `StaffInspection.tsx`
- `RentalRequest.tsx`, `RentalStatus.tsx`, `Checkout.tsx`
- Inspecciones con fotos, contador de horas, nivel de combustible, condición, firma del cliente; cola en IndexedDB y sincroniza al recuperar señal

### Comunes

- `i18n/` — catálogos en + zh
- `lib/` — utilidades (p. ej. `tableSort.ts` para ordenar numeric como string)

## 6. Jobs / cron (`server/jobs/`)

- `lateFeeCron.ts` — cargos por mora
- `overdueCron.ts` — vencidos
- `promotePricesCron.ts` — promoción de precios
- `quotationExpiryCron.ts` — expiración de cotizaciones
- `rentalLifecycleEffectsCron.ts` — reintento de efectos de ciclo de vida
- `rentalReminderCron.ts` — recordatorios
- `rollingSettlementCron.ts` — settlement de rentas rolling
- `staleSessionCleanup.ts` — limpieza de sesiones expiradas

## 7. Core e infraestructura

`server/_core/`
- `trpc.ts` — wiring tRPC
- `auth`, `dates`, `logging`, `i18nError`, `map`, `readiness`, `security`, `context`, `logger`, `vite`

`server/db/`
- `core.ts` — pool y conexión
- `seed.ts`, `seedDemo.ts`, `seedRentalSettings.ts`, `seedTaxRates.ts` — datos base y demo

`shared/`
- `rentalStateMachine.ts`, `rentalTypes.ts`, `customerClassification.ts`, `creditOrders.ts`, `deposit.ts`, `dispatchTransitions.ts`, `insurance.ts`, `invoiceOverdue.ts`, `paymentMethod.ts`, `paymentStatus.ts`, `planning.ts`, `priceOverride.ts`, `rateLimiter.ts`, `rentalRollingListState.ts`, `rollingRental.ts`, `zodMoney.ts`, `defaultFeatureFlags.ts`, `deliveryMethod.ts`, `editReasons.ts`, `extensionRequestPresentation.ts`, `extraCharges.ts`, `freight.ts`, `operationalIntelligence.ts`, `rentalOperationPolicies.ts`, `seoRoutes.d.mts`

## 8. Tests

`tests/` — 1,442 unit tests (Vitest), cubriendo routers, servicios, utilidades, i18n, jobs, etc. Incluye subcarpetas `routers/` y `jobs/`.

`e2e/` — harness Python que conduce una base de datos de prueba (campañas de facturación, renovación abierta, despacho de campo, auth, signing, RBAC, etc.)

## 9. Scripts (`scripts/`)

Migración, seed, backfill, diagnóstico, preview de contratos, verificación de renovación abierta y progreso de activos, entre otros (`run-migrations.mjs`, `seed-template.ts`, `classify-customers.ts`, `check-bundle-budget.mjs`, `check-i18n.mjs`, etc.)

## 10. Comandos clave

```bash
npm run verify   # tsc + eslint + tests + build
npm run db:baseline
npm run seed && npm run seed:demo
npm run dev      # localhost:3000/admin (admin / admin123)
```
