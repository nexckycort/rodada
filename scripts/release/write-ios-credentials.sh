#!/usr/bin/env bash
# Writes the signing files eas.json reads as local credentials. Runs from apps/mobile in the iOS build job.
set -euo pipefail

: "${IOS_DIST_P12:?}" "${IOS_DIST_P12_PASSWORD:?}" "${IOS_PROVISIONING_PROFILE:?}" "${ASC_API_KEY_P8:?}"
if [ -z "${IOS_WIDGET_PROVISIONING_PROFILE:-}" ]; then
  echo "::error::Set IOS_WIDGET_PROVISIONING_PROFILE. See docs/widget-ios.md"
  exit 1
fi

base64 --decode <<< "$IOS_DIST_P12" > "$RUNNER_TEMP/dist.p12"
base64 --decode <<< "$IOS_PROVISIONING_PROFILE" > "$RUNNER_TEMP/rodada.mobileprovision"
base64 --decode <<< "$IOS_WIDGET_PROVISIONING_PROFILE" > "$RUNNER_TEMP/widgets.mobileprovision"
mkdir -p ~/.appstoreconnect/private_keys
printf '%s\n' "$ASC_API_KEY_P8" > ~/.appstoreconnect/private_keys/"AuthKey_$ASC_KEY_ID.p8"
jq -n --arg dir "$RUNNER_TEMP" '
  { path: "\($dir)/dist.p12", password: env.IOS_DIST_P12_PASSWORD } as $certificate
  | { ios: {
      Rodada: { provisioningProfilePath: "\($dir)/rodada.mobileprovision", distributionCertificate: $certificate },
      ExpoWidgetsTarget: { provisioningProfilePath: "\($dir)/widgets.mobileprovision", distributionCertificate: $certificate }
    } }' > credentials.json
