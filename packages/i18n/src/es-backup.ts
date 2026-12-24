const count = (value: number, one: string, many: string) =>
  value === 0 ? [] : [`${value} ${value === 1 ? one : many}`]

export const esBackup = {
  title: 'Copia de seguridad',
  entryHint: 'Guarda todo en un archivo tuyo, sin cuenta',
  save: 'Guardar una copia',
  saveHint:
    'Un solo archivo con tus rodadas, rutas, fotos, motos, mantenimiento, gasolina y documentos. Guárdalo en Drive, en tu correo o donde quieras.',
  saveButton: 'Crear archivo',
  saveError: 'No se pudo crear la copia. Revisa que haya espacio libre.',
  last: (date: string) => `Última copia: ${date}`,
  never: 'Aún no has guardado ninguna copia.',
  restore: 'Restaurar una copia',
  restoreHint:
    'Elige el archivo en este celular. Se suma a lo que ya tienes: nada se borra y se conserva siempre lo más reciente.',
  restoreButton: 'Elegir archivo',
  restoreError: 'No se pudo leer la copia completa. Intenta de nuevo.',
  gpx: 'Traer rodadas de otra app',
  gpxHint:
    'Exporta tus rutas en GPX desde Strava, Relive, REVER u otra app y elígelas aquí. No cambian el kilometraje de tu moto.',
  gpxButton: 'Elegir archivos GPX',
  gpxDone: (rides: number) =>
    rides === 0
      ? 'No había rodadas nuevas'
      : rides === 1
        ? 'Trajimos 1 rodada'
        : `Trajimos ${rides} rodadas`,
  gpxSkipped:
    'Omitimos los archivos sin hora en sus puntos y las rodadas que ya tenías.',
  gpxError: 'No se pudieron leer los archivos. Intenta de nuevo.',
  notABackup: 'Ese archivo no es una copia de Rodada.',
  restoredTitle: 'Copia restaurada',
  restored: (totals: {
    rides: number
    records: number
    bikes: number
    photos: number
    routes: number
  }) =>
    totals.rides +
      totals.records +
      totals.bikes +
      totals.photos +
      totals.routes ===
    0
      ? 'Ya tenías todo lo que hay en ese archivo.'
      : `Recuperamos ${[
          count(totals.rides, 'rodada', 'rodadas'),
          count(totals.routes, 'ruta', 'rutas'),
          count(totals.photos, 'foto', 'fotos'),
          count(totals.bikes, 'moto', 'motos'),
          count(totals.records, 'registro', 'registros'),
        ]
          .flat()
          .join(', ')}.`,
}
