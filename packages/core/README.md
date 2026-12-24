# @rodada/core

Algoritmos GPS puros (sin I/O) para grabar y analizar rodadas. Los usan la app (pantalla de grabación y tarea en segundo plano) y el servidor. Todos los umbrales están en `RIDE_TUNING` (`src/tuning.ts`).

```sh
bun run test   # pruebas sobre trazas sintéticas de fixtures/
```

## API

| Módulo           | Funciones                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `geo.ts`         | `haversineM`, `simplify` (Douglas–Peucker en metros)                                                                                                               |
| `live.ts`        | `initialAutoPause`, `stepAutoPause`, `initialLive`, `stepLive`, `liveStats`                                                                                        |
| `analyze.ts`     | `analyzeRide`, `cropSamples`                                                                                                                                       |
| `lean.ts`        | `analyzeLean`, `leanDeg`                                                                                                                                           |
| `stillness.ts`   | `initialStillness`, `stepStillness`, `stillMs`                                                                                                                     |
| `crash.ts`       | `measureImpact`, `judgeCrash`                                                                                                                                      |
| `track-codec.ts` | `encodeSamples`, `decodeSamples`                                                                                                                                   |
| `fuel.ts`        | `estimateFuel`, `toLiters`, `fromLiters`                                                                                                                           |
| `pico-y-placa/`  | `cityDay`, `colombianHolidays`, `PICO_Y_PLACA_RULES` ([docs](../../docs/pico-y-placa.md))                                                                          |
| `gpx.ts`         | `toGpx`                                                                                                                                                            |
| `route/`         | `routesFromGpx`, `routeToGpx`, `shapeRoute`, `shapeFromRide`, `routeLine`, `stepFollow`, `remainingM`, `routeCurves`, `repeatedShare`, `chooseRoute`, `chooseLoop` |

`live.ts` es incremental: cada muestra cuesta O(1) y el estado es un objeto inmutable que se puede guardar. `analyzeRide` usa exactamente la misma máquina de estados sobre todas las muestras guardadas, y además corrige hacia atrás el inicio y el fin de cada pausa, así que el resumen final es un poco más preciso que lo que se ve en vivo.

## Filtro de muestras

Se descarta una muestra si:

- su precisión (`accuracy`) es peor que `maxAccuracyM` (30 m); `null` se acepta;
- su tiempo no es mayor que el de la última aceptada (duplicados o desordenadas);
- implica una velocidad mayor que `maxSpeedMps` (70 m/s ≈ 250 km/h) desde la última aceptada. Si se rechazan `maxConsecutiveRejects` (3) seguidas, se acepta la siguiente y se reinicia el filtro (por si la mala era la anterior), pero ese tramo no suma distancia.

Velocidad de cada muestra: la del dispositivo si existe y está entre 0 y 70 m/s; si no, distancia/tiempo contra la muestra más antigua de los últimos `speedBaselineS` (5 s), que aguanta mejor el ruido que muestra a muestra. La velocidad suavizada es la mediana de las últimas `speedMedianWindow` (5).

## Auto-pausa (estilo Strava)

En movimiento pasa a `autoPaused` si:

- la velocidad suavizada está bajo `stopSpeedKmh` (3 km/h) durante `stopAfterS` (8 s), o
- todas las muestras de los últimos `stillWindowS` (20 s) caen dentro de `stillRadiusM` (25 m). Esto es lo que detiene la grabación cuando el GPS deriva estando quieto y la velocidad calculada sale con ruido.

En pausa, el ancla es el centroide de las muestras de la pausa (la deriva de ±15 m se promedia). Reanuda si:

- se aleja más de `resumeRadiusM` (40 m) del centroide, o
- la velocidad suavizada supera `resumeSpeedKmh` (6 km/h) durante `resumeAfterS` (3 s) estando a más de `resumeMinDistanceM` (30 m) del centroide.

La histéresis (3 km/h para parar, 6 km/h y 30–40 m para arrancar) evita que la deriva reanude la grabación. En `analyzeRide` la pausa empieza en la última muestra rápida antes de quedar quieto y termina en la última muestra lenta antes de arrancar.

En vivo, si la app deja de entregar muestras durante una pausa manual, el primer tramo al reanudar se trata como un hueco (abajo). Lo ideal es seguir pasando muestras con fase `'paused'`.

## Paradas

1. Se unen los intervalos de auto-pausa y las pausas manuales (`options.pauses`).
2. Ubicación: centroide de las muestras del intervalo (si no hay, la última muestra anterior).
3. Se fusionan intervalos consecutivos separados por menos de `stopMergeGapS` (60 s) de movimiento y a menos de `stopMergeDistanceM` (50 m) (mover la moto dentro de la bomba no parte la parada).
4. Se quedan los de al menos `minStopS` (120 s). Los semáforos pausan la grabación pero no son paradas.

