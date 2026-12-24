export const esAccount = {
  title: 'Cuenta',
  settingsEntry: 'Cuenta y sincronización',
  signedOutHint:
    'La app funciona completa sin cuenta. Crea una para respaldar tus rodadas y tu moto, y recuperarlas en otro celular.',
  signIn: 'Ingresar',
  signUp: 'Crear cuenta',
  signOut: 'Cerrar sesión',
  signOutTitle: '¿Cerrar sesión?',
  signOutBody:
    'Tus rodadas y tu moto siguen en este celular. Lo que no se haya sincronizado se sube cuando vuelvas a ingresar.',
  email: 'Correo',
  password: 'Contraseña',
  passwordHint: 'Mínimo 8 caracteres',
  displayName: 'Nombre',
  haveAccount: 'Ya tengo cuenta',
  noAccount: 'Crear una cuenta nueva',
  forgotPassword: 'Olvidé mi contraseña',
  resetHint: 'Te enviamos un código de 6 dígitos al correo de tu cuenta.',
  sendCode: 'Enviar código',
  code: 'Código',
  codeSent: (email: string) =>
    `Si ${email} tiene cuenta, el código llega en un minuto. Vence en 10.`,
  newPassword: 'Contraseña nueva',
  changePassword: 'Cambiar contraseña',
  deleteAccount: 'Eliminar cuenta',
  deleteBody:
    'Borramos del servidor tu cuenta, tus rodadas, tu moto y tus fotos. No se puede deshacer. Lo que está en este celular se queda aquí.',
  deleteConfirm: 'Eliminar para siempre',
  errors: {
    invalidCode: 'El código no es correcto o ya venció. Pide uno nuevo.',
    invalidCredentials: 'Correo o contraseña incorrectos.',
    emailTaken: 'Ya existe una cuenta con ese correo.',
    invalidInput:
      'Revisa los datos: correo válido y contraseña de 8 caracteres o más.',
    offline: 'Sin conexión con el servidor. Intenta de nuevo.',
    unknown: 'Algo salió mal. Intenta de nuevo.',
  },
  sync: {
    title: 'Respaldo',
    pending: 'Sin respaldar',
    nothingPending: 'Nada, todo está respaldado',
    lastSync: 'Último respaldo',
    never: 'Nunca',
    syncNow: 'Respaldar ahora',
    status: {
      idle: 'Al día',
      syncing: 'Sincronizando…',
      offline: 'Sin conexión, se reintentará',
      error: 'Hubo errores, se reintentará',
    },
    items: {
      rides: (count: number) =>
        `${count} ${count === 1 ? 'rodada' : 'rodadas'}`,
      photos: (count: number) => `${count} ${count === 1 ? 'foto' : 'fotos'}`,
      garage: (count: number) =>
        `${count} ${count === 1 ? 'registro de la moto' : 'registros de la moto'}`,
      bikes: (count: number) => `${count} ${count === 1 ? 'moto' : 'motos'}`,
    },
  },
}
