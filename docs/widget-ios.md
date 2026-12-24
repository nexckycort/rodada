# Widget de iPhone y actividad en vivo

Usa `expo-widgets` (estable y mantenido por Expo). La interfaz se escribe en TSX con `@expo/ui/swift-ui`; el config plugin genera la extensión, así que no hay Swift propio. Se descartaron `@bacons/apple-targets` y un plugin propio porque obligan a mantener Swift y el puente con la app. La versión queda fija para que haya un solo `@expo/ui` y coincida con la que pide el SDK instalado.

- El widget guarda 30 días de contenido ya calculado, así que las fechas avanzan sin abrir la app.
- La actividad en vivo escucha la grabación, que no la espera. El reloj es el del sistema; se cierra al terminar o descartar y, si la app muere, queda marcada «Sin datos recientes» hasta reabrirla.

## Cómo funciona

- **Aislamiento:** las funciones con la directiva `'widget'` (`src/widget/bike-tile.tsx`, `src/ride-activity/ride-card.tsx`) corren en otro proceso. No pueden usar nada declarado fuera de ellas: textos, colores y números llegan en las props. Las props del widget no pueden llevar `null`, porque se guardan en `UserDefaults`.
- **Fechas al día:** cada actualización guarda 30 entradas, la de hoy y una por cada medianoche, con las filas ya calculadas para ese día. El widget pasa de 3 a 2 días sin abrir la app. Después de 30 días sin abrirla se queda en la última. El kilometraje solo cambia al usar la app.
- **Tema:** con claro u oscuro elegido en la app se mandan los mismos colores para ambos modos; con «sistema», los dos juegos. En pantalla de bloqueo e íconos teñidos manda el sistema.
- **Actividad en vivo:** escucha la grabación desde `src/ride-activity`; la grabación no la espera ni se entera si falla. El reloj es el temporizador del sistema, igual al de la pantalla Grabar (tiempo total). Solo se actualiza al cambiar el estado, cada 30 s si cambió la distancia, o cada 2 min como señal de vida.
- **Cierre:** al terminar o descartar se quita de inmediato. Si la app muere, iOS no deja que nadie la cierre desde afuera: a los 10 min sin ubicación el sistema la marca vencida, el reloj se congela en el último dato y dice «Sin datos recientes». Al reabrir la app, la rodada recuperada la retoma y, si no hay rodada, se borra. iOS la termina a las 8 h; vuelve al abrir la app. Si la persona la desliza, no insiste.
- **Android:** `package.json` excluye `expo-widgets` y `@expo/ui` del autolinking de Android, y el código solo se importa desde archivos `.ios.ts`.

## Probarlo en el simulador

Este guion aún no se ha ejecutado en un Mac.

Con `CODE_SIGNING_ALLOWED=NO` se espera que compile, pero sin firma no hay App Group y el widget sale vacío. Para probarlo hay que firmar en modo local, que no pide cuenta ni perfiles:

```sh
cd apps/mobile
CI=1 bun x expo prebuild -p ios --no-install && (cd ios && pod install)
xcodebuild -workspace ios/Rodada.xcworkspace -scheme Rodada -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' ARCHS=arm64 \
  CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO CODE_SIGNING_ALLOWED=YES \
  -derivedDataPath /tmp/rodada-dd -quiet

APP=cc.evuo.rodada
U=<udid de un iPhone con isla dinámica>
xcrun simctl boot $U; xcrun simctl bootstatus $U
xcrun simctl install $U /tmp/rodada-dd/Build/Products/Release-iphonesimulator/Rodada.app
xcrun simctl privacy $U grant location-always $APP
xcrun simctl launch $U $APP

# El grupo existe y guarda 30 entradas
G=$(xcrun simctl get_app_container $U $APP group.cc.evuo.rodada)
plutil -p "$G/Library/Preferences/group.cc.evuo.rodada.plist" | grep -c timestamp

# Mensajes del sistema sobre la extensión
xcrun simctl spawn $U log stream --predicate 'process == "ExpoWidgetsTarget"'
```

Si el widget sale vacío, compilar con `-configuration Debug`: ahí los errores de la interfaz se ven en rojo dentro del widget.

