export const esOnboarding = {
  allow: 'Permitir',
  continue: 'Continuar',
  skip: 'Ahora no',
  openSettings: 'Abrir ajustes',
  done: 'Listo',
  stepOf: (step: number, total: number) => `Paso ${step} de ${total}`,
  locationTitle: 'Tu ubicación',
  locationBody:
    'Rodada usa el GPS para dibujar tu recorrido y calcular distancia y velocidad. Funciona sin datos móviles.',
  backgroundTitle: 'Grabar con la pantalla apagada',
  backgroundBody:
    'Rodada recoge tu ubicación para grabar el recorrido incluso con la app cerrada o sin usarla, solo mientras grabas una rodada. El recorrido se guarda en tu celular. Elige “Permitir todo el tiempo”.',
  backgroundIos:
    'Rodada usa tu ubicación en segundo plano solo mientras grabas una rodada, y el recorrido se guarda en tu celular. Elige “Siempre” para seguir grabando con la pantalla apagada.',
  notificationsTitle: 'Notificación de grabación',
  notificationsBody:
    'Mientras grabas verás una notificación fija. Así el sistema no cierra Rodada a mitad de la rodada.',
  deniedBody:
    'El permiso está bloqueado. Ábrelo en los ajustes de Rodada y vuelve aquí.',
  batteryTitle: 'Que el celular no cierre Rodada',
  batteryBody:
    'Algunas marcas cierran las apps en segundo plano para ahorrar batería. Ajusta esto una sola vez:',
  batteryOptimized: 'El ahorro de batería todavía puede cerrar Rodada.',
  batteryUnrestricted: 'Rodada ya no tiene restricciones de batería.',
  batteryStepIgnoreOptimizations:
    'Quita la optimización de batería: elige “Permitir” o “Sin restricciones”.',
  batteryStepAppBattery: 'En Batería de la app, elige “Sin restricciones”.',
  batteryStepXiaomiAutostart: 'Activa el “Inicio automático” de Rodada.',
  batteryStepXiaomiSaver: 'En Ahorro de batería, elige “Sin restricciones”.',
  batteryStepXiaomiLock:
    'En recientes, mantén presionada Rodada y toca el candado para fijarla.',
  batteryStepSamsungSleeping:
    'En Batería › Límites de uso en segundo plano, quita Rodada de “Apps en suspensión” y “Apps en suspensión profunda”.',
  batteryStepHuaweiLaunch:
    'En Inicio de apps, desactiva “Gestionar automáticamente” y deja activas las tres opciones.',
  batteryStepOppoAutostart:
    'Permite el inicio automático y la actividad en segundo plano de Rodada.',
  batteryStepVivoBackground:
    'Permite el consumo alto de batería en segundo plano para Rodada.',
  batteryStepMotorola: 'En Batería, elige “Sin restricciones” para Rodada.',
  batteryHelp: 'Más ayuda para tu marca',
}
