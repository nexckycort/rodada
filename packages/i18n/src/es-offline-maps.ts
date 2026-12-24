export const esOfflineMaps = {
  title: 'Mapas sin conexión',
  entryHint: 'Guarda el mapa de tu zona para rodar sin datos',
  download: 'Guarda el mapa antes de salir',
  hint: 'Descargamos 40 km a la redonda de donde estás, con calles y nombres. Hazlo con Wi-Fi. La grabación funciona sin señal aunque no guardes nada.',
  downloadHere: 'Guardar esta zona',
  error: 'No pudimos ubicarte. Activa la ubicación y sal a cielo abierto.',
  saved: 'Zonas guardadas',
  empty: 'Aún no has guardado ninguna zona.',
  resume: 'Continuar',
  deleteTitle: (name: string) => `¿Borrar el mapa de ${name}?`,
  status: {
    downloading: (size: string, percent: number) =>
      `Descargando ${percent} % · ${size}`,
    paused: (size: string, percent: number) =>
      `En pausa ${percent} % · ${size}`,
    ready: (size: string, _percent: number) => `Lista para usar · ${size}`,
  },
}
