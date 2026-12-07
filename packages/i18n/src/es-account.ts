export const esAccount = {
  title: 'Cuenta',
  settingsEntry: 'Cuenta y sincronización',
  signedOutHint:
    'Sin cuenta todo queda en tu celular. Crea una para respaldar tus rodadas.',
  signIn: 'Ingresar',
  signUp: 'Crear cuenta',
  signOut: 'Cerrar sesión',
  signOutTitle: '¿Cerrar sesión?',
  signOutBody:
    'Tus rodadas siguen en este celular. Lo que no se haya sincronizado se sube cuando vuelvas a ingresar.',
  email: 'Correo',
  password: 'Contraseña',
  passwordHint: 'Mínimo 8 caracteres',
  displayName: 'Nombre',
  haveAccount: 'Ya tengo cuenta',
  noAccount: 'Crear una cuenta nueva',
  errors: {
    invalidCredentials: 'Correo o contraseña incorrectos.',
    emailTaken: 'Ya existe una cuenta con ese correo.',
    invalidInput:
      'Revisa los datos: correo válido y contraseña de 8 caracteres o más.',
    offline: 'Sin conexión con el servidor. Intenta de nuevo.',
    unknown: 'Algo salió mal. Intenta de nuevo.',
  },
  sync: {
    title: 'Sincronización',
    pending: 'Pendientes',
    lastSync: 'Última sincronización',
    never: 'Nunca',
    syncNow: 'Sincronizar ahora',
    status: {
      idle: 'Al día',
      syncing: 'Sincronizando…',
      offline: 'Sin conexión, se reintentará',
      error: 'Hubo errores, se reintentará',
    },
    items: { bikes: 'motos', rides: 'rodadas', photos: 'fotos' },
  },
}
