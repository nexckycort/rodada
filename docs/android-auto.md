# Android Auto

En la pantalla Android Auto de la moto se ve el mapa con la ruta, la próxima maniobra, la siguiente, lo que falta y la hora de llegada. Desde ahí se inicia, pausa y termina la grabación, y se elige una ruta guardada. **Está apagado por defecto**: ver [Qué falta para Play](#qué-falta-para-play).

## Encenderlo

`RODADA_ANDROID_AUTO=1` al hacer el prebuild o el build. El plugin `apps/mobile/plugins/android-auto.js` lee ese valor en `app.config.ts`:

- **Apagado:** saca `car-screen` del autolinking. No se compila ni entra al manifiesto nada de Android Auto, y Play no pide revisión para carros. En JS `carNative` es `null` y no se registra nada.
- **Encendido:** compila `apps/mobile/modules/car-screen` y agrega a la actividad principal el filtro `geo` de navegación.

El valor cambia la huella de la app. Para publicarlo hay que ponerlo en el perfil de `eas.json` y también en los pasos de `mobile-release.yml` que calculan la huella y publican el OTA; si no coinciden, el OTA no llega a esos builds.

## Decisiones

- **Módulo propio en Kotlin con la Car App Library 1.8.0.** Miramos `@iternio/react-native-auto-play` 0.14.5 (diciembre de 2026): está mantenida y pide RN 0.88 o más. No la usamos porque suma Nitro Modules, declara permisos de micrófono, combustible, velocidad y kilometraje, trae el inicio de sesión de Google, cambia el arranque de iOS y dibuja el mapa con vistas de React. `react-native-carplay` no publica desde 2024 y pide RN 0.60. Aquí bastan tres pantallas. Si algún día hacemos CarPlay, vale la pena volver a mirarla.
- **Categoría `NAVIGATION`.** POI es para buscar lugares e IOT para controlar aparatos; ninguna permite indicaciones giro a giro ni `NavigationTemplate`.
- **`minCarApiLevel` 2:** lo pide el botón de mover el mapa. La lista de rutas y la confirmación usan `ListTemplate` y `MessageTemplate`, sin plantillas de mapa obsoletas.
- **Mapa:** MapLibre nativo, la misma versión que ya trae la app, dentro de una `Presentation` sobre la `Surface` que entrega Android Auto. Usa los mismos estilos y las zonas descargadas. Sobre el mapa solo van velocidad, tiempo, distancia y el crédito; las maniobras van en la plantilla.

## Cómo funciona

```
useRecorder / useGuidance / useFollow ─► src/car/snapshot.ts ─► módulo ─► CarBridge ─► pantallas y mapa
botones ─► CarBridge.act ─► onAction ─► src/car/drive.ts ─► recorder / follow-store
```

- **JS decide, Kotlin dibuja.** `snapshot.ts` es puro y tiene pruebas. Kotlin solo renueva la plantilla cuando cambia algo que muestra.
- **App cerrada:** al abrir Rodada en el carro, `JsRuntime` arranca React sin actividad y corre la tarea `RodadaCar`, que recupera la rodada abierta y vive hasta que se desconecta. La tarea también mantiene andando los temporizadores con la pantalla del celular apagada. Mientras JS arranca se ve «cargando» y los botones aún no aparecen. Lo que llegue antes, como un destino, espera en `CarBridge`. Si React se reinicia, la tarea vuelve a empezar.
- **Iniciar la grabación:** con Rodada abierta en el celular se inicia como siempre. Con la app en segundo plano la sostiene `CarRideService`, un servicio de ubicación propio que usa el mismo relevo que el [inicio automático](inicio-automatico.md) y necesita la ubicación «todo el tiempo». Sin ese permiso, la pantalla pide abrir el celular.
- **La rodada no depende del carro.** Desconectar no pausa, no termina ni deja la ruta. Los errores de las pantallas, del mapa y de los mensajes se registran y no salen de ahí. Un fallo dentro del código nativo de MapLibre sí puede cerrar la app, igual que en el celular; lo grabado ya está en SQLite.
- **Seguir una ruta** desde el carro también inicia la grabación, porque el avance se calcula con sus muestras.
- **Otra app de navegación:** `NavigationManager` avisa cuando empieza y termina la navegación. Si el sistema pide parar, dejamos la ruta, la voz y la notificación; la grabación sigue.
- **Voz:** con el carro conectado sale por el canal de navegación y baja la música. Si la voz nativa no está lista, habla `expo-speech`.
- **Posición sin grabar:** `OwnPosition` usa el GPS solo con la pantalla visible y sin rodada en curso.
- **Destino desde el Asistente u otra app** (`geo:`): se busca el lugar, se planea la ruta con el servidor, se guarda y se sigue. Necesita cuenta e internet.

## Qué falta para Play

Requisitos de [calidad para carros](https://developer.android.com/docs/quality-guidelines/car-app-quality), categoría de navegación:

| Requisito                                     | Estado                                                                                       |
| --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| NF-1 indicaciones giro a giro                 | Hecho en rutas planeadas. Las importadas y las sacadas de una rodada solo muestran la línea |
| NF-2 solo mapa en la superficie               | Hecho                                                                                        |
| NF-3 notificación de navegación               | Hecho. Necesita el permiso de notificaciones                                                 |
| NF-4 próxima maniobra en el tablero           | Hecho con `updateTrip`                                                                       |
| NF-5 callar si navega otra app                | Hecho                                                                                        |
| NF-6 recibir destinos de otras apps           | Programado. **No cumple** sin el servidor y el motor de rutas en producción, ni sin cuenta   |
| NF-7 recorrido de prueba                      | Hecho: recorre la ruta elegida sin grabar                                                    |
| NF-9 mapa en el tablero                       | No lo ofrecemos. Es opcional                                                                 |
| Abre en menos de 10 s, contraste, modo oscuro | Programado, **sin medir ni ver en una pantalla real**                                        |

Antes de encenderlo en producción:

1. Probarlo con el Desktop Head Unit y en una moto real, con el celular bloqueado.
2. Tener el [motor de rutas](adr/0005-motor-de-rutas-graphhopper.md) en producción.
3. Dar a quien revisa en Play una cuenta de prueba con una ruta planeada guardada.
4. Decidir qué pasa con un destino cuando no hay cuenta: hoy solo se avisa.

Play no pide inscribirse para Android Auto: al subir un build que lo declara, la app [entra sola](https://developer.android.com/training/cars/distribute) a ese formato. Por eso no conviene subir uno encendido, ni a una pista de pruebas, antes de cumplir la lista.

## Probarlo con el Desktop Head Unit

1. En Android Studio, SDK Manager → SDK Tools, instala **Android Auto Desktop Head Unit Emulator**. Queda en `$ANDROID_HOME/extras/google/auto/`. En Linux necesita `libc++` y `libc++abi`, y permiso de ejecución: `chmod +x desktop-head-unit`.
2. Instala un build de release, para poder probar con la app cerrada sin Metro:

   ```sh
   cd apps/mobile
   RODADA_ANDROID_AUTO=1 npx expo prebuild --platform android
   cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
   adb install -r app/build/outputs/apk/release/app-release.apk
   ```

3. En el celular, con Android 9 o más, abre los ajustes de Android Auto y toca varias veces la versión para activar el modo desarrollador. En ese menú activa **Fuentes desconocidas** y toca **Iniciar servidor de la unidad principal**.
4. Conecta los dos:

   ```sh
   adb forward tcp:5277 tcp:5277
   cd $ANDROID_HOME/extras/google/auto && ./desktop-head-unit
   ```

5. Para el recorrido de prueba, abre Rodada en el DHU, ejecuta esto y elige una ruta planeada:

   ```sh
   adb shell dumpsys activity service cc.evuo.rodada/cc.evuo.rodada.car.RodadaCarService AUTO_DRIVE
   ```

   Termina al desconectar.

Qué revisar:

- Rodada cerrada y celular bloqueado: abre, muestra el mapa y deja iniciar. Sin la ubicación «todo el tiempo», pide abrir el celular.
- Pausar, reanudar y terminar cambian también en el celular, y la rodada queda en el historial.
- Cerrar el DHU a mitad de la rodada: sigue grabando y sigue la ruta. Al volver a abrir, aparece donde iba.
- Iniciar Google Maps durante la navegación: Rodada deja la ruta y se calla, pero sigue grabando.
- Desviarse con y sin internet, y cambiar entre día y noche.

## CarPlay

Queda fuera. Apple tiene que autorizar la app con el permiso `com.apple.developer.carplay-maps` antes de poder probarla en un carro. `snapshot.ts` y las acciones servirían igual.

## Fuentes

[Navegación](https://developer.android.com/training/cars/apps/navigation) · [Mapas](https://developer.android.com/training/cars/apps/library/draw-maps) · [Manifiesto](https://developer.android.com/training/cars/apps/library/configure-manifest) · [Destinos](https://developer.android.com/develop/devices/assistant/intents-assistant-nav-app) · [DHU](https://developer.android.com/training/cars/testing/dhu) · [Versiones](https://developer.android.com/jetpack/androidx/releases/car-app). Consultadas en diciembre de 2026.
