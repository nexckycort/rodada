# ADR 0002: Apple Maps en iOS y MapLibre + OpenFreeMap en Android

Estado: aceptada · Diciembre 2026

## Contexto

Necesitamos dibujar recorridos y paradas sin pagar por mapas ni depender de API keys. Google Maps cobra por uso. Los tiles de `tile.openstreetmap.org` no se permiten para apps con mucho tráfico según su política de uso.

## Decisión

- **iOS:** `expo-maps` con Apple Maps (sin API key, sin costo).
- **Android:** `@maplibre/maplibre-react-native` v11 con tiles vectoriales gratis de **OpenFreeMap** (`https://tiles.openfreemap.org/styles/liberty`).
- Un componente común `RideMap` oculta la diferencia: recorrido sólido, huecos de GPS punteados, marcadores de parada.
- No se usa `tile.openstreetmap.org`.

## Consecuencias

- Costo de mapas 0 en ambas plataformas.
- Dos implementaciones de mapa a mantener y probar; el estilo visual no será idéntico entre plataformas.
- Dependemos de la disponibilidad de OpenFreeMap; si falla o se necesita offline (fase 4), se puede autohospedar con PMTiles sin cambiar la librería.
