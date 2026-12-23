# Publicación

Cada merge a `main` que toca la app corre [`mobile-release.yml`](../.github/workflows/mobile-release.yml), adaptado del de Trimo:

- **OTA** (`eas update`) cuando las dos tiendas ya tienen un build con el fingerprint nativo actual.
- **Build de tienda** en caso contrario: `eas build --local` en los runners de GitHub. [`play-upload.yml`](../.github/workflows/play-upload.yml) sube el AAB a la prueba interna de Play y `xcrun altool` sube el IPA a TestFlight.

Los tags registran qué salió: `mobile/vM.N.O` numera las versiones (un build sube `N`, una OTA sube `O`) y `mobile-android-build/<fingerprint>` / `mobile-ios-build/<fingerprint>` guardan qué fingerprints llegaron a cada tienda. Las tiendas ven el `version` de `apps/mobile/app.config.ts`.

Para forzar un build o una OTA: `gh workflow run mobile-release.yml --ref main -f mode=build` (o `mode=update`), con `-f platform=ios` o `-f platform=android` para una sola tienda.

## Sin backend

La app publicada no necesita servidor. Mientras el entorno `production` de Expo no defina `EXPO_PUBLIC_API_URL`, `hasBackend` (`apps/mobile/src/lib/backend.ts`) oculta la cuenta, la sincronización y la consulta de papeles (SOAT, tecnomecánica y multas). En desarrollo siempre están visibles.

## Configuración

El proyecto de Expo es `@nexckycort/rodada`. Expo guarda la clave de subida de Android y los números de build.

| Secreto o variable                                                  | Qué es                                                                     |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `EXPO_TOKEN`                                                        | Token de la cuenta `nexckycort` de Expo                                    |
| `ASC_API_KEY_P8`                                                    | Clave de la API de App Store Connect; sus IDs están en `build-ios`         |
| `IOS_DIST_P12`, `IOS_DIST_P12_PASSWORD`, `IOS_PROVISIONING_PROFILE` | Firma de iOS, creada por `scripts/release/ios-credentials.ts`              |
| `PLAY_RELEASE_STATUS` (variable)                                    | `draft` hasta que la app se publique una vez en Play; después, `completed` |

El certificado y el perfil de iOS vencen al año. Para renovarlos:

```sh
ASC_KEY_ID=Z7X6WNCFJU ASC_ISSUER_ID=d27ac9dc-a627-4efe-9408-d523839c59af ASC_API_KEY_PATH=AuthKey.p8 \
  bun scripts/release/ios-credentials.ts
```

Play se autoriza sin claves guardadas: el proveedor `rodada` del pool `github-actions` (proyecto `granea-play` de Google Cloud) solo acepta `play-upload.yml` en `main` de este repo, y actúa como `rodada-play-submit@granea-play.iam.gserviceaccount.com`, que en Play Console solo tiene permisos sobre Rodada.

Con `draft`, cada versión queda como borrador en la prueba interna y hay que lanzarla desde Play Console.
