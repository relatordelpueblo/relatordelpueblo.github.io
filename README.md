# Relator del Pueblo (RDP)

Mirá el partido en la tele y escuchá **el relato que vos quieras** (radio partidaria,
periodista, canal de YouTube) **sincronizado con la imagen**.

Una IA escucha unos segundos de la tele y del relato, reconoce a qué jugadores nombran y los ubica
en la lista de jugadas del partido que publica ESPN (cada pase, con el jugador y la hora exacta).
Así sabe cuánto atrasada viene la tele y cuánto el relato, y ajusta el retraso para que el
"¡GOOOL!" llegue justo con la imagen.

- **Gratis y libre** (licencia GPL-3.0). Cualquiera puede usarla, copiarla y mejorarla.
- **Sin servidores.** La IA (Whisper) corre dentro del navegador de cada usuario.
  Nada se graba ni se envía a ningún lado (los últimos minutos de la radio quedan solo en la
  memoria del dispositivo mientras la escuchás). Al sincronizar durante un partido, el dispositivo
  le pide a ESPN la lista pública de jugadas de ese partido; no se manda ningún dato del usuario.
- **Recuerda los retrasos** de cada relato en cada dispositivo, así cada vez hay que ajustar menos.

## Cómo se usa

1. Elegí tu equipo y el relato que querés escuchar.
2. Indicá cómo ves el partido (cable, satelital, streaming…).
3. Poné play al relato y, con la tele con volumen, tocá **SINCRONIZAR**.
   - **Radios:** no hay que hacer nada más. Mientras la radio suena, la app recuerda sus últimos
     cinco minutos (leídos directo de internet, limpios) y, durante el partido, la va ubicando sola en
     las jugadas. Al sincronizar, la radio se calla mientras el micrófono escucha la tele (hasta 2
     minutos) y se ajusta sola.
   - **La app recuerda el atraso de tu tele** (por forma de verla: cable, streaming, satelital y canal).
     Si ya lo midió durante el partido, la próxima radio que elijas se sincroniza sola, sin micrófono.
   - **YouTube** (el navegador no deja leer su audio): la app escucha la tele con el relato en silencio y
     después te pide silenciar la tele para escuchar el relato por el parlante del celu (sin auriculares)
     uno o dos minutos. Si ya conocía el atraso de tu tele, solo hace lo segundo. Si el relator ve el
     partido con más demora que vos, la app te lo dice (un vivo no se puede adelantar).
   - Si ESPN no tiene las jugadas de ese partido (o es el entretiempo), la IA compara directamente
     la tele con el relato.
4. Silenciá la tele y disfrutá. Si queda un poquito corrido, usá las teclas ◀◀ / ▶▶ que aparecen
   después de sincronizar (medio segundo por toque).

**Importante:** durante la sincronización no uses auriculares. Si el relato va *atrasado* respecto
de la tele (pasa con algunos streamers que relatan mirando la tele), la app te va a pedir que pauses
la tele unos segundos.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | La pantalla de la app |
| `logo.svg` | El logo: micrófono antiguo celeste y blanco con RDP en dorado |
| `relatos.js` | **La lista de equipos y relatos.** Es lo que más se actualiza; no hace falta saber programar para editarla |
| `motor.js` | Ubica cada transcripción en las jugadas de ESPN (o compara las dos) y calcula el retraso |
| `ia-worker.js` | Corre Whisper (reconocimiento de voz) en el navegador |
| `sync.js` | Micrófono, reproductores (YouTube y radio), asistente de 3 pasos y memoria de retrasos |
| `prueba.html` + `pruebas/` | Prueba la IA con dos grabaciones (`tv.wav` y `relato.wav`), sin micrófono |
| `planteles.json` | Planteles de los clubes y formaciones del día. **Se actualiza solo** cada media hora |
| `herramientas/planteles.mjs` + `.github/workflows/planteles.yml` | La tarea que arma `planteles.json` con la información pública de ESPN. La ejecuta GitHub gratis |

### Cómo usa la app los planteles y las jugadas de ESPN

La IA a veces escribe mal los apellidos ("Mancusso", "Piobi"). Con la lista de jugadores del partido,
la app los reconoce igual.

Durante el partido, ESPN publica cada jugada (pases, laterales, faltas, remates) con el jugador y la
hora real exacta, alrededor de un minuto después. La app busca la **cadena de jugadores** que nombró
cada relator ("Blanco → Paredes → Villa") en esa lista: la tele y la radio se ubican cada una por su
lado, así no importa que sean dos relatores que dicen cosas distintas. En pruebas con una radio real,
el error mediano fue de medio segundo.

Si no hay jugadas de ESPN, la app compara la tele con el relato directamente: los mismos nombres en el
mismo orden en los dos. Los nombres de los equipos se ignoran: los relatores los dicen todo el tiempo.

## Probarlo en tu computadora

Necesita un servidor web local (el micrófono y la IA no funcionan abriendo el archivo directo). Por ejemplo, con Node.js instalado:

```
npx serve .
```

y abrí la dirección que muestra. Para publicarlo gratis, se puede usar **GitHub Pages**.

## Cómo colaborar

- **Sumar o corregir un relato:** editá `relatos.js` y proponé el cambio.
- **Mejorar la IA:** grabá un minuto de la tele y el mismo minuto de un relato de un partido real,
  ponelos como `pruebas/tv.wav` y `pruebas/relato.wav`, y usá `prueba.html` para medir si tu cambio mejora el resultado.

## Créditos

- Reconocimiento de voz: [Whisper](https://github.com/openai/whisper) (MIT) mediante
  [Transformers.js](https://github.com/huggingface/transformers.js) (Apache-2.0) y ONNX Runtime (MIT).
  Vienen incluidos en la carpeta `ia/` (ver `ia/LICENCIAS.md`), así la app no depende de otros sitios.
- Tipografías: Barlow, Barlow Condensed y DotGothic16 (SIL Open Font License), incluidas en `fuentes/`.
- Los relatos pertenecen a sus emisoras y canales. Relator del Pueblo no retransmite ni guarda audio:
  solo reproduce los streams públicos que el usuario elige.
