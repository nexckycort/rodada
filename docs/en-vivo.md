# En vivo y en grupo

Lo que viaja por el servidor mientras se graba. El resto: [arquitectura](arquitectura.md).

## Ubicación en vivo

- Solo durante una rodada, con cuenta y porque la persona lo pide. `src/live` escucha las muestras de la grabación y manda la última cada 15 s; la grabación no espera ni depende de ese envío.
- Se corta al terminar o descartar la rodada, con «Dejar de compartir», al cerrar sesión o a las 12 horas. Si no hay señal al cortar, el corte queda guardado y se reintenta, también si la app se cerró.
- El servidor sirve la página del enlace (`modules/live/page.ts`): MapLibre con OpenFreeMap, sin cuenta ni rastreadores, y consulta la posición cada 10 s.
- La dirección del enlace sale de `BETTER_AUTH_URL`, que debe ser la dirección pública del servidor.

## Rodadas en grupo

- `src/groups/group-store.ts` escucha las muestras de la grabación, como la ubicación en vivo. Cada 15 s hace una sola petición: manda mi posición y recibe la del grupo. La grabación no espera ni depende de ella, y al ir por las muestras también funciona con la pantalla apagada. Sin grabar, solo consulta mientras el mapa o el grupo están a la vista, y no manda nada.
- Mi posición viaja solo si grabo, estoy en el grupo y no la he parado. Al terminar la rodada o tocar «Parar» se manda un borrado; salir y terminar el grupo funcionan igual. Lo que no llegó queda guardado en `app_kv` y se reintenta cada 30 s, al volver a la app y al abrirla de nuevo. Una petición colgada se abandona a los 20 s.
- `core/group.ts` decide los avisos con las posiciones: «se detuvo» desde 3 min quieto y a más de 300 m de mí; «va atrás» desde 2 km, si está más cerca de donde yo venía que de donde estoy. Cada aviso suena una vez y se rearma cuando la persona vuelve a rodar o baja de 1,5 km. Quien no tiene señal no dispara avisos.
- El enlace y el QR abren `/g/:code` en el servidor, una página que no dice si el código existe y lleva a `rodada://group/<código>`: WhatsApp y muchas cámaras no abren enlaces `rodada://` directos. El QR se calcula con `toqr` y se dibuja con Skia; se escanea con la cámara del sistema, así que la app no pide ese permiso para esto.
