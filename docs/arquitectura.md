# Arquitectura

Resumen de alto nivel. Los detalles de API, servicios de Effect y pruebas del backend viven en [`contracts.md`](contracts.md), [`effect-services.md`](effect-services.md) y [`testing.md`](testing.md). Las decisiones están en [`adr/`](adr/).

## Monorepo

```
apps/mobile          Expo SDK 58, expo-router, zustand, TanStack Query, expo-sqlite,
                     expo-location + expo-task-manager (servicio en primer plano),
                     expo-maps (iOS) y MapLibre (Android). Development build, no Expo Go
apps/server          Bun + Effect v4 (HttpApi, @effect/sql-pg). Módulos http / service / repo
packages/core        TypeScript puro: filtros GPS, auto-pausa, paradas, estadísticas, altitud, gaps, GPX
packages/contracts   HttpApi y schemas compartidos entre server y app (solo depende de effect)
packages/api-client  Cliente tipado del HttpApi + helpers de TanStack Query
packages/i18n        Diccionarios es/en
packages/theme       Paleta clara y oscura
docs/                Producto, investigación, arquitectura, ADRs
```

Herramientas: pnpm 12 (workspace, `minimumReleaseAge`), Bun, oxlint/oxfmt, tsrs para typecheck, mise para versiones, `.githooks` con conventional commits. Inspirado en Flightdeck (contratos compartidos, api-client, servidor modular con pruebas de integración en proceso).

## Componentes

```mermaid
flowchart LR
  subgraph Movil["apps/mobile"]
    GPS["expo-location<br/>tarea de fondo + servicio en primer plano"]
    DB[("SQLite local<br/>ride, ride_point, stop, photo, outbox")]
    CORE["packages/core<br/>análisis puro"]
    UI["Pantallas (expo-router)<br/>zustand + TanStack Query"]
    MAP["Mapa<br/>iOS: expo-maps (Apple)<br/>Android: MapLibre + OpenFreeMap"]
    SYNC["Sincronizador<br/>(outbox)"]
    GEO["Geocodificación inversa<br/>del sistema"]
  end
  subgraph Servidor["apps/server (Bun + Effect)"]
    HTTP["HttpApi<br/>(packages/contracts)"]
    SVC["Servicios"]
    REPO["Repos<br/>@effect/sql-pg"]
    PS["PhotoStore<br/>disco → S3"]
  end
  PG[("PostgreSQL + PostGIS")]
  TILES["tiles.openfreemap.org"]

  GPS --> DB
  DB --> CORE --> UI
  UI --> MAP
  MAP -. Android .-> TILES
  UI --> GEO
  UI --> DB
  DB --> SYNC -->|"packages/api-client"| HTTP --> SVC --> REPO --> PG
  SVC --> PS
```

## Flujo de grabación

```mermaid
sequenceDiagram
  participant T as Tarea de fondo (expo-task-manager)
  participant S as SQLite
  participant C as packages/core
  participant R as Resumen
  participant Y as Sync
  T->>S: INSERT ride_point por cada lote (inmediato, solo inserción)
  Note over T,S: Si la app muere, al reabrir se recupera la rodada abierta
  S->>C: puntos crudos (en vivo y al terminar)
  C->>S: segmentos (movimiento / pausa / gap), paradas, estadísticas
  S->>R: resumen, mapa, paradas editables
  R->>S: ediciones (foto, lugar, gasto, recorte de inicio/fin)
  S->>Y: outbox de cambios
  Y-->>S: marca sincronizado cuando hay red
```

1. `startLocationUpdatesAsync` con `foregroundService` (notificación persistente), precisión alta, cada 1 s y sin filtro de distancia (las muestras estando quieto son las que permiten detectar la auto-pausa).
2. Cada lote se escribe de inmediato en SQLite. Nada vive solo en memoria.
3. `packages/core` analiza los puntos: en vivo para la pantalla Grabar y completo al terminar.
4. El resultado del análisis se guarda; los puntos crudos se conservan para poder recalcular si cambian los algoritmos.
5. La sincronización es independiente de la grabación y nunca la bloquea.

## Modelo de datos

### Local (SQLite)

El esquema vive en `apps/mobile/src/storage/migrations.ts`.

| Tabla            | Contenido                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `rides`          | id (UUID del cliente), estado (`recording` / `finished`), inicio/fin, recorte, nombre, moto, estadísticas y vista previa ya calculadas     |
| `ride_samples`   | Puntos GPS crudos. Solo inserción                                                                                                          |
| `ride_pauses`    | Pausas manuales                                                                                                                            |
| `ride_stops`     | Paradas con lugar, tipo, gasto, nota y gasolina                                                                                            |
| `stop_photos`    | Fotos de las paradas y si ya se subieron                                                                                                   |
| `bikes`          | Motos: placa, año, cilindraje, odómetro, tanque, rendimiento, precio de la gasolina                                                        |
| `garage_entries` | Todo lo demás de la moto, como JSON validado con el contrato `GarageData`: servicios, gasolina, gastos, documentos y planes de recordatorio |
| `deleted_photos` | Fotos borradas que el servidor aún tiene                                                                                                   |
| `app_kv`         | Rodada activa, cursor de sincronización, última copia                                                                                      |