## Estadísticas

- `distanceM`: suma de tramos entre muestras aceptadas cuyo punto medio no cae en una pausa. Un tramo con más de `gapS` (30 s) sin muestras (túnel, montaña) cuenta en línea recta si la velocidad implícita es plausible (≥ 3 km/h y ≤ 250 km/h); si es menor, se toma como detenido.
- `movingS`: tiempo de esos mismos tramos. `elapsedS` = última − primera muestra. `stoppedS` = `elapsedS − movingS`.
- `avgMovingKmh` = distancia / tiempo en movimiento. `avgTotalKmh` = distancia / tiempo total.
- `maxKmh`: la mayor velocidad sostenida durante `sustainedSpeedS` (3 s): el máximo del mínimo de cada ventana de 3 s, así un pico aislado no cuenta.
- `stopCount`: número de paradas.

## Altitud

Solo con muestras en movimiento (la deriva vertical estando quieto inflaría el desnivel). Mediana móvil de `altMedianWindow` (5) y luego media móvil de `altMeanWindow` (5). El desnivel suma cambios de al menos `altHysteresisM` (5 m) respecto al último punto de referencia. `minAltM`/`maxAltM` son `null` sin altitud. `elevation` es el perfil (distancia acumulada, altitud) con como mucho `elevationMaxPoints` (300) puntos.

## Segmentos y mapa

`segments` alterna tramos `recorded` (simplificados a `simplifyToleranceM`, 5 m, y sin las muestras de dentro de las pausas para no dibujar la maraña de la deriva) y `gap`: línea recta entre la última muestra antes de un hueco y la primera después, cuando pasan más de `gapS` (30 s) o más de `gapM` (300 m). `bounds` es `null` si no hay muestras.

`crop` descarta las muestras fuera del rango antes de analizar (“la rodada empieza en esta parada”).

## Formato compacto (`track-codec.ts`)

Cadena `r1:` seguida, por muestra, de enteros con zigzag y codificación tipo polyline de Google (5 bits por carácter, aritmética en vez de operaciones de bits para soportar milisegundos epoch): delta de `t` (ms), delta de lat/lon (1e-6°), delta de altitud (0,1 m) y, absolutos, precisión (0,1 m), velocidad (0,01 m/s) y rumbo (0,1°). Los nulos se codifican como 0 y los valores como `zigzag + 1`. Unos 12–15 caracteres por muestra.

## Gasolina

`litros = km / kmPerLiter`; `costo = litros × fuelPricePerLiter` (null si la moto no tiene precio). `estimateFuel` devuelve `null` sin rendimiento. Galón = galón US (3,785411784 L).

## Seguir una ruta (`route/`)

`shapeRoute` prepara los puntos: quita repetidos, simplifica a 4 m, mide distancia y desnivel. Si la mediana entre puntos pasa de 400 m la ruta es `loose` (una lista de lugares, no una vía): se guía hacia ella sin avisos de desvío.

`stepFollow(line, state, sample)` es incremental e inmutable. Los umbrales están en `ROUTE_TUNING`.

- **Avance:** la posición se proyecta solo en una ventana alrededor del último avance conocido (lo que se pudo recorrer desde entonces), y el rumbo desempata. Por eso no salta de tramo donde la ruta se cruza ni cuando vuelve por el mismo camino. Si la moto va 120 m en contra de la ruta, se busca el tramo que sí va en ese sentido (dar la vuelta antes de tiempo); si no existe, `wrongWay`.
- **Desvío:** más de 40 m + la precisión del GPS, durante 4 posiciones, 5 s y 50 m recorridos. Volver pide 3 posiciones a menos de 25 m + precisión y en el sentido de la vía, así que cruzar la ruta no cuenta como volver. Las posiciones con precisión peor que 60 m se ignoran.
- **Fuera de la ruta:** `back` trae el punto más cercano _hacia adelante_, con distancia y rumbo.
- **Llegada:** quedan menos de 40 m de _ruta_, no de línea recta; un circuito no termina al empezar.

## Inclinación estimada

`analyzeLean` calcula `tan θ = v · ω / g`, la inclinación de una moto en equilibrio en una curva a velocidad `v` que gira a `ω`. Sale del GPS, así que da igual cómo vaya montado el celular, y sirve para rodadas viejas porque se calcula al abrir el resumen.

