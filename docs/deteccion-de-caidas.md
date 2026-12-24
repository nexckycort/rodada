# Detección de caídas (beta)

Opcional y apagada al instalar (`src/crash/`, `modules/crash-alarm`, `packages/core/src/crash.ts`). Nunca promete detectar una caída ni que llegue ayuda.

- **Sensor:** acelerómetro a 100 Hz mientras se graba. `expo-sensors` deja de leer en Android cuando la app pasa atrás, por eso hay un módulo propio que vive dentro del servicio de grabación con un wake lock. En iOS CoreMotion sigue leyendo mientras la ubicación mantiene viva la app. El módulo solo manda a JS la ventana de 10 s alrededor de un golpe.
- **Decisión:** `src/crash/tracker.ts` cruza la ventana con los puntos ya guardados y corrige el desfase entre el reloj del celular y el del GPS. Umbrales en `CRASH_TUNING`; reglas y límites en [`packages/core/README.md`](../packages/core/README.md#detección-de-caídas-beta).
- **Alarma:** la cuenta de 60 s es nativa, porque los temporizadores de JS se congelan con la app atrás. Android suena por el canal de alarma, enciende la pantalla y deja "Estoy bien" en la pantalla bloqueada. No pedimos `USE_FULL_SCREEN_INTENT`: Google Play lo reserva para llamadas y despertadores. iOS suena con la app abierta; atrás solo puede mandar notificaciones, y el modo silencio las calla.
- **Aviso:** nunca SMS automáticos (`SEND_SMS` está restringido en Google Play). Con servidor, cuenta y contactos con correo, `PUT /api/emergency/:id`; `src/crash/outbox.ts` lo guarda y reintenta hasta 6 horas. Si después toca "Estoy bien", avisa a los mismos contactos. Sin eso, la alarma sigue 15 minutos y deja listo el SMS del SOS.
- **Golpes guardados:** solo si la persona acepta, en `crash-events/`, sin coordenadas (velocidad y metros entre puntos). Sirven para calibrar; se comparten a mano.
