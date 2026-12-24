import { expoClient } from '@better-auth/expo/client'
import { emailOTPClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const LOCAL_API =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000'

export const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL || LOCAL_API

export const authClient = createAuthClient({
  baseURL: apiBaseUrl,
  plugins: [
    emailOTPClient(),
    expoClient({
      scheme: 'rodada',
      storagePrefix: 'rodada',
      storage: SecureStore,
    }),
  ],
})
