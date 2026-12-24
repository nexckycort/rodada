export const esAutoRide = {
  title: 'Inicio automático',
  entryHint: 'Que no se te olvide grabar ni terminar la rodada',
  start: {
    title: 'Cuando arrancas',
    body: 'Tu celular nota que saliste en un vehículo y Rodada te avisa para grabar. Mientras espera no usa el GPS todo el tiempo.',
    enable: 'Notar cuando salgo',
    ready: 'Listo. Estamos atentos a tu próxima salida.',
    failed: 'El celular no nos dejó activarlo. Intenta de nuevo.',
    retry: 'Intentar de nuevo',
    unavailable:
      'Este celular no tiene los servicios de Google que notan cuándo sales en un vehículo. Aquí tienes que tocar Grabar.',
  },
  mode: {
    title: 'Qué hacemos al notarlo',
    options: { ask: 'Avisarme', alone: 'Grabar solo' },
    hints: {
      ask: 'Recomendado. Te llega un aviso y con un toque empieza la grabación. Si no lo tocas, no se graba nada.',
      alone:
        'Empieza a grabar sin preguntarte, también si vas en carro o en bus. Te avisamos y con un toque dices que no es una rodada: en los primeros 10 minutos se borra; después se termina y se guarda. Si el sistema no nos deja empezar, te llega el aviso para hacerlo tú.',
    },
  },
  access: {
    continue: 'Continuar',
    openSettings: 'Abrir ajustes',
    motion: {
      title: 'Permiso de actividad física',
      body: 'Android lo llama así. Lo usamos solo para saber que vas en un vehículo. No leemos pasos ni ejercicio, y nada sale de tu celular.',
    },
    location: {
      title: 'Tu ubicación',
      body: 'La necesitamos para grabar el recorrido y para notar que saliste.',
    },
    background: {
      title: 'Ubicación todo el tiempo',
      body: 'Sales con Rodada cerrada, así que el sistema pide este permiso. La usamos para notar que saliste y para grabar la rodada, y se queda en tu celular. Elige “Permitir todo el tiempo” o “Siempre”.',
    },
    notifications: {
      title: 'Notificaciones',
      body: 'Sin ellas no podemos avisarte que saliste.',
    },
  },
  end: {
    title: 'Cuando llegas',
    enable: 'Terminar sola si lleva 1 hora quieta',
    hint: 'Guardamos todo, recortamos la espera y te avisamos. Puedes seguir la misma rodada con un toque.',
  },
  limits: {
    title: 'Ten en cuenta',
    vehicles:
      'El celular no distingue una moto de un carro o un bus. Si dices que no es una rodada, no volvemos a avisar en 2 horas.',
    delay:
      'Puede tardar varios minutos en notar que saliste o no notarlo. Si la rodada te importa, toca Grabar antes de arrancar.',
    android:
      'Si tu celular cierra las apps para ahorrar batería, el aviso puede no llegar. Quítale las restricciones a Rodada en Ajustes.',
    ios: 'En iPhone se nota al alejarte unos cientos de metros. Si cierras Rodada deslizándola hacia arriba, puede dejar de notarlo hasta que la abras.',
  },
  notices: {
    channel: 'Inicio y final automáticos',
    askTitle: '¿Saliste a rodar?',
    askBody: 'Toca para grabar esta rodada.',
    askDismiss: 'No voy en moto',
    startedTitle: 'Empezamos a grabar tu rodada',
    startedBody: '¿Vas en carro o bus? Dinos que no es una rodada.',
    startedDismiss: 'No es una rodada',
    endedTitle: 'Terminamos tu rodada',
    endedBody:
      'Llevaba 1 hora quieta. Está guardada. Toca para verla o seguir grabando.',
  },
  ended: {
    title: 'La terminamos por ti',
    body: 'Llevaba 1 hora quieta. ¿Seguías de viaje? Continúa la misma rodada; la espera queda como parada.',
    keepGoing: 'Seguir grabando',
    error: 'No pudimos seguir la rodada. Sigue guardada.',
  },
}
