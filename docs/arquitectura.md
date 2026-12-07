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

| Tabla          | Contenido                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ride`         | id (UUID del cliente), estado (`recording` / `finished`), inicio/fin, recorte de inicio/fin, nombre, bike_id, estadísticas calculadas, `sync_state`, `updated_at` |
| `ride_point`   | ride_id, seq, t, lat, lon, alt, precisión, velocidad, rumbo. Solo inserción                                                                                       |
| `ride_segment` | ride_id, tipo (`moving` / `paused` / `gap`), seq inicial y final                                                                                                  |
| `stop`         | id (UUID), ride_id, inicio, fin, lat/lon, lugar, tipo, gasto, moneda, nota; si es gasolina: cantidad, unidad (L/gal), total                                       |
| `stop_photo`   | id (UUID), stop_id, ruta local, estado de subida                                                                                                                  |
| `bike`         | id (UUID), marca, modelo, cc, odómetro, rendimiento, precio de gasolina                                                                                           |
| `outbox`       | entidad, id, operación, intentos, último error                                                                                                                    |

### Servidor (PostgreSQL + PostGIS)

| Tabla                                        | Contenido                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification` | Tablas de **Better Auth** (cuenta, sesiones, credenciales); las crea la migración `0001`                      |
| `bikes`                                      | user_id, datos de la moto                                                                                     |
| `rides`                                      | id del cliente, user_id, estadísticas, `track geometry(LineStringZ, 4326)` simplificado, huecos, `updated_at` |
| `ride_tracks`                                | Traza completa comprimida (para recalcular y exportar GPX)                                                    |
| `ride_stops`                                 | id del cliente, ride_id, `geography(Point)`, tipo, lugar, gasto, datos de tanqueo                             |
| `stop_photos`                                | id del cliente, stop_id, clave en PhotoStore, tamaño, tipo                                                    |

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

Un componente `RideMap` común oculta la diferencia (recorrido sólido, huecos punteados, marcadores de parada). **No se usa `tile.openstreetmap.org`**: su política de uso no permite apps con mucho tráfico. Mapas offline por región (p. ej. PMTiles) quedan para la fase 4. Ver [ADR 0002](adr/0002-mapas-apple-maps-y-maplibre-openfreemap.md).

## Batería y MIUI

- Servicio en primer plano con notificación persistente (Android lo exige y reduce los cierres).
- Asistente por marca en la bienvenida y en Ajustes: autoarranque, "sin restricciones" de batería, bloquear en recientes; abre la pantalla exacta con `expo-intent-launcher` cuando existe (guía: [dontkillmyapp.com](https://dontkillmyapp.com)).
- **Detección de huecos:** si la grabación se interrumpió, se avisa al usuario y se le lleva al asistente.
- Recuperación: al abrir la app con una rodada `recording`, se reanuda o se cierra con lo guardado.
- Ahorro: menor frecuencia en auto-pausa, sin trabajo pesado en la tarea de fondo (solo insertar), análisis completo al terminar.
- Plan B si no alcanza: módulo nativo Kotlin con `START_STICKY` y `onTaskRemoved`.

## Sincronización offline-first

- El cliente genera los ids (UUID v7). Toda escritura al servidor es un **upsert idempotente**: reintentar o sincronizar dos veces no duplica.
- Cola `outbox` en SQLite; se vacía cuando hay red, con reintentos y backoff. La grabación nunca espera a la red.
- Orden: moto → rodada (resumen + traza) → paradas → fotos. Las fotos se suben al final por ser lo más pesado (solo con Wi-Fi opcional).
- Conflictos: último `updated_at` gana por entidad (una rodada la edita casi siempre un solo dispositivo).
- Sin cuenta, nada sale del celular. Al crear cuenta, se sube el historial local.

## Seguridad

- Auth con **[Better Auth](https://better-auth.com)** montado dentro del servidor Effect en `/api/auth/*` (correo + contraseña, plugins `bearer()` y `expo()`, origen de confianza `rodada://`). Sesiones de 180 días guardadas en PostgreSQL; contraseñas con argon2id (`Bun.password`). La app recibe el token en el header `set-auth-token` y lo manda como `Authorization: Bearer <token>`; en el celular va en almacenamiento seguro. Cerrar sesión (`POST /api/auth/sign-out`) revoca la sesión en el servidor.
- El middleware `Authentication` del API valida cada petición con `auth.api.getSession` y entrega `CurrentUser` a los handlers.
- **Aislamiento por usuario:** cada repo filtra por el `user_id` de la sesión; nunca se confía en un `user_id` enviado por el cliente. Un upsert con un id que pertenece a otro usuario se rechaza.
- Fotos detrás de `PhotoStore`: claves no adivinables, acceso solo vía el servidor (o URLs firmadas cuando se pase a S3); se eliminan metadatos EXIF de ubicación al compartir.
- Validación con Effect Schema en las fronteras (contratos); límites de tamaño en trazas y fotos.
- La ubicación es dato sensible: privado por defecto; zonas de privacidad (ocultar inicio/fin cerca de casa) planeadas para cuando exista la parte social.

## Pruebas

- `packages/core`: `bun test` con trazas GPX conocidas (distancia ±1 %, paradas correctas, máxima sin picos, gaps).
- `apps/server`: pruebas de integración en proceso contra PostgreSQL real (docker compose): contratos, aislamiento entre usuarios, idempotencia del upsert. Detalle en [`testing.md`](testing.md).
- `apps/mobile`: pruebas de lógica (store, sync) y flujos en emulador con ubicación simulada desde un GPX.
- Campo: Xiaomi/Redmi y Samsung de gama media; 30+ min con pantalla apagada, app quitada de recientes, modo avión; medir batería.
- Calidad: lint, formato y typecheck en githooks y CI.
