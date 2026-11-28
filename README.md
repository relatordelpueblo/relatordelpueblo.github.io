# Relator del Pueblo (RDP)

Mirá el partido en la tele y escuchá **el relato que vos quieras** (radio partidaria,
periodista, canal de YouTube) **sincronizado con la imagen**.

Una IA escucha unos segundos de la tele, busca esa misma jugada en el relato elegido
(por los nombres de los jugadores y lo que dicen los relatores) y ajusta el
retraso para que el "¡GOOOL!" llegue justo con la imagen.

- **Gratis y libre** (licencia GPL-3.0). Cualquiera puede usarla, copiarla y mejorarla.
- **Sin servidores.** La IA (Whisper) corre dentro del navegador de cada usuario.
  Nada se graba ni se envía a ningún lado (los últimos minutos de la radio quedan solo en la
  memoria del dispositivo mientras la escuchás).
- **Recuerda los retrasos** de cada relato en cada dispositivo, así cada vez hay que ajustar menos.

## Cómo se usa

1. Elegí tu equipo y el relato que querés escuchar.
2. Indicá cómo ves el partido (cable, satelital, streaming…).
3. Poné play al relato y, con la tele con volumen, tocá **SINCRONIZAR**.
   - **Radios:** no hay que hacer nada más. Mientras la radio suena, la app recuerda sus últimos
     dos minutos y medio (leídos directo de internet, limpios). Al sincronizar, la radio se calla
     sola, el micrófono escucha la tele unos 20 segundos y la IA busca esa jugada en lo que guardó.
   - **YouTube** (no deja leer su audio): la app te guía en 3 pasos (escuchar la tele, silenciarla
     para escuchar el relato por el parlante y, si hace falta, volver a subirla).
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
| `motor.js` | Compara las dos transcripciones y calcula el retraso |
| `ia-worker.js` | Corre Whisper (reconocimiento de voz) en el navegador |
| `sync.js` | Micrófono, reproductores (YouTube y radio), asistente de 3 pasos y memoria de retrasos |
| `prueba.html` + `pruebas/` | Prueba la IA con dos grabaciones (`tv.wav` y `relato.wav`), sin micrófono |
| `planteles.json` | Planteles de los clubes y formaciones del día. **Se actualiza solo** cada media hora |
| `herramientas/planteles.mjs` + `.github/workflows/planteles.yml` | La tarea que arma `planteles.json` con la información pública de ESPN. La ejecuta GitHub gratis; los celulares no se conectan a ESPN |

### Cómo usa la app los planteles

La IA a veces escribe mal los apellidos ("Mancusso", "Piobi"). Con la lista de jugadores del partido,
la app los reconoce igual y busca **cadenas de jugadores**: los mismos nombres en el mismo orden en la
tele y en el relato ("Piovi → Burgos → Mancuso"). Tres jugadores encadenados con el mismo desfase dan
100 % de coincidencia; dos, 66 % (y necesitan alguna otra palabra que lo confirme); uno solo no alcanza.
Los nombres de los equipos se ignoran: los dos relatores los dicen todo el tiempo.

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
