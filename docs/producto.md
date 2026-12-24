# Producto

## Visión

> **Rodada: el compañero de ruta gratuito del motociclista latinoamericano. Graba cada viaje aunque no haya señal, guarda las paradas con sus fotos y gastos, cuida al grupo y lleva la cuenta de la moto.**

Público: motociclistas de LatAm, motos de 125–200 cc en adelante, celulares Android de gama media (muchos Xiaomi/Redmi), rodadas urbanas y de carretera con amigos.

## Principios

1. **La grabación nunca pierde datos.** Todo se graba en el celular (SQLite). La red solo sirve para sincronizar.
2. **Sin señal no es un error.** El GPS no necesita datos; la ruta se guarda completa y se pinta después, como la cronología de Google Maps.
3. **Una mano con guantes.** Botones grandes, alto contraste a pleno sol, cero formularios mientras se maneja.
4. **Batería:** menos del 8 % por hora de grabación en gama media.
5. **Gratis sin trampas.** Lo esencial nunca se cobra.
6. **Español nativo y LatAm primero:** COP/MXN, galones o litros, peajes, OXXO y bombas.

## Historia de usuario principal: "OXXO y desayuno"

> "Salgo de mi casa hasta una bomba a encontrarme con mis amigas en OXXO; ahí esperamos. Desde ahí empieza la ruta (puedo activarla ahí, o empezar desde casa y la app se pausa sola en el OXXO; luego puedo marcar 'la rodada empieza aquí'). Luego arrancamos y vamos a desayunar; ahí subimos una foto del lugar, precios, etc. En el camino se puede perder la señal, pero la ruta se guarda completa, como hace Google Maps, para pintarla luego en el mapa."

Cómo la resuelve Rodada:

| Momento                        | Qué pasa en la app                                                                                                               |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Sale de casa y toca **Grabar** | Empieza la grabación en segundo plano con notificación persistente                                                               |
| Llega al OXXO y espera         | **Auto-pausa**: al detenerse se pausa sola; el tiempo de espera no cuenta como tiempo en movimiento                              |
| Siguen esperando más de 2 min  | Se crea una **parada**. El lugar se sugiere con geocodificación inversa del sistema ("OXXO Av. …")                               |
| "La rodada empieza aquí"       | Desde la parada o el resumen se **recorta el inicio**: el tramo casa → OXXO queda fuera de las estadísticas (se puede recuperar) |
| Arrancan                       | Reanuda sola al detectar movimiento                                                                                              |
| Zona sin señal                 | Nada cambia: el GPS sigue y todo se guarda local. Si el GPS mismo se pierde (túnel), el hueco se dibuja **punteado**             |
| Desayuno                       | Otra parada: foto(s), lugar, precio/gasto y nota. Se puede editar ahí o después                                                  |
| Tanquean                       | Parada tipo **gasolina**: litros o galones y total pagado                                                                        |
| Termina                        | Resumen con mapa, paradas, estadísticas, gastos; se sincroniza cuando haya red                                                   |

Otras historias:

- Como rider, quiero ver mi velocidad promedio en movimiento y total, la máxima y el desnivel, para comparar rodadas.
- Como rider, quiero saber cuánto me costó el viaje (gasolina + paradas).
- Como rider, quiero compartir una imagen del recorrido por WhatsApp sin crear cuenta.
- Como rider con Xiaomi, quiero que la app me diga qué ajustes cambiar para que no se corte la grabación.

## MVP (v0.1)

Android primero (domina en LatAm y es donde está el problema de MIUI). La misma base corre en iOS con Apple Maps; su publicación en tienda llega en la fase 2.

| Pantalla                  | Contenido                                                                                                                                                                                                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bienvenida y permisos** | Ubicación "siempre", notificaciones, asistente de batería por marca (abre los ajustes correctos)                                                                                                                                                                                         |
| **Grabar**                | Mapa, botón grande iniciar/pausar/terminar, velocidad, distancia, tiempo, estado (en movimiento / auto-pausada). En horizontal, velocímetro grande al lado del mapa, para el soporte del manubrio; el resto de la app se queda en vertical. Pantalla encendida opcional                                                                                                                                             |
| **Resumen**               | Recorrido con paradas y huecos punteados; distancia; tiempo total y en movimiento; velocidad promedio (movimiento y total) y máxima; nº y tiempo de paradas; inclinación estimada a cada lado; perfil de altitud y desnivel; gasolina y gastos; nombre automático ("Rodada a La Calera"); "la rodada empieza/termina aquí" |
| **Editor de parada**      | Tipo (gasolina, comida, encuentro, foto/mirador, peaje, falla, otra), lugar sugerido editable, foto(s) opcionales, precio/gasto, nota; si es gasolina: litros o galones y total                                                                                                          |
| **Historial**             | Lista de rodadas; totales de semana, mes y año                                                                                                                                                                                                                                           |
| **Moto**                  | Marca, modelo, cc, odómetro, rendimiento (km/gal o km/L), precio de la gasolina. Los km grabados suman al odómetro                                                                                                                                                                       |
| **Ajustes**               | Unidades, moneda, idioma (es/en), tema claro/oscuro, auto-pausa on/off, asistente de batería                                                                                                                                                                                             |
| **Compartir**             | Imagen del recorrido con estadísticas; exportar GPX                                                                                                                                                                                                                                      |
| **Cuenta / sync**         | Opcional. Sin cuenta todo funciona local; con cuenta se respalda y sincroniza. Estado de sincronización visible                                                                                                                                                                          |

