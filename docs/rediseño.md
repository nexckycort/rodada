# Rediseño de la app — guía visual y alcance

Referencia: la imagen del diseño en `docs/diseno-objetivo.png` (copiada del mock). Cuando algo no esté en este documento, manda el diseño.

## Identidad visual

- **Color primario**: verde lima `#84CC16` (botones primarios, FAB, pestaña activa, progreso). `primaryForeground` oscuro `#1A2E05` para texto sobre lima.
- **Texto/principal**: casi negro `#111827`. **Fondo**: blanco `#FFFFFF` en tarjetas, `#F6F7F9` (gris muy claro) en pantalla. `border` `#E5E7EB`.
- **Éxito** `#16A34A` sobre `#DCFCE7` (chips "Al día", "Vigente", check de estado). **Advertencia** `#D97706` sobre `#FEF3C7`. **Peligro** `#DC2626` sobre `#FEE2E2`.
- **Tarjetas**: radio grande (24, `borderCurve: 'continuous'`), borde fino, sombra suave (`0 4px 12px rgba(17,24,39,0.06)`).
- **Títulos de pantalla**: negrita 800. Los "section titles" (`Documentos y obligaciones`, `Próximos servicios`) van en negrita 700 tamaño `heading`, dentro de la tarjeta o arriba de la lista.
- Los iconos siguen siendo `expo-symbols` (`SymbolView`) y heredan el color del contexto.
- Todo pasa por los tokens existentes (`packages/theme` + `components/ui/tokens`): actualiza los valores de la paleta en `packages/theme/src/index.ts` (light y dark; en dark, lima más claro `#A3E635` y fondos oscuros `#0B0F0A`/`#111827`), no escribas hex en las pantallas.

## Navegación

Pestañas (Expo Router, `app/(tabs)/`): **Inicio** (`home.tsx`, nueva), **Rodadas** (`history.tsx`, renombrada de History), **Vehículo** (`bike.tsx`), **Más** (`more.tsx`, renombrada de Settings). En el centro de la barra, un **botón play circular lima** (más grande que la barra, elevado) que abre la pantalla de grabación: la grabación sale de las pestañas y pasa a `app/record.tsx` (pantalla completa fuera del tab bar; el botón centra con `router.push('/record')`). Mantén el ícono de pestaña activa relleno y el inactivo en gris.

## Pantallas

### 1. Inicio (`home.tsx`)

- Saludo: "Hola, {nombre}" (nombre de la cuenta de Better Auth; si no hay, "Hola 👋") + subtítulo "Tu moto, tus rutas y todo al día." — español e inglés vía `packages/i18n`.
- Tarjeta héroe de la moto activa: foto (por ahora placeholder con el ícono de moto sobre fondo degradado suave), nombre, chip de placa y chip **"Al día"** (verde) si SOAT + tecnomecánica vigentes y sin multas vencidas; si hay algo vencido, chip ámbar "Al día" → "Pendiente" o rojo "Vencido".
- Fila de 4 acciones rápidas (botón grande lima el primero): **Rodar** (abre grabación), **Rutas**, **Historial**, **Mantenimiento**. Ícono arriba, etiqueta abajo.
- Sección **"Estado del vehículo"**: filas SOAT / Tecnomecánica / Multas — izquierda ícono + nombre, centro "Vence en 268 días" (o "Sin comparendos"), derecha check circular verde (o chip del estado). Reusa los queries de `papers/` (`useBikeDocuments`, `useBikeFinesSummary`).
- Toda la pantalla hace scroll; sin conexión muestra lo cacheado y los estados de carga con `Skeleton`.

### 2. Vehículo (`bike.tsx` → detalle)

La lista de motos se reemplaza por el **detalle de la moto activa** (con selector si hay varias: chips horarios arriba o un menú). Estructura:

- Encabezado: foto héroe (placeholder), marca en gris, **nombre del modelo** grande, chip de placa + subtítulo "Motocicleta · Negro mate" (color editable en el formulario), chip **"Al día"** a la derecha.
- **Pestañas**: `Resumen` (lima activo), `Documentos`, `Mantenimiento`, `Gastos` — `Segmented` o pestañas tipo chip.
- **Resumen**: sección "Documentos y obligaciones" — filas SOAT (escudo), Tecnomecánica (llave), Multas y comparendos ($ total consultado en el SIMIT + chip "Sin multas"/"N vencidas"), Pico y placa (ciudad + "Puedes salir"/"Hoy no sales" — ver abajo). Cada fila: ícono en tile redondeado, título, subtítulo, derecha el dato grande (días/dinero) y el chip de estado. Tocar una fila abre lo mismo que en Documentos.
- **Documentos**: el panel actual de `papers/` re-estilizado a estas filas + botón Actualizar y el formulario de placa/documento que ya existe.
- **Mantenimiento**: la misma pantalla del punto 4, embebida como pestaña.
- **Gastos**: resumen de gastos de la moto: total del mes y por categoría a partir de los `expense`/`fuel` de las paradas sincronizadas (rides de esta moto); lista mensual simple. Sin datos: estado vacío "Aún no tienes gastos registrados".