1. **Widget:** crear una moto con el SOAT vencido y un cambio de aceite próximo. Mantener presionada la pantalla de inicio → Editar → Agregar widget → Rodada; poner el pequeño y el mediano. Lo vencido va primero y en rojo, sin placa. `simctl` no puede agregar widgets.
2. **Tema:** `xcrun simctl ui $U appearance dark` y `light` con el tema en «Sistema»; luego fijar Claro u Oscuro en Ajustes: el widget debe quedarse en ese.
3. **Rodar:** el botón del mediano y cualquier punto del pequeño abren Grabar.
4. **Fechas:** en el plist, las filas de las entradas siguientes deben bajar un día por medianoche. Para verlo dibujado, adelantar la fecha del Mac con el simulador abierto.
5. **Bloqueo:** añadir el widget rectangular y el de una línea.
6. **Actividad:** `xcrun simctl location $U start --speed=14 6.2442,-75.5812 6.2700,-75.5700 6.3200,-75.5500`, iniciar una rodada y bloquear (⌘L). El reloj corre, la distancia cambia cada 30 s y el estado pasa a «Detenido» con `xcrun simctl location $U set 6.32,-75.55`. Mirar la isla compacta y, manteniéndola presionada, la expandida.
7. **Cierre:** Terminar y, en otra rodada, Descartar: desaparece al instante.
8. **App muerta:** grabando, `xcrun simctl terminate $U $APP`. A los 10 min dice «Sin datos recientes» con el reloj quieto. `xcrun simctl launch $U $APP` la retoma sin duplicarla.

## Pendiente después del traslado de la cuenta de Apple

Hasta completar esto, la compilación firmada de iOS (`build-ios` en `mobile-release.yml`) fallará en la firma: falta el perfil de la extensión. Android y el simulador no lo necesitan.

No registres estos identificadores en la cuenta vieja. Un App Group de la cuenta de origen hay que borrarlo allá antes de poder registrarlo en la de destino ([Apple](https://developer.apple.com/help/app-store-connect/transfer-an-app/overview-of-app-transfer)).

En la cuenta de destino, en Certificates, Identifiers & Profiles:

1. **Identifiers → App Groups:** crear `group.cc.evuo.rodada`.
2. **Identifiers → App IDs → `cc.evuo.rodada`:** activar App Groups y elegir ese grupo.
3. **Identifiers → App IDs:** crear `cc.evuo.rodada.widgets` (explícito), activar App Groups y elegir el mismo grupo. Las actividades en vivo sin push no piden otra capacidad.
4. **Profiles:** volver a crear el perfil App Store de `cc.evuo.rodada` (el anterior queda inválido al cambiar sus capacidades) y crear otro App Store para `cc.evuo.rodada.widgets`, ambos con el mismo certificado de distribución.

En el repositorio:

5. Guardar el segundo perfil en base64 como el secreto `IOS_WIDGET_PROVISIONING_PROFILE` y actualizar `IOS_PROVISIONING_PROFILE`, `IOS_DIST_P12` e `IOS_DIST_P12_PASSWORD`. `scripts/release/ios-credentials.ts` hoy solo crea el perfil de la app; hay que añadirle el de la extensión. La API de App Store Connect no asigna el grupo al identificador: los pasos 1 a 3 van a mano antes de correrlo.
6. En «Write the signing credentials» de `mobile-release.yml`, decodificar el segundo perfil en `$RUNNER_TEMP/widgets.mobileprovision` y escribir `credentials.json` [por target](https://docs.expo.dev/app-signing/local-credentials/#multi-target-project):

   ```json
   {
     "ios": {
       "Rodada": {
         "provisioningProfilePath": "…/rodada.mobileprovision",
         "distributionCertificate": { "path": "…/dist.p12", "password": "…" }
       },
       "ExpoWidgetsTarget": {
         "provisioningProfilePath": "…/widgets.mobileprovision",
         "distributionCertificate": { "path": "…/dist.p12", "password": "…" }
       }
     }
   }
   ```

7. Cambiar `ASC_KEY_ID`, `ASC_ISSUER_ID` y el secreto `ASC_API_KEY_P8` si la cuenta nueva usa otra clave.
8. Antes de subir el IPA, comprobar que los dos binarios llevan el grupo: `codesign -d --entitlements - Payload/Rodada.app` y `codesign -d --entitlements - Payload/Rodada.app/PlugIns/ExpoWidgetsTarget.appex`.
