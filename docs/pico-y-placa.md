# Pico y placa para motos

Un dato errado le cuesta una multa a la persona (queja 2.4 de [resenas-quejas.md](resenas-quejas.md)). Por eso cada regla lleva fuente, norma, fecha de consulta y «vigente hasta». Pasada esa fecha, o ante la duda, la app dice **sin confirmar** y muestra el enlace.

Última consulta: **24 de diciembre de 2026**.

## Cómo funciona

- Las reglas viven en `packages/core/src/pico-y-placa/cities/`, una lista por región, y se juntan en `rules.ts` con un número de `version`.
- `cityDay(ciudad, { plate, group }, día)` dice si la moto puede salir ese día: restringida con sus horas, libre, exenta, con otros límites, sin confirmar o sin placa. Es puro y está probado.
- El día se calcula en `America/Bogota` (UTC−5, sin horario de verano), no con la zona del celular.
- Los festivos se calculan: fijos, trasladados al lunes (Ley 51 de 1983) y los de Semana Santa. Incluye el de la Virgen de Chiquinquirá, 9 de julio, desde 2026 ([Ley 2578 de 2026](https://www.mininterior.gov.co/noticias/gobierno-sanciona-ley-que-convierte-el-9-de-julio-en-nuevo-festivo-nacional/)).
- En la placa `ABC12D` el **primer** número es 1 y el **último** es 2. La letra final nunca cuenta.
- El servidor publica las mismas reglas en `GET /api/pico-y-placa`, sin cuenta. La app las pide al abrir y como mucho cada seis horas, valida con el contrato, guarda una copia y usa la de `version` mayor entre esa copia y la que trae. Sin servidor o sin señal usa la que tiene.

## Ciudades con pico y placa para motos

| Ciudad | Regla | Dígito | Horas | Fuente | Confirmado hasta |
| --- | --- | --- | --- | --- | --- |
| Medellín | L 5-8, M 1-4, X 0-2, J 3-6, V 7-9 | Primero | 05:00–20:00 | [Decreto 1490 de 2026](https://www.medellin.gov.co/es/wp-content/uploads/2022/07/Decreto-1490-de-2026.pdf) | 31 ene 2027 (revisión) |
| Pereira | L 0-1, M 2-3, X 4-5, J 6-7, V 8-9 | Primero | 06:00–20:00 | [Decreto 540 de 2024](https://www.pereira.gov.co/publicaciones/11346/pereira-retorna-al-esquema-habitual-de-pico-y-placa-tras-las-medidas-adoptadas-por-la-emergencia/) | 31 ene 2027 (revisión) |
| Dosquebradas | L 0-1, M 2-3, X 4-5, J 6-7, V 8-9 | Primero | 06:00–20:00 | [Comunicado de la Alcaldía](https://www.dosquebradas.gov.co/web/dosquebradas/ciudad/sala-de-prensa/noticias/303-vigencia-2026/10128-dosquebradas-retoma-desde-este-lunes-el-pico-y-placa-tradicional) | 31 ene 2027 (revisión) |
| Armenia | L 5-6, M 7-8, X 9-0, J 1-2, V 3-4 | Último | 07:00–19:00 | [Decreto 135 de 2026](https://www.armenia.gov.co/se-extiende-por-6-meses-medida-de-pico-y-placa-para-mitigar-impactos-de-obras-y-mejorar-la-movilidad) y [aviso del 28 dic](https://www.armenia.gov.co/este-es-el-pico-y-placa-para-el-lunes-28-de-diciembre) | 28 dic 2026 (revisión) |
| Bucaramanga | L 5-6, M 7-8, X 9-0, J 1-2, V 3-4; sábados rotan (26 dic: 1-2) | Último | 06:00–20:00; sábado 09:00–13:00 | [Resolución 854 de 2025](https://transitobucaramanga.gov.co/consulta_resoluciones_DTB/uploads/RESOLUCION-854-2025-PICOYPLACA.pdf) y [rotación](https://transitobucaramanga.gov.co/dtb/atencion-y-servicios-a-la-ciudadania/pico-y-placa) | 31 dic 2026 |
| Popayán | L 9-0, M 1-2, X 3-4, J 5-6, V 7-8 | Último | 07:00–20:00 | [Decreto 20261000000355 de 2026](https://www.popayan.gov.co/NuestraAlcaldia/Normatividad/Decreto_20261000000355_del_09_de_enero_2026.pdf) | 31 dic 2026 |
| Pasto | Rota cada semana; sábados desde el 16 ene 2027 | Último | 07:30–19:00 | [Decretos 0243 y 0247 de 2026](https://www.pasto.gov.co/index.php/decretos-2026) | 20 mar 2027 |
| Cúcuta | L 1-2, M 3-4, X 5-6, J 7-8, V 9-0 | Último | Matrícula local: 07:00–08:30, 11:30–14:30 y 17:30–19:30 en el centro. Otra: 07:00–20:00 dentro de los anillos viales | [Decreto 0212 de 2024](https://cucuta.gov.co/wp-content/uploads/2024/04/DTO.-0212-2024.pdf) | 31 ene 2027 (revisión) |

«Revisión» quiere decir que no encontramos una fecha de fin vigente y pusimos un plazo nuestro.

- **Medellín:** suspendido del 23 de diciembre al 11 de enero; vuelve el 12 con los mismos dígitos. Sale del [anuncio del alcalde en X](https://x.com/FicoGutierrez/status/2134647108175048751); no encontramos el decreto.
- **Bucaramanga:** suspendido del 28 al 31 de diciembre ([Resolución 804 de 2026](https://transitobucaramanga.gov.co/consulta_resoluciones_DTB/uploads/RESOLUCION-804-2026.pdf)). Tránsito anunció que vuelve el 12 de enero, pero no la rotación de 2027.
- **Popayán:** un [medio local](https://periodicovirtual.com/sin-pico-y-placa-en-popayan-suspenden-la-restriccion-hasta-fin-de-ano-e-inicio-del-2027/) dice que se suspendió del 23 al 31 de diciembre. Sin anuncio oficial, esos días salen «sin confirmar» para las placas del día.
- **Pereira y Dosquebradas:** la fuente oficial no dice si aplica en festivos. Los festivos que coinciden con el dígito salen «sin confirmar». En Armenia pasa igual.
- **Pasto:** el decreto habla de «vehículos automotores» y no nombra las motos, ni para incluirlas ni para exceptuarlas. Lo tratamos como que aplica.

## Prohibiciones y límites propios de motos

| Ciudad | Qué | Norma | Hasta |
| --- | --- | --- | --- |
| Pasto | Todas las motos: 24 dic 19:00 – 26 dic 04:00; 31 dic 19:00 – 2 ene 04:00; 4 ene 06:00 – 7 ene 04:00 | Decreto 0249 de 2026 | Fechas fijas |
| Pasto | Día sin carro y sin moto: 28 dic, 07:00–14:00 | Decreto 0084 de 2026 | Fecha fija |
| Pasto | Todas las motos, todos los días, 23:00–04:00 | Decreto 0184 de 2026 | Un año desde el 5 oct 2026 |
| Bucaramanga | Viernes a lunes y festivos, 00:00–04:00 | [Resolución 152 de 2026](https://transitobucaramanga.gov.co/dtb/archivos/12147) | 31 dic 2026 |
| Bucaramanga | Carrera 33, lunes a viernes, 06:00–09:00 y 17:00–20:00 | [Resolución 063 de 2026](https://transitobucaramanga.gov.co/dtb/archivos/11995) | 31 dic 2026 |
| Barranquilla | 23:00–05:00 salvo el propietario; centro, vías de Transmetro y Corredor Portuario | [Decreto 1610 de 2026](https://barranquilla.gov.co/documento/gaceta-no-1329-2/?version=1) | 31 oct 2027 |

**Parrillero** (la app lo muestra aparte):

- Pasto, Decreto 0184 de 2026: hombre mayor de 14 años prohibido todo el día en toda la ciudad; ningún acompañante en la zona central de lunes a viernes, 07:30–19:00.
- Bucaramanga, Resolución 063 de 2026: prohibido en la calle 36 entre carreras 15 y 19, lunes a viernes, 06:00–08:00 y 18:00–20:00.
- Barranquilla, Decreto 1610 de 2026: de noche, solo acompañantes inscritos.

## Ciudades donde las motos están exentas

| Ciudad | Fuente | Confirmado hasta |
| --- | --- | --- |
| Bogotá | [Decreto 003 de 2023](https://www.movilidadbogota.gov.co/abece-del-pico-y-placa-en-bogota) | 31 ene 2027 (revisión) |
| Cali | [Decreto 4112.010.20.497 de 2021](https://www.cali.gov.co/boletines/publicaciones/190703/asi-sera-la-nueva-rotacion-del-pico-y-placa-en-cali-para-el-primer-semestre-de-2026/) | 31 ene 2027 (revisión) |

## Sin confirmar

En la lista de la app, con enlace y sin regla:

- **Santa Marta:** el [Decreto 453 de 2025](https://www.santamarta.gov.co/documentos/decreto-no-453-de-29-octubre-2025) venció el 29 de octubre de 2026. No encontramos prórroga para motos.
- **Manizales:** el [Decreto 0357 de 2026](https://centrodeinformacion.manizales.gov.co/como-funciona-el-pico-y-placa-en-manizales-durante-noviembre-de-2026/) exceptuaba las motos hasta el 30 de noviembre. No encontramos el siguiente.

Fuera de la lista, porque no pudimos leer una fuente oficial vigente:

- **Cartagena:** el sitio de la Alcaldía bloquea la consulta. Terceros dicen que sí restringe motos.
- **Bello, Envigado, Itagüí, Sabaneta y el resto del Valle de Aburrá:** no pudimos leer sus decretos del segundo semestre.
- **Ibagué:** las páginas oficiales que leímos son de 2024.
- **Quibdó, Soledad, Malambo, Turbaco, Pamplona, Ocaña, Ipiales, Lorica, Villavicencio y Neiva:** solo datos de terceros.
- Restricción de parrillero en **Cúcuta** (Decreto 0211 de 2024) y en **Barranquilla** (Decreto 0049 de 2026): no leímos los decretos.

## Cómo actualizar las reglas

Hazlo **cada semestre** (última semana de enero y de julio), en diciembre por las suspensiones, y siempre antes de la fecha «confirmado hasta» más próxima. Lo primero: **Armenia (28 dic), Bucaramanga y Popayán (31 dic)**.

1. Abre la fuente oficial de cada ciudad y lee la norma. Un agregador o una noticia sirve para encontrarla, no para citarla.
2. Anota: qué motos, qué número de la placa, días, horas, zona, festivos, excepciones y vigencia.
3. Edita la ciudad en `packages/core/src/pico-y-placa/cities/`:
   - agrega un período con `cityWide(desde, hasta, weekdays(…), horas)`; no hace falta borrar el anterior;
   - mueve `confirmedUntil`. Usa `untilKind: 'norm'` si la norma da la fecha y `'review'` si el plazo es nuestro;
   - pon la fecha del día en `consultedOn` (`CONSULTED_ON` en `shared.ts` es de todas: cámbiala solo si las revisaste todas);
   - una suspensión oficial es una `exception` con `effect: 'free'`; un rumor o solo prensa, `'unconfirmed'`;
   - una prohibición de fechas exactas va en `bans`; un límite que se repite, en `notices`.
4. Sube `version` (`AAAAMMDDnn`) y `updatedOn` en `rules.ts`. Sin versión mayor, la app no toma el cambio.
5. Actualiza este documento y las pruebas de `status.test.ts` con un día real de la nueva regla.
6. Corre `bun run test` en `packages/core`. `rules.test.ts` revisa fechas, horas, fuentes y que cada semana cubra los diez dígitos.
7. Despliega el servidor: las apps instaladas reciben las reglas sin versión nueva. Sin servidor público, llegan con la siguiente versión de la app.

Nunca quites una ciudad que alguien pudo elegir: deja que venza y saldrá «sin confirmar».

Si una regla no cabe en el formato, no lo cambies en `/api/pico-y-placa`: las apps viejas rechazarían la respuesta entera y seguirían con su copia. Publica ahí esa ciudad con `confirmedUntil` vencido y crea otra ruta para el formato nuevo.