**Fuera del MVP a propósito:** feed social, grupos en vivo, navegación y mapas offline completos.

## Fases siguientes

- **Fase 2 — Seguridad:** calibrar la detección de caídas con golpes reales, publicación en iOS.
- **Hecho después del MVP — La moto al día:** mantenimiento por km y fecha, SOAT, tecnomecánica y otros documentos con avisos, gasolina con consumo real, gastos, varias motos, historial en PDF, copia de seguridad en archivo, importar GPX de otras apps, compartir dónde estoy, mapas sin conexión de la zona (Android), SOS por SMS a contactos de emergencia (sin datos ni servidor; la persona toca enviar), widget de la moto (Android y iPhone), actividad en vivo de la grabación en iPhone (pantalla de bloqueo e isla dinámica; ambas cosas de iPhone esperan el traslado de la cuenta de Apple), [pico y placa para motos](pico-y-placa.md) en Colombia con fuente, vigencia y avisos, «Ver recorrido» con vuelo animado y video vertical hecho en el teléfono, inclinación estimada con el GPS (también en rodadas viejas), inicio y final automáticos (opcionales, apagados al instalar), detección de caídas en beta con cuenta regresiva de 60 s (opcional, apagada al instalar; el correo a los contactos espera un servidor público), sincronización en ambos sentidos, ubicación en vivo con enlace web y rodadas en grupo en vivo con código o QR, punto de encuentro y avisos de quien se detiene o se queda atrás (las tres últimas esperan un servidor público). Sale de [las quejas de otras apps](resenas-quejas.md).
- **Hecho después del MVP — Seguir una ruta:** importar un GPX (recorrido, ruta o lugares) o guardar una rodada propia como ruta, y seguirla al grabar: ruta en el mapa, cuánto falta, aviso al desviarse y al volver, con pantalla apagada y sin señal.
- **Fase 3 — Social:** feed, kudos y comentarios, clubes y rodadas programadas, retos mensuales.
- **Hecho después del MVP — Planear una ruta:** a un destino, ida y vuelta o circuito por distancia, con tres niveles de curvas y opción de evitar destapado, peajes y autopistas. Dice cuánto destapado queda y cuánto no se sabe. Necesita cuenta e internet y espera un servidor con el motor de rutas.
- **Hecho después del MVP — Indicaciones giro a giro:** en las rutas planeadas, la próxima maniobra en grande con su distancia y voz en español o inglés (se puede silenciar), en vertical y horizontal. Al desviarse busca otra forma de volver a la ruta; sin internet lo dice y guía de regreso a la guardada.
- **Fase 4 — Rutas:** rutas de la comunidad.

## Sostenibilidad

- Costos bajos desde el día 1: un servidor Bun + PostgreSQL propio, tiles gratis (Apple Maps en iOS, OpenFreeMap en Android), fotos en disco y luego S3 barato.
- Ingresos después de tener tracción, sin cobrar lo esencial: alianzas con talleres y estaciones de servicio, rodadas y eventos patrocinados, herramientas para clubes.
- Lección de EatSleepRIDE: no depender de infraestructura cara ni de un único proveedor.

## Métricas de éxito

| Métrica                                                    | Meta                                      |
| ---------------------------------------------------------- | ----------------------------------------- |
| Rodadas perdidas o cortadas por la app                     | **0**                                     |
| Consumo de batería grabando (gama media, pantalla apagada) | **< 8 % por hora**                        |
| Error de distancia contra traza de referencia              | ±1 %                                      |
| Paradas ≥ 2 min detectadas correctamente                   | ≥ 95 %                                    |
| Sincronizar dos veces la misma rodada                      | 0 duplicados                              |
| Rodadas con al menos una parada editada                    | Indicador de adopción de la función clave |
| Retención de riders a 4 semanas                            | Por fijar en la beta cerrada              |