- `ω` sale del rumbo del GPS (diferencia entre la muestra anterior y la siguiente). Si no hay rumbo, o no concuerda con el desplazamiento (más de 45°, por ejemplo cuando Android lo deja en 0), se usa el giro del recorrido en una ventana de ±3 muestras.
- Se descarta lo que va a menos de 20 km/h, los tramos con más de 3 s sin muestras, los giros de más de 60°/s y los ángulos de más de 60°. Cada ángulo es la mediana de tres.
- La máxima es la que se sostuvo dos muestras seguidas, no un pico.
- Umbrales en `LEAN_TUNING`.

Error medido **solo con trazas sintéticas** (ruido σ ≈ 3 m y 1° de rumbo, 200 semillas): de −1° a +2° en curvas de 4 s o más con rumbo, y de −7° a +3° sin él. Con GPS a 1 Hz una curva de 2 s queda unos 14° corta. En recta el ruido da hasta 7°. No está comparado contra un sensor en una moto real. Además la fórmula supone llanta delgada y piloto alineado con la moto: con llanta ancha la moto se inclina algunos grados más que lo estimado, y colgarse cambia el ángulo de la moto, no el resultado.

## Detección de caídas (beta)

`measureImpact` resume una ventana del acelerómetro (pico en g, cuánto giró el celular, caída libre) y `judgeCrash` la cruza con el GPS. Es una caída solo si pasan las cuatro cosas:

1. Venía a 25 km/h o más en los 8 s anteriores.
2. Golpe de 3,8 g con el celular girado 40° o más, o de 7 g sin importar el giro.
3. Se detuvo de golpe: 3 m/s² o más, con 3 s de margen por el retraso del GPS.
4. Sigue quieta 20 s, sin alejarse 20 m.

Todos los umbrales viven en `CRASH_TUNING` (`tuning.ts`). **Están puestos con trazas sintéticas (`fixtures/crashes.ts`), no con caídas reales**: no hay una tasa de aciertos medida. Descarta huecos, frenadas, topes, el celular en el bolsillo y el celular que se cae con la moto parada.

Límites conocidos, con prueba: el celular que se suelta en marcha y queda tirado en la vía se ve igual que una caída; sin GPS no decide; una caída a menos de 25 km/h no cuenta. En celulares cuyo sensor llega a ±4 g por eje el pico se recorta y casi todo depende del giro.

## Pruebas

`fixtures/synth.ts` genera trazas deterministas: tramos con aceleración y frenado, ruido GPS correlacionado (AR(1), σ ≈ 3 m), deriva lenta de hasta ±N m en las paradas, velocidad del dispositivo opcional y tramos sin señal. `fixtures/scenarios.ts` tiene los escenarios: ruta urbana con 5 semáforos de 40 s, casa → OXXO (15 min) → desayuno (40 min) → regreso, túnel de 3 min y una rodada larga para medir rendimiento (4 h a 1 Hz en ~15 ms).

## Indicaciones giro a giro (`route/`)

`navigationOf(route, progress)` es el estado de navegación: fase, próxima maniobra con su distancia, la que viene pegada (a menos de 150 m), cuánto falta y, fuera de la ruta, hacia dónde queda el punto más cercano hacia adelante (`back.turn` es el giro respecto al rumbo). Es puro y no sabe de pantallas: sirve igual para la vista de grabar, la voz o Android Auto.

- **Voz:** `stepGuide` decide qué decir y cuándo. Avisa lejos, cerca y ya, según la velocidad (35, 11 y 3,5 s antes, con mínimos y máximos), nunca repite una maniobra aunque el GPS salte y une dos giros seguidos en una frase.
- **Recálculo:** `rejoinPoint` elige a qué punto de la ruta volver, adelante y sin saltarse las paradas elegidas. `spliceRoute` pega el desvío con el resto de la ruta: si el desvío la alcanza más adelante y se devolvería por ella, corta ahí. `resumeOn` ubica a la persona sobre la ruta nueva o la rechaza si ya no va por ahí.
- **Puntos y maniobras:** `thinBetween` simplifica la línea sin perder los puntos donde hay maniobra.

## Curvas de una ruta (`route/`)

`routeCurves(points, junctionsM)` da un puntaje de 0 (recta) a 100 y el número de curvas. Recorre la línea cada 15 m y pesa cada paso según el radio: cuentan las curvas de menos de unos 200 m, y más las de menos de 100 y 50 m. No cuentan las esquinas donde se cambia de vía (`junctionsM`) ni las vueltas en U. De referencia, con OpenStreetMap: Manizales – Honda da 61 y Cali – Buga 4.

`chooseRoute` cambia minutos por curvas: con «curvas» acepta hasta 1,8 veces el tiempo de la vía más rápida y con «muchas curvas» hasta 2,6. Si la directa ya tiene las mismas curvas, gana la directa. `chooseLoop` busca la distancia pedida sin repetir vía.