**Pico y placa** (nuevo, manual): en el formulario de la moto se agregan **ciudad** (picker: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga, Otras) y **último dígito** de la placa. La regla: día de la semana ↔ dígitos por ciudad (tabla estática para las ciudades listadas, con tests); el estado "Puedes salir"/"Hoy no sales" se calcula con la hora actual (horario 7:00–20:00 entre semana como default, configurable por ciudad en la tabla). Guarda en la moto (columnas nuevas, ver server).

### 3. Mantenimiento

- **Próximos servicios**: tarjetas con ícono (aceite, llave, cadena, llantas), nombre, vencimiento ("En 1,200 km", "En 2 meses") y barra de progreso para el de km (odómetro actual / próximo). Los intervalos vienen de los recordatorios (punto 5) y del último registro.
- **Registro de mantenimiento**: lista de servicios hechos (nombre, fecha · km al hacerlos). El botón **+ (FAB lima)** abre un formulario: tipo de servicio, fecha, km, nota. Cada registro actualiza el "próximo" (último registro + intervalo).
- **Datos**: nuevo módulo server `maintenance` (contratos `packages/contracts/src/modules/maintenance/contract.ts`, migración `0003_maintenance` con tabla `maintenance_records` (id uuid, bike_id, user_id, kind, performed_at timestamptz, odometer_km, note), repo/service/http con los patrones de `docs/effect-services.md`, upsert idempotente con id del cliente, paginación con cursor en el listado). En la app, igual que bikes: sqlite local + sync (como `storage/bikes.ts`).

### 4. Recordatorios (pantalla desde Mantenimiento o Más)

- Filas con interruptor: SOAT (Recordar 30 días antes), Tecnomecánica (30 días), Impuesto vehicular (en la fecha), Cambio de aceite (Cada 3,000 km), Revisión general (Cada 6 meses), Llantas (Cada 10,000 km, apagado), Batería (Cada 12 meses).
- Persistencia local (`settings/preferences.ts`) + notificaciones locales con `expo-notifications` SOLO para SOAT/Tecnomecánica (fecha = vencimiento − 30 días, usando los datos de `papers`); las de km/meses se muestran en Mantenimiento. Si `expo-notifications` no está instalado, deja la persistencia y el TODO de agendar en un issue — no agregues la dependencia en este PR.

### 5. Ajustes (Más)

- Tarjeta de perfil: avatar/ícono, nombre y correo de la sesión; al tocar abre la cuenta (lo que hoy es la pantalla de cuenta con Sync).
- Fila **Vehículos** ("Gestiona tus motos y carros") → lista para cambiar la moto activa.
- **Unidades** (Kilómetros/Millas), **Tema** (Claro/Oscuro/Sistema) y **Grabación** (Mantener pantalla encendida, Autograbar al detectar movimiento — persistir en preferencias; el keep-awake ya existe en `settings/keep-awake-queries.ts`), más lo que ya hay (idioma, sincronización, cerrar sesión).

### 6. Rodadas (detalle de rodada)

- Ya existe resumen con mapa, stats y perfil de altitud. Agrega **Exportar GPX** (el encoder está en `packages/core/src/gpx.ts`; comparte el archivo `.gpx` con `expo-sharing`) junto a **Compartir**. El detalle debe verse como en el diseño: stats en fila (Distancia/Tiempo/Promedio) y tarjeta de altitud.

## Convenciones (no negociables)

- Lee `AGENTS.md` antes de tocar nada y las skills `.agents/skills/` para las vistas (`vercel-composition-patterns`, `vercel-react-native-skills`).
- Strings SIEMPRE en `packages/i18n` (es y en al mismo tiempo). Nada de texto duro en pantallas.
- Los datos de papeles vienen de `papers/queries.ts` — no vuelvas a llamar la API desde las pantallas.
- Tests: unitarios para lógica pura (reglas pico y placa, estado "Al día", próximos servicios). `bun run test` + `typecheck` + `lint` en cada proyecto tocado.
- No toques `apps/server` desde el PR móvil; el módulo `maintenance` del server se hace aparte.