### Servidor (PostgreSQL + PostGIS)

| Tabla                                        | Contenido                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification` | Tablas de **Better Auth** (cuenta, sesiones, credenciales); las crea la migración `0001`                      |
| `bikes`                                      | user_id, datos de la moto                                                                                     |
| `rides`                                      | id del cliente, user_id, estadísticas, `track geometry(LineStringZ, 4326)` simplificado, huecos, `updated_at` |
| `ride_tracks`                                | Traza completa comprimida (para recalcular y exportar GPX)                                                    |
| `ride_stops`                                 | id del cliente, ride_id, `geography(Point)`, tipo, lugar, gasto, datos de tanqueo                             |
| `stop_photos`                                | id del cliente, stop_id, clave en PhotoStore, tamaño, tipo                                                    |
| `garage_entries`                             | id del cliente, moto, tipo y datos de servicios, gasolina, gastos, documentos y planes                        |
| `sync_changes`                               | Orden de los cambios de cada usuario; de ahí sale el cursor de `/api/sync/changes`                            |
| `live_shares`                                 | Enlace en vivo: token del enlace, vencimiento y solo la última posición. Se borra al dejar de compartir       |

Todas las tablas de usuario llevan `user_id` (`text`, referencia a `"user"(id)`) y todas las escrituras son **upsert por id del cliente**.

## Algoritmos (`packages/core`, alto nivel)

Funciones puras, sin dependencias de Expo, probadas con `bun test` sobre trazas reales (urbana con semáforos, montaña, túnel, sin señal).

- **Filtro:** descarta puntos con precisión peor que ~25 m y saltos imposibles (> 200 km/h entre puntos); velocidad suavizada con mediana móvil.
- **Auto-pausa (estilo Strava):** se pausa cuando la velocidad suavizada cae bajo ~3 km/h unos segundos; se reanuda al superar ~6 km/h sostenidos o al alejarse más de ~30 m (histéresis para no parpadear en semáforos). El tiempo pausado no cuenta como "en movimiento".
- **Paradas:** una pausa de **≥ 2 min** dentro de un radio de ~50 m se convierte en parada con centroide, hora y duración. Pausas cortas (semáforos) solo afectan el tiempo en movimiento.
- **Estadísticas:** distancia (haversine sobre puntos filtrados), tiempo total y en movimiento, velocidad promedio en movimiento y total, velocidad máxima sostenida ≥ 3 s (sin picos falsos), nº y duración de paradas. Respetan el recorte de inicio/fin.
- **Altitud:** altitud GPS suavizada (fusión con barómetro: fase posterior); desnivel con histéresis de ~5 m.
- **Gaps:** si entre dos puntos válidos pasan más de ~30 s o hay un salto grande sin puntos, se marca un segmento `gap`: se dibuja punteado y no se usa para velocidad máxima.
- **Gasolina:** litros = km / rendimiento; costo = litros × precio. Los tanqueos registrados recalibran el rendimiento real.
- **Simplificación:** Douglas–Peucker para dibujar y sincronizar; GPX desde la traza completa.

Los umbrales exactos se fijan con pruebas en campo y viven como constantes en `packages/core`.

## Mapas por plataforma

|          | iOS                      | Android                                                               |
| -------- | ------------------------ | --------------------------------------------------------------------- |
| Librería | `expo-maps` (Apple Maps) | `@maplibre/maplibre-react-native` v11                                 |
| Tiles    | Apple, sin API key       | OpenFreeMap `https://tiles.openfreemap.org/styles/liberty`, sin clave |
| Costo    | 0                        | 0                                                                     |

Un componente `RideMap` común oculta la diferencia (recorrido sólido, huecos punteados, marcadores de parada). **No se usa `tile.openstreetmap.org`**: su política de uso no permite apps con mucho tráfico. En Android se puede descargar la zona alrededor de la persona (40 km, zoom 5 a 14, estilos claro y oscuro) con el `OfflineManager` de MapLibre; vive en `apps/mobile/src/offline-maps`. Apple Maps no ofrece descargas a otras apps, así que en iOS no aparece. Ver [ADR 0002](adr/0002-mapas-apple-maps-y-maplibre-openfreemap.md).

## Batería y MIUI

