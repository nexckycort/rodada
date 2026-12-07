# ADR 0001: SQLite local-first para la grabación

Estado: aceptada · Diciembre 2026

## Contexto

La grabación es la pieza crítica: no puede perder datos aunque la app muera, el sistema la cierre (MIUI) o no haya señal. Se generan cientos de puntos por minuto y hay que consultar historial, paradas y fotos sin red. Guardar en JSON o en memoria no aguanta ese flujo ni da consultas.

## Decisión

- Toda la grabación y los datos del usuario viven primero en **SQLite (`expo-sqlite`)** en el celular.
- La tarea de fondo solo **inserta** puntos (`ride_point`) de inmediato; el análisis lo hace `packages/core` aparte.
- Los ids se generan en el cliente (UUID v7). Una tabla `outbox` registra lo pendiente de sincronizar.
- El servidor es respaldo y sincronización, nunca requisito para grabar o ver una rodada.

## Consecuencias

- Una rodada abierta se recupera tras un cierre inesperado.
- La app funciona completa sin cuenta y sin red.
- Hay que mantener migraciones del esquema local además de las del servidor.
- La sincronización debe ser idempotente (upserts por id del cliente) y tolerar reintentos.
