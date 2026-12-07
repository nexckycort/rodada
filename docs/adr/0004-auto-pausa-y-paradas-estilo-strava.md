# ADR 0004: Auto-pausa y paradas automáticas estilo Strava

Estado: aceptada · Diciembre 2026

## Contexto

En una rodada real hay semáforos, esperas en la bomba o el OXXO y desayunos. Si el rider tiene que pausar a mano, se le olvida y las estadísticas quedan mal. Ninguna app de motos convierte las paradas en algo útil (foto, lugar, gasto, tanqueo).

## Decisión

- **Auto-pausa:** la grabación se pausa sola al detenerse (velocidad suavizada bajo ~3 km/h unos segundos) y se reanuda al arrancar (> ~6 km/h sostenidos o > ~30 m del punto donde se detuvo), con histéresis. Los umbrales viven en `RIDE_TUNING` de `packages/core`.
- **Parada:** una pausa de **≥ 2 min** dentro de ~50 m. Pausas cortas solo restan del tiempo en movimiento.
- Cada parada es editable: tipo, lugar sugerido con geocodificación inversa del sistema, foto(s) opcionales, precio/gasto, nota; si es gasolina, litros o galones y total.
- "La rodada empieza/termina aquí": recorta el inicio o el fin sin borrar los puntos.
- **Huecos de GPS** (sin puntos por más de ~30 s) se marcan como segmento `gap` y se dibujan punteados.
- La lógica vive en `packages/core` como funciones puras.

## Consecuencias

- Estadísticas correctas sin interacción mientras se maneja.
- Los umbrales necesitan calibración en campo y pruebas con trazas reales.
- La pausa nunca detiene el GPS (solo puede bajar su frecuencia), para no perder el arranque.
- El recorte no destructivo permite rehacer las estadísticas si el usuario cambia de opinión.
