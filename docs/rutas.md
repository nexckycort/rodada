# Rutas

## Seguir una ruta

- La lógica es pura y vive en `packages/core/src/route` (proyección, avance, desvío, llegada). El detalle de los umbrales está en el [README de core](../packages/core/README.md#seguir-una-ruta-route).
- `src/routes/follow-store.ts` se registra en `index.ts` y escucha las muestras que la grabación **ya guardó** (`onSamples`). Corre en una cola aparte y se traga sus errores: la grabación no la espera ni se entera si falla. Como las muestras llegan por la tarea de ubicación, funciona con la pantalla apagada y sin red.
- La ruta elegida queda en `app_kv` (`follow.route`). Si el sistema mata la app, al volver se repiten las muestras de la rodada y el avance queda donde iba, sin repetir avisos viejos. Se olvida al terminar la rodada, o a las 12 horas si nunca se empezó.
- Avisos: notificación en un canal propio con sonido, más vibración directa (en Android, aunque la persona haya negado las notificaciones). En pausa manual no avisa.
- Las rutas van en la copia de seguridad en archivo. No se sincronizan con el servidor.

Desde una ruta guardada también se puede ir con otra app sin detener la grabación (`src/routes/other-apps.ts`). A Google Maps le pasamos hasta 9 puntos repartidos por la ruta, así que entre ellos puede tomar otra vía. Waze no acepta puntos intermedios: solo lleva al final.

## Planear una ruta

- La pantalla `plan` (`apps/mobile/src/plan`) arma el pedido: destino y puntos en el mapa o por nombre, ida, ida y vuelta o circuito, nivel de curvas y qué evitar. Necesita servidor (`hasBackend`), cuenta e internet; el resultado se guarda como ruta local (`source: 'plan'`) y desde ahí se sigue sin señal.
- `POST /api/routes/plan` → `modules/routing`: `service.ts` cuenta el uso, `planner.ts` pide candidatas al motor y elige con el puntaje de curvas de core, `graphhopper.ts` es la única pieza que conoce el motor. La búsqueda de lugares (`photon.ts`) va igual. El motor se despliega aparte: [ADR 0005](adr/0005-motor-de-rutas-graphhopper.md).
- Un circuito se pide en tres direcciones; con el largo de cada uno se corrige la distancia y se pide otra vez. Volver de una ida y vuelta por otra vía es una preferencia, no una garantía.
- Límite por persona y por hora en `routing_usage` (60 rutas, 300 búsquedas). El motor tiene 12 s para responder y la búsqueda 6 s.
- El servidor no guarda los puntos ni las rutas pedidas.
