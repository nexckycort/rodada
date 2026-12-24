# Inicio y final automáticos

Opcionales y apagados al instalar (`src/auto-ride/`). La grabación manual no depende de nada de esto.

- **Android** (`modules/auto-ride`): Activity Recognition Transition avisa que la persona entró en un vehículo, sin GPS y con la app cerrada. Necesita Google Play Services y `ACTIVITY_RECOGNITION`. Por defecto sale un aviso y un toque empieza la rodada.
- **"Grabar solo" en Android:** el sistema no deja abrir un servicio de ubicación en segundo plano, salvo desde ese evento y con ubicación "todo el tiempo". `expo-location` rechaza abrir el suyo con la app atrás, así que `AutoRideService` sostiene el proceso y `expo-location` corre sin servicio propio hasta que se abre la app. Si algo falla, queda el aviso.
- **iOS:** una geocerca alrededor de la última posición despierta la app al salir de ella; si la velocidad es de vehículo, avisa o graba. Usa el permiso "Siempre", ninguno nuevo. Si la persona cierra la app a la fuerza, iOS puede dejar de despertarla.
- **Falsos positivos:** ningún sistema distingue una moto de un carro o un bus. "No es una rodada" calla los avisos 2 horas; si ya grababa, borra lo de los primeros 10 minutos y después termina y guarda.
- **Final:** con los puntos de la grabación (`packages/core/src/stillness.ts`), 1 hora quieta termina la rodada, la recorta sin borrar puntos y avisa. "Seguir grabando" la reabre hasta 12 horas después; la espera queda como pausa. Si el celular se queda sin GPS (un sótano) no hay puntos para decidir: queda la vigía de grabación.
- El enlace del aviso lleva un código de un solo uso: abrir `rodada://record` desde otra app no empieza a grabar.
- Para probarlo sin manejar, en una compilación de desarrollo: `adb root` y `adb shell am broadcast -n cc.evuo.rodada/.autoride.AutoRideReceiver -a cc.evuo.rodada.autoride.SIMULATE`.