- Servicio en primer plano con notificación persistente (Android lo exige y reduce los cierres).
- Asistente por marca en la bienvenida y en Ajustes: autoarranque, "sin restricciones" de batería, bloquear en recientes; abre la pantalla exacta con `expo-intent-launcher` cuando existe (guía: [dontkillmyapp.com](https://dontkillmyapp.com)).
- **Detección de huecos:** si la grabación se interrumpió, se avisa al usuario y se le lleva al asistente.
- Recuperación: al abrir la app con una rodada `recording`, se reanuda o se cierra con lo guardado.
- Ahorro: menor frecuencia en auto-pausa, sin trabajo pesado en la tarea de fondo (solo insertar), análisis completo al terminar.
- Plan B si no alcanza: módulo nativo Kotlin con `START_STICKY` y `onTaskRemoved`.

## Sincronización offline-first

- El cliente genera los ids (UUID v7). Toda escritura al servidor es un **upsert idempotente**: reintentar o sincronizar dos veces no duplica.
- No hay cola aparte: una fila está pendiente cuando `synced_at` es nulo o anterior a `updated_at`. La grabación nunca espera a la red.
- **Subida:** motos → registros de la moto → rodadas → fotos borradas → fotos nuevas.
- **Bajada:** `GET /api/sync/changes` con cursor. Un celular nuevo empieza sin cursor y recupera todo, trazas y fotos incluidas.
- Conflictos: gana la edición más reciente (`editedAt`). Lo que el celular aún no ha subido nunca se pisa con lo que baja.
- Cambio de cuenta: lo ya sincronizado sale del celular; lo que no se alcanzó a subir se queda.
- Sin cuenta, nada sale del celular. Al crear cuenta, se sube el historial local.
- **Copia sin cuenta:** `src/backup/` escribe todo en un archivo JSONL (una entidad por línea, fotos en base64) y lo restaura sumando, sin borrar nada.
- **GPX de otras apps:** `core/gpx-import` lee trazas con hora; se guardan como rodadas terminadas sin sumar al odómetro, y se omite la que se cruce en el tiempo con otra existente.

## Ubicación en vivo

- Solo durante una rodada, con cuenta y porque la persona lo pide. `src/live` escucha las muestras de la grabación y manda la última cada 15 s; la grabación no espera ni depende de ese envío.
- Se corta al terminar o descartar la rodada, con «Dejar de compartir», al cerrar sesión o a las 12 horas. Si no hay señal al cortar, el corte queda guardado y se reintenta, también si la app se cerró.
- El servidor sirve la página del enlace (`modules/live/page.ts`): MapLibre con OpenFreeMap, sin cuenta ni rastreadores, y consulta la posición cada 10 s.
- La dirección del enlace sale de `BETTER_AUTH_URL`, que debe ser la dirección pública del servidor.

## Recordatorios

- Notificaciones locales (`expo-notifications`), sin servidor. `src/reminders/plan.ts` calcula los avisos y `notifier.ts` los reprograma cada vez que cambian los datos.
- Documentos: 30, 15, 7, 3 y 1 día antes, y el mismo día. Mantenimiento: por km o por fecha, lo que llegue primero; la fecha de los km se estima con lo que la persona rueda.
- **Widget:** `src/widget/content.ts` arma el contenido (moto, kilometraje y `rows.ts`) para las dos plataformas. En Android lo dibuja `react-native-android-widget`, al cambiar los datos y cada seis horas en segundo plano. En iOS, ver [Widget de iPhone y actividad en vivo](#widget-de-iphone-y-actividad-en-vivo).
- **Vigía de grabación:** mientras se graba hay dos avisos programados que se posponen con cada punto. Si el sistema mata la app, nadie los pospone y suena "tu rodada dejó de grabar" a los 10 minutos; si la moto no se mueve, "¿terminaste la rodada?" a los 45.

## Widget de iPhone y actividad en vivo

Usa `expo-widgets` (estable y mantenido por Expo). La interfaz se escribe en TSX con `@expo/ui/swift-ui`; el config plugin genera la extensión, así que no hay Swift propio. Se descartaron `@bacons/apple-targets` y un plugin propio porque obligan a mantener Swift y el puente con la app. La versión queda fija para que haya un solo `@expo/ui` y coincida con la que pide el SDK instalado.

- El widget guarda 30 días de contenido ya calculado, así que las fechas avanzan sin abrir la app.
- La actividad en vivo escucha la grabación, que no la espera. El reloj es el del sistema; se cierra al terminar o descartar y, si la app muere, queda marcada «Sin datos recientes» hasta reabrirla.
- Detalles y guion para probarlo en el simulador: [`widget-ios.md`](widget-ios.md).

### Pendiente después del traslado de la cuenta de Apple

Hasta completar esto, la compilación firmada de iOS (`build-ios` en `mobile-release.yml`) fallará en la firma: falta el perfil de la extensión. Android y el simulador no lo necesitan.

No registres estos identificadores en la cuenta vieja. Un App Group de la cuenta de origen hay que borrarlo allá antes de poder registrarlo en la de destino ([Apple](https://developer.apple.com/help/app-store-connect/transfer-an-app/overview-of-app-transfer)).

En la cuenta de destino, en Certificates, Identifiers & Profiles:

1. **Identifiers → App Groups:** crear `group.cc.evuo.rodada`.
2. **Identifiers → App IDs → `cc.evuo.rodada`:** activar App Groups y elegir ese grupo.
3. **Identifiers → App IDs:** crear `cc.evuo.rodada.widgets` (explícito), activar App Groups y elegir el mismo grupo. Las actividades en vivo sin push no piden otra capacidad.
4. **Profiles:** volver a crear el perfil App Store de `cc.evuo.rodada` (el anterior queda inválido al cambiar sus capacidades) y crear otro App Store para `cc.evuo.rodada.widgets`, ambos con el mismo certificado de distribución.

En el repositorio:

5. Guardar el segundo perfil en base64 como el secreto `IOS_WIDGET_PROVISIONING_PROFILE` y actualizar `IOS_PROVISIONING_PROFILE`, `IOS_DIST_P12` e `IOS_DIST_P12_PASSWORD`. `scripts/release/ios-credentials.ts` hoy solo crea el perfil de la app; hay que añadirle el de la extensión. La API de App Store Connect no asigna el grupo al identificador: los pasos 1 a 3 van a mano antes de correrlo.
6. En «Write the signing credentials» de `mobile-release.yml`, decodificar el segundo perfil en `$RUNNER_TEMP/widgets.mobileprovision` y escribir `credentials.json` [por target](https://docs.expo.dev/app-signing/local-credentials/#multi-target-project):

   ```json
   {
     "ios": {
       "Rodada": {
         "provisioningProfilePath": "…/rodada.mobileprovision",
         "distributionCertificate": { "path": "…/dist.p12", "password": "…" }
       },
       "ExpoWidgetsTarget": {
         "provisioningProfilePath": "…/widgets.mobileprovision",
         "distributionCertificate": { "path": "…/dist.p12", "password": "…" }
       }
     }
   }
   ```

7. Cambiar `ASC_KEY_ID`, `ASC_ISSUER_ID` y el secreto `ASC_API_KEY_P8` si la cuenta nueva usa otra clave.
8. Antes de subir el IPA, comprobar que los dos binarios llevan el grupo: `codesign -d --entitlements - Payload/Rodada.app` y `codesign -d --entitlements - Payload/Rodada.app/PlugIns/ExpoWidgetsTarget.appex`.

## Seguridad

- Auth con **[Better Auth](https://better-auth.com)** montado dentro del servidor Effect en `/api/auth/*` (correo + contraseña, plugins `bearer()` y `expo()`, origen de confianza `rodada://`). Sesiones de 180 días guardadas en PostgreSQL; contraseñas con argon2id (`Bun.password`). La app recibe el token en el header `set-auth-token` y lo manda como `Authorization: Bearer <token>`; en el celular va en almacenamiento seguro. Cerrar sesión (`POST /api/auth/sign-out`) revoca la sesión en el servidor.
- El middleware `Authentication` del API valida cada petición con `auth.api.getSession` y entrega `CurrentUser` a los handlers.
- **Aislamiento por usuario:** cada repo filtra por el `user_id` de la sesión; nunca se confía en un `user_id` enviado por el cliente. Un upsert con un id que pertenece a otro usuario se rechaza.
- Fotos detrás de `PhotoStore`: claves no adivinables, acceso solo vía el servidor (o URLs firmadas cuando se pase a S3); se eliminan metadatos EXIF de ubicación al compartir.
- Validación con Effect Schema en las fronteras (contratos); límites de tamaño en trazas y fotos.
- La ubicación es dato sensible: privado por defecto; al compartir imagen o GPX se quitan 300 m en cada punta (se puede desactivar).

## Pruebas

- `packages/core`: `bun test` con trazas GPX conocidas (distancia ±1 %, paradas correctas, máxima sin picos, gaps).
- `apps/server`: pruebas de integración en proceso contra PostgreSQL real (docker compose): contratos, aislamiento entre usuarios, idempotencia del upsert. Detalle en [`testing.md`](testing.md).
- `apps/mobile`: pruebas de lógica (store, sync) y flujos en emulador con ubicación simulada desde un GPX.
- Campo: Xiaomi/Redmi y Samsung de gama media; 30+ min con pantalla apagada, app quitada de recientes, modo avión; medir batería.
- Calidad: lint, formato y typecheck en githooks y CI.
