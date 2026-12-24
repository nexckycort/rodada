# Recorrido animado y video

- **Guion** (`packages/core/src/replay`): `buildReplay` convierte la rodada en cuadros ya calculados a 30 fps, con un máximo de 1200 puntos y 60 s dure lo que dure la rodada. Fija cámara, tiempos, pausas en las paradas y huecos de señal. El reproductor y el video leen el mismo guion.
- **Reproductor** (`apps/mobile/src/replay`): MapLibre con la cámara inclinada 52°. En iOS también, porque `expo-maps` no deja fijar la inclinación ni el rumbo de Apple Maps; MapLibre ya venía en el binario. En iPhone esta pantalla pide el mapa a OpenFreeMap y la política de privacidad debe decirlo.
- **Sin relieve:** la librería de MapLibre para React Native no ofrece terreno 3D. Las elevaciones gratuitas de AWS Terrain Tiles exigen citar a muchos proveedores y sumarían otro servicio que sabría la zona de la rodada.
- **Video** (`apps/mobile/src/replay/video`): antes de dibujar se descargan imágenes planas del mapa sin nombres (una general y hasta 40 de detalle). Cada cuadro se dibuja con Skia en 720 × 1280, inclinando esas imágenes con una matriz de perspectiva; no se graba la pantalla. Solo hay unas pocas imágenes en memoria. Sin mapa, el video sale igual sobre un fondo liso.
- **Codificador** (`apps/mobile/modules/video-encoder`): módulo local de Expo que recibe los cuadros. MediaCodec y MediaMuxer en Android, AVAssetWriter en iOS. Trabaja en su propio hilo.
- **La grabación manda:** no se puede crear un video mientras se graba una rodada, y si empieza una, el video se detiene.
- **Privacidad:** por defecto oculta 300 m en cada punta, con la misma lógica que la imagen y el GPX. Nada se sube.
