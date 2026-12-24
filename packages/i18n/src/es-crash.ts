export const esCrash = {
  title: 'Detección de caídas',
  beta: 'BETA',
  entryHint: 'Una alarma si tu celular nota un golpe fuerte y te quedas quieto',
  intro:
    'Mientras grabas, tu celular busca un golpe fuerte, una detención de golpe y 20 segundos quieto. Si pasan las tres cosas, suena una alarma y tienes 60 segundos para decir que estás bien.',
  honest:
    'Está en pruebas. Puede no notar una caída y puede sonar sin que haya pasado nada. No reemplaza el SOS ni a quien rueda contigo, y no podemos asegurar que llegue ayuda.',
  enable: 'Buscar caídas mientras grabo',
  battery: 'Gasta un poco más de batería.',
  unavailable:
    'Este celular no tiene el sensor de movimiento que hace falta, así que aquí no funciona.',
  notifications: {
    title: 'Faltan las notificaciones',
    body: 'Sin ellas la alarma suena, pero no puedes apagarla con la pantalla bloqueada.',
    allow: 'Permitir notificaciones',
    openSettings: 'Abrir ajustes',
  },
  after: {
    title: 'Si no respondes en 60 segundos',
    sound:
      'La alarma sigue sonando hasta 15 minutos para quien esté cerca, y muestra el nombre y el celular de tu primer contacto, también con la pantalla bloqueada.',
    emails: (count: number) =>
      count === 1
        ? 'Le escribimos un correo a 1 contacto con tu última ubicación.'
        : `Les escribimos un correo a ${count} contactos con tu última ubicación.`,
    emailLimits:
      'Hace falta internet. Sin señal lo seguimos intentando por 6 horas. Un correo se puede ver tarde o caer en spam.',
    noEmails:
      'No le avisamos a nadie: ninguno de tus contactos tiene correo. Agrégalo para que podamos escribirle.',
    signedOut:
      'No le avisamos a nadie: para escribirles a tus contactos necesitas entrar a tu cuenta.',
    noServer:
      'No le avisamos a nadie de forma automática. Queda listo un mensaje de texto con tu ubicación que tú o alguien cerca puede enviar.',
    noSms:
      'Rodada no envía mensajes de texto ni llama por su cuenta: el celular no se lo permite.',
    contacts: 'Ver mis contactos',
    signIn: 'Entrar a mi cuenta',
  },
  test: {
    title: 'Pruébala',
    body: 'Suena igual que la de verdad, a todo volumen y con cuenta regresiva. No le avisa a nadie.',
    button: 'Probar la alarma',
  },
  limits: {
    title: 'Qué no puede hacer',
    slow: 'No cuenta caídas a menos de 25 km/h ni sin GPS, como en un túnel.',
    phone:
      'Si el celular se suelta en marcha y queda en la vía, se ve igual que una caída.',
    recording:
      'Solo funciona mientras grabas. Si el celular cierra Rodada, deja de buscar.',
    ios: 'En iPhone, con la pantalla apagada suena como una notificación: el modo silencio o un modo de concentración pueden callarla.',
    android:
      'En Android suena como la alarma del despertador, aunque esté en silencio. “No molestar” la puede callar si bloquea las alarmas.',
  },
  calibrate: {
    title: 'Ayuda a mejorarla',
    enable: 'Guardar los golpes en este celular',
    hint: 'Guardamos lo que midió el sensor en cada golpe fuerte, tu velocidad, el modelo del celular y si fue falsa alarma. Sin lugares ni mapa. No sale de aquí si tú no lo compartes.',
    count: (count: number) =>
      count === 0
        ? 'Todavía no hay golpes guardados.'
        : count === 1
          ? '1 golpe guardado'
          : `${count} golpes guardados`,
    export: 'Compartir archivo',
    exportError: 'No pudimos crear el archivo. Intenta de nuevo.',
    delete: 'Borrar los golpes',
    deleteTitle: '¿Borrar los golpes guardados?',
  },
  fine: 'Estoy bien',
  alarm: {
    counting: '¿Estás bien?',
    countingBody:
      'Tu celular notó un golpe fuerte. Toca el botón para apagar la alarma.',
    seconds: (seconds: number) => `Quedan ${seconds} segundos`,
    testing: 'Prueba: no le avisa a nadie',
    expired: 'Puede haber una persona herida',
    expiredBody:
      'Esta persona iba en moto, tuvo un golpe fuerte y no respondió. Si estás cerca, ayúdale y llama a emergencias.',
    testExpired: 'Así sería',
    testExpiredBody:
      'En una caída de verdad, aquí la alarma seguiría sonando y haríamos lo que dice la pantalla anterior.',
    callContact: (name: string) => `Llamar a ${name}`,
    none: 'No le avisamos a nadie. Usa los botones para pedir ayuda.',
    sending: 'Escribiéndoles a tus contactos…',
    retrying:
      'Aún no pudimos escribirles a tus contactos. Seguimos intentando.',
    signedOut:
      'No pudimos escribirles a tus contactos porque no hay una cuenta abierta.',
    sent: 'Les enviamos un correo a tus contactos. No sabemos si ya lo vieron.',
    partial: 'Le enviamos un correo solo a una parte de tus contactos.',
    refused: 'El servidor no envió el aviso a tus contactos.',
    idle: 'No hay ninguna alarma',
    back: 'Volver',
  },
  answered: {
    title: 'Qué bueno que estás bien',
    body: '¿Qué pasó? Tu respuesta se guarda con el golpe en este celular.',
    falseAlarm: 'Fue una falsa alarma',
    fell: 'Sí me caí',
    skip: 'Prefiero no decir',
  },
  notice: {
    channel: 'Alarma de caídas',
    countingTitle: '¿Estás bien?',
    countingBody: 'Notamos un golpe fuerte. Toca “Estoy bien” en 60 segundos.',
    expiredTitle: 'Puede haber una persona herida',
    expiredBody: 'Iba en moto y no respondió. Ayúdale y llama a emergencias.',
    expiredBodyWith: (name: string, phone: string) =>
      `Iba en moto y no respondió. Ayúdale y llama a emergencias. Contacto: ${name}, ${phone}.`,
    testTitle: 'Prueba de la alarma',
    testBody: 'Es una prueba. No le avisa a nadie.',
    testExpiredBody: 'Terminó la cuenta. No le avisamos a nadie.',
  },
}
