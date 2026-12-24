# ADR 0005: GraphHopper autoalojado para planear rutas y Photon para buscar lugares

Estado: aceptada · Diciembre 2026

## Contexto

Planear una ruta necesita un motor sobre OpenStreetMap que prefiera curvas, arme circuitos y evite destapado, peajes y vías grandes. No queremos pagar por consulta ni depender de un servidor de demostración: los públicos de FOSSGIS (Valhalla, OSRM), Nominatim y Photon no garantizan disponibilidad, limitan el uso y pueden retirar el acceso. Nominatim además prohíbe buscar mientras se escribe.

## Comparación

Medido con el extracto de Colombia de Geofabrik (336 MB, 23 de diciembre de 2026), en un computador con 3 núcleos asignados. «Curvas» es nuestro propio puntaje de 0 a 100 (`routeCurves`).

|                        | GraphHopper 11.1                                     | Valhalla 3.9.3                                                     | BRouter                                              |
| ---------------------- | ---------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| Licencia               | Apache 2.0                                           | MIT                                                                | MIT                                                  |
| Preferir curvas        | Sí, por tramo (`curvature`) y en cada consulta       | No. Solo evitar vías grandes y elegir entre alternativas           | Con perfiles escritos a mano                         |
| Circuito por distancia | Incluido (`round_trip`)                              | No                                                                 | No lo evaluamos                                      |
| Giro a giro en español | Sí                                                   | Sí                                                                 | Básico                                               |
| Medellín – Santa Fe    | directa 57 km (17) · curvas 69 km (61) · muchas 81 km (72) | directa 58 km (18) · sin vías grandes 92 km (71)             | —                                                    |
| Bogotá – Villa de Leyva sin destapado | directa 170 km (10) · curvas 188 km (24) | directa 170 km (10) · sin vías grandes 173 km (34)            | —                                                    |
| Preparar los datos     | 5 min, con alturas                                   | 3 min, sin alturas                                                 | Segmentos ya hechos                                  |
| Memoria                | 2,6 GB de pico, 2,4 GB en uso                        | 2,8 GB al preparar, muy poca en uso                                | No medida                                            |
| Disco                  | 0,9 GB                                               | 0,9 GB sin alturas                                                 | No medido                                            |

BRouter se descartó leyendo su documentación, sin ejecutarlo.

## Decisión

- **GraphHopper** es el motor. Es el único de los tres que trae curvas por tramo, circuitos y maniobras sin código nuestro. Gasta más memoria que Valhalla y lo aceptamos.
- **Photon** (Apache 2.0) busca lugares. Importar Colombia toma 4 min y 1,5 GB de pico; después usa unos 300 MB de memoria y 290 MB de disco.
- Los dos corren con [`apps/server/routing/compose.yml`](../../apps/server/routing/compose.yml). Se necesitan unos **4 GB de memoria y 2 GB de disco** libres, y otro tanto de disco mientras se actualizan los datos.
- La app nunca habla con ellos: pasa por `POST /api/routes/plan` y `GET /api/places`. En el servidor, `RoutingEngine` es un servicio de Effect con una sola implementación (`graphhopper.ts`). Cambiar de motor es escribir otra capa.
- `GRAPHHOPPER_URL` y `PHOTON_URL` no tienen valor por defecto. Sin ellas el servidor responde `503` y la app lo dice; nunca se usa un servidor público por accidente.
- El puntaje de curvas y la elección entre candidatas son nuestros, puros y probados (`packages/core/src/route`). Si la vía directa ya tiene las mismas curvas, se queda con ella.

## Consecuencias

- Los datos son © colaboradores de OpenStreetMap (ODbL) y la app lo muestra. Las alturas son SRTM, descargadas una vez desde el espejo de Kurviger al preparar los datos.
- Fuera del país cargado no hay rutas. Otro país es otro extracto (`OSM_EXTRACT_URL`, `PHOTON_DUMP_URL`) y más memoria.
- OpenStreetMap marca muchos peajes como un punto y no como vía. `toll-roads.py` marca las vías que pasan por esas casetas: en Colombia fueron 72 más.
- «Evitar» es una preferencia fuerte, no una garantía: si no hay otra vía, pasa por ahí, y la respuesta dice cuántos kilómetros.
- Hay tramos sin dato de superficie en OpenStreetMap. La respuesta los cuenta aparte (`unknownM`) en vez de suponer que son pavimento.
- Los datos envejecen: hay que volver a prepararlos cada tanto (ver el README del servidor).
