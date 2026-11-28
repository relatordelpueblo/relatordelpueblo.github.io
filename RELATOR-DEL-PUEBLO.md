# Relator del Pueblo (RDP)

> **Juega el amor de tu vida. El relato lo elegís vos.**

Documento completo del proyecto: qué es, cómo funciona, todas las decisiones de diseño tomadas hasta ahora y el código fuente completo de cada archivo de la app, tal como está.

---

## Índice

1. [La idea](#1-la-idea)
2. [Principios del proyecto](#2-principios-del-proyecto)
3. [Cómo se usa (recorrido del usuario)](#3-cómo-se-usa-recorrido-del-usuario)
4. [Cómo funciona la sincronización con IA](#4-cómo-funciona-la-sincronización-con-ia)
5. [Memoria de retrasos](#5-memoria-de-retrasos)
6. [Estructura de pantallas y navegación](#6-estructura-de-pantallas-y-navegación)
7. [Sistema visual (decisiones estéticas)](#7-sistema-visual-decisiones-estéticas)
8. [Relatos cargados](#8-relatos-cargados)
9. [Archivos del proyecto](#9-archivos-del-proyecto)
10. [Cómo probarla y publicarla](#10-cómo-probarla-y-publicarla)
11. [Privacidad al publicar en GitHub](#11-privacidad-al-publicar-en-github)
12. [Qué quedó descartado (y por qué)](#12-qué-quedó-descartado-y-por-qué)
13. [Pendientes y limitaciones conocidas](#13-pendientes-y-limitaciones-conocidas)
14. [Código fuente completo](#14-código-fuente-completo)

---

## 1. La idea

Los partidos del fútbol argentino se transmiten legalmente por TNT Sports y ESPN Premium (y TyC Sports / Disney+ para Copa Argentina y Libertadores), con relatores fijos. Mucha gente prefiere escuchar a los relatores partidarios de su club o a otros relatores, que transmiten **gratis** por radio o YouTube.

El problema: la radio o el stream casi nunca va al mismo tiempo que la imagen de la tele (la señal de TV en el hogar suele tener mucho retraso, y los streams también). **Relator del Pueblo** escucha unos segundos de la tele y del relato elegido, reconoce las mismas jugadas con una IA de reconocimiento de voz y retrasa el relato lo justo para que el "¡GOOOL!" llegue con la imagen.

---

## 2. Principios del proyecto

- **Libre y gratuita.** Licencia **GPL-3.0**: cualquiera puede usarla, copiarla y mejorarla, y las versiones modificadas también tienen que ser libres. Sin fines de lucro, sin publicidad.
- **Sin servidores.** Es una página web (instalable en el celular). La IA (Whisper) corre **dentro del navegador** de cada usuario. Nada se graba ni se envía a ningún lado. No hay nada que mantener ni pagar.
- **Privacidad primero** (revisado el 27/11/2026):
  - **Micrófono:** se abre solo al tocar SINCRONIZAR y se cierra apenas termina (bien, mal o cancelada). El audio vive solo en la memoria del navegador, se transcribe en el mismo dispositivo y se descarta; nunca se guarda ni se envía.
  - **Lo único que se guarda** (en el dispositivo): el retraso de cada relato (segundos, cantidad de veces, fecha), cómo ves el partido, el canal, los links pegados y los relatos propios. Nada de audio ni de texto.
  - **Conexiones a terceros, solo las necesarias:**
    - Las tipografías vienen incluidas en la app (`fuentes/`, licencia OFL), no se piden a Google.
    - La IA (librería, motor y modelo) viene **incluida en la app** (`ia/`): no se conecta a Hugging Face ni a jsDelivr.
    - YouTube se carga desde **youtube-nocookie.com** (la versión sin cookies de seguimiento) y solo al elegir un relato de YouTube.
    - Las radios se escuchan directo desde su servidor.
  - **Links:** solo se aceptan links `https`. Todo texto que viene de afuera (nombres de relatos propios, palabras transcriptas, errores) se escapa antes de mostrarse.
  - Ningún archivo publicado contiene datos del creador.
- **Mantenimiento mínimo.** Lo único que se actualiza seguido es la lista de relatos (`relatos.js`), que se edita sin saber programar.
- **Publicación prevista:** GitHub Pages (gratis), con una cuenta separada del creador (ver sección 11).

---

## 3. Cómo se usa (recorrido del usuario)

Todo pasa en **una sola pantalla que se va desplegando hacia abajo**; nunca se gira de costado.

1. **Bienvenida.** Arriba, fijo, el logo (micrófono RDP), la consigna *"Girá el dial o tocá la lupa para elegir tu equipo."* y el dial de la radio con los 30 escudos. Debajo, el hincha grande en celeste y blanco con "¡VAMOS!" y la frase *"Juega el amor de tu vida. El relato lo elegís vos."*.
2. **Elegir equipo.** Girando el dial (el escudo que queda bajo la aguja se elige) o tocando la **lupa** y escribiendo el nombre. Al mismo tiempo, en medio segundo: los relatos del equipo **se despliegan hacia abajo**, el hincha **se achica y cambia a los colores del club por fundido**, y la frase de bienvenida se pliega.
3. **Elegir relato.** Aparece el nombre del club con su banderita flameando, la consigna *"Elegí quién te cuenta el partido."* y la lista de relatos. También se puede **agregar un relato propio** (radio o YouTube), que se guarda solo en ese dispositivo y se puede quitar. Al cambiar de equipo, la lista cambia y **la altura se acomoda suave** (si hay menos radios, el hincha sube suave a su lugar).
4. **Escuchar y sincronizar.** Al tocar un relato, **debajo de toda la lista** (la lista y el dial lateral no se mueven) se despliega:
   - El **reproductor**: video de YouTube o, para radios, una **Spika chica** (ver 7.12).
   - **"¿Cómo ves el partido?"** → Cable / Streaming / Satelital. Al elegir uno se despliegan los canales: **TNT Sports, ESPN Premium, TyC Sports, Disney+**. Al elegir el canal se despliega el botón **SINCRONIZAR**.
   - Texto de memoria ("Recordado para este relato: …").
   - Tocar el mismo relato lo cierra; tocar otro lo cambia (con la altura acomodándose suave).
5. **El hincha chico** queda siempre abajo de todo y cambia según el momento (¡VAMOS!, OÍDO, SHHH, UFFF, GOOOL), por fundido.
6. **Si al relato le falta el link**, aparece una hoja para pegarlo; la app lo recuerda. Avisa si se pega un link de canal de YouTube (hace falta el del vivo) o un link `http` (el navegador no lo deja sonar).
7. **Sincronización en 3 pasos** (ver sección 4). Al terminar: el hincha crece festejando **GOOOL**, aparece *"¡Sincronizado!"* pintado con la bandera del club, y recién ahí se despliega el **ajuste fino** (casetera con ◀◀ / ▶▶, ver 7.11).
8. **Volver:** tocar el **micrófono del banner** vuelve a la bienvenida (todo se pliega y el hincha vuelve a ser grande y celeste y blanco). Girar el dial a otro equipo cambia directamente de equipo.
9. **Pie:** "RELATOR DEL PUEBLO" con una pelotita; al tocarlo se despliega un texto sobre la app (ver 7.13).

---

## 4. Cómo funciona la sincronización con IA

**Reconocimiento de voz:** Whisper (modelo `onnx-community/whisper-base_timestamped`, cuantizado, ~76 MB que se descargan **una sola vez** y quedan guardados), mediante Transformers.js 3.8.1, corriendo en un *worker* del navegador. Todo viene incluido en la carpeta `ia/` de la app (unos 100 MB entre modelo y motor); la primera vez se descarga desde la misma app y queda guardado en el dispositivo (caché `rdp-ia-v1`). El modelo más grande (decoder, 53,7 MB) está partido en 3 pedazos de 17,9 MB porque GitHub, desde la web, acepta archivos de hasta 25 MB; la app los une al descargarlos (verificado: unidos son idénticos al original). Devuelve cada palabra con su tiempo exacto. Idioma: español.

**Los 3 pasos** (con el micrófono del celular, **sin auriculares**):

| Paso | Qué hace el usuario | Qué hace la app | Hincha chico |
|---|---|---|---|
| 1 · Tele | Sube el volumen de la tele | Pausa el relato y graba 20 s de la tele | OÍDO |
| 2 · Relato | Silencia la tele | Reproduce el relato por el parlante desde donde quedó y lo graba 20 s | SHHH |
| (compara) | — | Whisper transcribe ambos y compara | SHHH |
| 3 · Comparar (si hace falta) | Vuelve a subir la tele | Graba la tele de a 10 s (hasta 60 s) y compara cada vez | UFFF |
| ¡Listo! | Silencia la tele | Mueve el relato al punto exacto | GOOOL (crece) |

**El motor de comparación (`motor.js`):** cada palabra de la tele tiene la hora del reloj del dispositivo (T) y cada palabra del relato la posición del reproductor (P). Busca el valor **X = T − P** en el que más palabras coinciden y después pone el relato en la posición *(ahora − X)*.

- Ignora palabras comunes ("pelota", "pase", "centro", etc.) y frases que Whisper "inventa" con el ruido ("subtítulos", "suscribite", "súper índice"…).
- **Pesan más:** nombres propios (jugadores), palabras poco frecuentes y **secuencias** de palabras que coinciden en el mismo orden.
- Tolera pequeñas diferencias de transcripción en nombres largos ("Colidio" / "colirio").
- Cada par de palabras "vota" por su X; gana el X más votado. Confianza alta = 3 o más palabras distintas y un ganador claro.

**Mover el relato:** si el reproductor permite saltar (YouTube con DVR, radios con buffer), salta; si no, pausa el tiempo necesario. Para adelantar una radio sin salto posible, si hay audio ya descargado por delante lo recupera sonando un momento a ×1,5. **Si el relato va atrasado respecto de la tele y no hay audio por delante, no se puede adelantar:** la app avisa *"pausá la tele X segundos"*. Las radios en formato HLS (`.m3u8`, como El Destape y Cadena Uno) no dejan adelantar nada.

**Probado:** con dos relatos de prueba en voz sintética (mismo partido, 7,3 s de desfase y ruido de fondo), la IA encontró el desfase con **0,3 s de error** y confianza alta. El recorrido completo del asistente se probó con audio en lugar de micrófono. **Falta probarlo con micrófono real durante un partido.**

**Barra de progreso:** una sola barra para todo el proceso, que **nunca retrocede** y se llena **de corrido hacia la derecha**: paso 1 → 35 %, paso 2 → 70 %, la IA comparando avanza despacio hasta 85 %, paso 3 → 98 %, y se completa justo antes del ¡GOOOL!

---

## 5. Memoria de retrasos

- Se guarda **en el dispositivo** (localStorage), por combinación de **cómo ves el partido + canal + relato** (ej.: *Streaming + ESPN Premium + Radio Del Plata*). Cada relato se identifica por su **nombre** (no por su posición en la lista), así que sumar o sacar relatos no desordena lo guardado.
- También se recuerda cómo ves el partido y el canal, así que quien vuelve ve esas opciones ya elegidas.
- La próxima vez que elegís ese relato, **el retraso se aplica apenas empieza a sonar**, y la IA usa ese valor como pista.
- Cada sincronización nueva promedia con lo recordado; los botones de ajuste fino también actualizan la memoria.
- Compartir retrasos entre usuarios quedó para el futuro (requiere un servidor).

---

## 6. Estructura de pantallas y navegación

- **Banner fijo** arriba: logo (botón para volver al inicio) + consigna + dial con lupa. **Nunca se mueve.**
- Debajo, **una sola pantalla con scroll vertical**, en este orden: bloque del equipo (título, lista de relatos, lo desplegado del relato elegido, "+ Agregar un relato") → hincha → frase de bienvenida (solo sin equipo) → pie.
- **Todo cambio es suave, nunca por corte:**
  - Lo que aparece se **despliega** desde altura 0; lo que se va se **pliega** con la animación inversa.
  - Cuando cambia el contenido (otro equipo, otro relato, cerrar un relato) la altura se anima de la vieja a la nueva, y el scroll acompaña.
  - Al abrir algo, la pantalla **se desliza sola** hasta mostrarlo.
  - El dibujo del hincha cambia por **fundido** (el viejo se desvanece mientras aparece el nuevo).
- Espaciado: 24 px entre el final de la lista (dial lateral) y el reproductor.

---

## 7. Sistema visual (decisiones estéticas)

La estética combina tres ideas: **la cancha** (el fondo), **la Spika** (la radio portátil de la tribuna, como selector) y **el afiche ¡GOL!** (impresión a dos tintas), en versión plana y sobria. Se descartó explícitamente la "estética IA" (neón, degradados brillantes, bordes muy redondeados).

### 7.1 Fondo y marco
- **Césped cortado** en franjas horizontales: `#2f5d3a` / `#2a5434`, de 70 px.
- **Línea de cal** como marco: borde de 2 px `rgba(242,244,238,.5)` con esquinas redondeadas, a 8 px del borde.
- Blanco tiza para textos sobre césped: `#f2f4ee`.

### 7.2 Logo
- **Micrófono antiguo de radio** (cabeza ovalada en horquilla con perillas, pie y base), dibujo plano, **no realista**.
- La cabeza lleva **franjas celeste-blanca-celeste** (`#74acdf` / blanco) y la rejilla en líneas finas sobre las franjas celestes.
- En la franja blanca, las letras **RDP** en **dorado oscuro `#c48a00`** (referencia al sol de la bandera), **rectas (sin cursiva)**, en Barlow Condensed 800.
- Contorno azul oscuro `#1b2a41` y sombra corrida (como segunda tinta).
- **Sin ondas de sonido y sin el texto "Relator del Pueblo"** al lado.
- Es también el ícono de la pestaña. Tocarlo vuelve a la bienvenida.

### 7.3 Tipografías
- **Títulos:** Barlow Condensed (600–800), **sin cursivas en ningún lugar de la app**.
- **Textos chicos:** **DotGothic16** (letra de puntitos, tipo tablero de estadio): números del dial, "AM · FM · YT", "Relato: nombre", medio de cada relato, "¿Cómo ves el partido?", las opciones de canal, memoria, pie, pasos de la sincronización.
- **Texto común** (explicaciones largas): Barlow.

### 7.4 El dial (selector de equipos)
- Frente beige `#efe5cf`, marco marrón `#5a3e2b` de 6 px, sombra inferior.
- **Una sola hilera** de los 30 escudos que se desliza bajo una **aguja naranja fija** `#c8682d` en el centro, como sintonizar. Cada escudo con su "frecuencia" arriba (530, 567, 604…).
- Arriba del dial, la consigna *"Girá el dial o tocá la lupa para elegir tu equipo."*. Al abrir no elige nada hasta que el usuario lo mueve. Tocar un escudo lo centra y lo elige.
- **Lupa** a la derecha (tecla beige con relieve): buscar tipeando, sin importar tildes; ordena primero los que empiezan con lo tipeado y los que tienen relatos.
- Los equipos **sin relatos** se ven apenas tenues (opacidad .72) pero con sus colores.

### 7.5 Escudos (genéricos, no los oficiales)
- Los escudos oficiales son marcas registradas: se dibujan **siluetas aproximadas con los colores del club**, sin letras ni detalles.
- Siluetas, según la imagen de referencia de la Liga 2026:

| Silueta | Equipos |
|---|---|
| Círculo | Argentinos, Belgrano, Gimnasia (LP), Independiente Rivadavia, Lanús, Rosario Central, San Lorenzo |
| Escudo de esquinas redondeadas y base en U | Boca |
| Cuadrado redondeado | Estudiantes (RC) |
| Globo | Huracán (globo rojo) |
| Borde superior en arco | Barracas Central |
| Tres picos arriba | Independiente |
| Punta arriba y abajo (clásico) | Central Córdoba |
| Escudo redondeado | River, Aldosivi |
| Ancho con base redonda | Defensa y Justicia |
| Borde recto y punta abajo | Atlético Tucumán, Banfield, Riestra, Estudiantes (LP), Gimnasia (Mendoza), Instituto, Newell's, Platense, Racing, Sarmiento, Talleres, Tigre, Unión, Vélez |

- Diseños de relleno: bastones, franja horizontal, banda diagonal, mitades, liso, círculo, V.

### 7.6 Banderitas
- Al lado del nombre del club, **centrada a la altura media del texto**, **sin mástil**.
- **Flamea**: bordes ondulados (2,2 ondas, más marcadas hacia la punta), franjas que siguen la onda y luces/sombras en los pliegues.
- **Respeta la bandera, no la camiseta:** franjas **horizontales**, con el **color de base afuera** (ej.: River **blanco-rojo-blanco**). Cargadas a mano: Boca y Rosario Central (azul-amarillo-azul), San Lorenzo (azul-grana-azul), Newell's (rojo/negro), Defensa (amarillo-verde-amarillo), Aldosivi (verde-amarillo-verde). El resto sigue la regla *color base – segundo color – color base* y **no está verificado** contra las banderas reales.

### 7.7 El hincha (estilo "Afiche ¡GOL!")
- Figura plana tipo afiche risográfico: el hincha salta con los brazos arriba y **la radio en alto**, gorrito de lana con pompón.
- **Dos tintas del club:** la figura en la tinta 1 y una **sombra corrida** en la tinta 2. Camiseta con el diseño del club y gorrito a rayas.
- La radio tiene **solo cuatro líneas crema** (una gruesa = dial, tres finas = parlante). Nada más cargado.
- **Directamente sobre el césped**, sin papel ni cinta.
- Detrás, un **reflector**: luz cálida radial (como una torre de iluminación).
- Detrás de la figura, la palabra del momento (**¡VAMOS!**, OÍDO, SHHH, UFFF, GOOOL) en letra condensada, **rellena con una red de arco** (malla en rombos con nudos), **discreta**: hilos de 0,9, nudos chicos, 60 % de opacidad.
- **Bienvenida (sin equipo): "Bandera con sol"** → figura celeste con sombra blanca, camiseta con la bandera (celeste-blanca-celeste) y un **solcito dorado**, gorrito celeste y blanco. (Se descartaron los bastones celestes y blancos porque se confundían con Racing / Atlético Tucumán.)
- En la bienvenida es **grande**; al elegir equipo **se achica** y queda siempre **chico abajo de todo**, completo dentro de su espacio (no se superpone con botones), y **crece un poco al festejar el GOOOL**. Todo cambio de colores o de palabra es por **fundido**.
- **River:** muñeco **blanco** con sombra roja (excepción cargada a mano en `FIGURA`); en muñecos claros las rayitas de la radio van del color de la sombra y la camiseta va **sin borde**.
- Se probó reemplazar "¡VAMOS!" por un lema de cada club ("El más grande, lejos", "La mitad más uno", "Rey de copas"…): quedó en pausa porque con frases largas el muñeco tapa palabras. El código ya reparte frases largas en 2 o 3 renglones (lista `LEMAS`, vacía por ahora).

### 7.8 Tintas de cada club y sombras legibles
- **Tinta 1 / tinta 2** salen de los colores del club; si uno es blanco se reemplaza (negro o naranja) para que se pueda imprimir sobre el césped.
- **Color de las sombras y contornos** (regla automática para que siempre se lea): si el club tiene blanco, o si las dos tintas se confunden entre sí o con el pasto → **blanco puro** (o **negro** si la letra es clara, como celeste o amarillo); si la letra es oscura y el segundo color no la despega → blanco; si no, el segundo color del club (ej.: Boca y Rosario con amarillo).

### 7.9 Lista de relatos
- Escala de dial **vertical, continua, a la izquierda**, de punta a punta de la lista.
- **Nombre del programa** en grande, mayúsculas condensadas, **alineado a la izquierda, en una sola línea** (se achica lo justo si es largo). Los no elegidos van **solo contorneados** en tiza.
- Debajo, pegadito: **"Relato: nombre"** y al lado el **medio** (YOUTUBE, AM 1030, FM 107.5…).
- El elegido: impreso con la tinta del club y **contorno fino del color complementario** (sin sombra), el medio en naranja claro, y una **aguja chica** con el mismo contorno que **se desliza** por la escala hasta el relato tocado (con un leve rebote).

### 7.10 Título del club
- Nombre del club en mayúsculas condensadas, **sombra negra**, banderita al lado.

### 7.11 Botones, hojas y barra
- **Teclas de radio:** las opciones de cómo ves el partido, los canales y SINCRONIZAR tienen el mismo estilo que la **lupa** del dial: fondo beige `#b9ab8f`, borde oscuro, esquinas apenas redondeadas y sombra interna abajo. La elegida queda **hundida** (más clara `#efe5cf`, sombra arriba).
- **Cable / Streaming / Satelital** llevan un dibujito de línea a la izquierda: **conector coaxial**, **decodificador tipo Flow** con señal y **antena satelital tipo DirecTV**.
- **Canales:** un **círculo del color exacto del logo** a la izquierda del nombre: TNT Sports `#ff23ff`, ESPN Premium `#fa071d`, TyC Sports `#081259`, Disney+ con el degradé de su logo (`#001d2b` → `#1bb4ba`, más claro abajo a la izquierda). No se usan los logos (son marcas registradas; ver sección 12).
- **Orden de aparición:** primero "¿Cómo ves el partido?"; al elegir se despliega "¿En qué canal?"; al elegir canal se despliega SINCRONIZAR.
- **"¡Sincronizado!"** sin sombra, con las letras **pintadas con la bandera del club** (franjas repartidas exactamente sobre la altura de las mayúsculas; verticales en Rosario Central).
- **Ajuste fino (casetera):** solo aparece **después de sincronizar**. Panel con el marco de la Spika: tecla **◀◀ "Atrasar relato"**, tecla **▶▶ "Adelantar relato"** (medio segundo cada toque, los toques seguidos se suman) y en el medio un **contador de cinta** (pantalla oscura) con el ajuste total, ej. "−1,0 s". Con la radio parada avisa "Primero poné play al relato".
- **Hojas de papel** (`#f4efe3`, tinta `#1d1d1b`) para el asistente, pegar links y agregar relatos. Pasos 1·2·3 como tablero: hecho en negro, activo con la tinta del club.
- **Barra de carga:** fila de **pelotas de fútbol con geometría real** (12 gajos negros de cinco lados y 20 blancos de seis, en perspectiva, con luz y sombra), **sin recuadro**; las que faltan se ven muy tenues y la barra se llena de corrido.

### 7.12 Reproductor de radio (Spika chica)
- Mismo marco que el dial (frente crema, marco marrón de 6 px). Sin el reproductor del navegador ni fondo negro.
- Arriba, a todo el ancho: **nombre del programa** (mayúsculas, negrita) **· relator**, separado por una línea punteada.
- Debajo: **tecla de play/pausa** (estilo lupa, hundida mientras suena), **luz y estado** en letra de puntitos ("Tocá para escuchar", "Sintonizando…" naranja titilando, "En vivo" roja, "En pausa", "Reconectando…", "Sin señal"), la **frecuencia** en naranja y un **vúmetro** de barritas que se mueve mientras suena (es animación, no sigue el volumen real).
- Si el stream se corta, **reconecta solo** hasta 2 veces antes de avisar.
- **Pantalla bloqueada:** la radio sigue sonando con la pantalla apagada. El celular muestra en la pantalla bloqueada el programa, el relator y la frecuencia, el ícono (`icono-512.png`: el micrófono sobre césped) y play/pausa. Así el sistema la trata como música y es menos probable que la corte.
- YouTube conserva su reproductor (el negro es el video). **YouTube se pausa si se apaga la pantalla** (escuchar con la pantalla apagada es función de YouTube Premium), así que mientras suena un relato de YouTube la app le pide al celular que **no apague la pantalla**. Lo mismo durante los 3 pasos de la sincronización.

### 7.13 Pie ("RELATOR DEL PUEBLO")
- Lleva una **pelotita** (la misma de la barra de carga) que **gira media vuelta** al abrir y al cerrar.
- Al tocarlo se despliega el texto (y la pantalla baja sola hasta mostrarlo); al cerrarlo se pliega con la animación inversa:
  > Relator del Pueblo es un proyecto personal, hecho por una sola persona con la ayuda de Claude Code, una herramienta de inteligencia artificial. Es libre, gratuito y de código abierto: cualquiera puede usarlo, revisarlo y mejorarlo. No usa servidores propios ni pide cuentas. Todo pasa en tu teléfono o computadora: el micrófono se usa solo mientras sincronizás, lo que escucha se procesa ahí mismo y se descarta, nunca se guarda ni se envía a ningún lado. Tus preferencias quedan guardadas solo en tu dispositivo. La inteligencia artificial viene incluida en la app: la primera vez que sincronizás se descarga desde acá mismo (unos 100 MB, conviene usar wifi) y queda guardada en tu dispositivo. Los relatos llegan directo desde cada radio o desde YouTube. La app no está afiliada a ningún club, radio ni canal de televisión.

### 7.14 Paleta de referencia

| Uso | Color |
|---|---|
| Césped | `#2f5d3a` / `#2a5434` |
| Tiza | `#f2f4ee` |
| Papel | `#f4efe3` |
| Tinta | `#1d1d1b` |
| Dial | `#efe5cf` |
| Marco del dial | `#5a3e2b` |
| Aguja / naranja | `#c8682d` |
| Celeste | `#74acdf` |
| Dorado (sol / RDP) | `#c48a00` |
| Azul del logo | `#1b2a41` |

---

## 8. Relatos cargados

Links buscados y probados el 27/11/2026: los de **YouTube** se cargan con el **ID del canal** (la app abre sola el vivo del día); los de **radio** son streams directos `https`, probados en el navegador (cargan audio y no son mensajes grabados). "Verificar" = suena, pero conviene escucharlo para confirmar la emisora.

| Club | Relato | Relator | Medio | Link |
|---|---|---|---|---|
| Boca | Radio Del Plata | Daniel Mollo | AM 1030 | ✔ stream |
| Boca | Planeta Boca Juniors | Luciano Cofano | YouTube | ✔ canal |
| River | El Destape Radio | Lito Costa Febre | AM 1070 | ✔ stream HLS (confirmado escuchando) |
| River | Costa Febre Monumental | Lito Costa Febre | YouTube | ✔ canal |
| River | La Página Millonaria | Renzo Pantich | YouTube | ✔ canal |
| Racing | Racing 24 Radio Online | Ramiro Gregorio | Radio online | ✔ stream (verificar) |
| Racing | Esperanza Racinguista | — | YouTube | ✔ canal |
| Racing | Racing Sport | — | FM 100.5 / AM 1380 | ✘ no encontrado |
| Independiente | Muy Independiente | — | YouTube | ✔ canal |
| Independiente | Fútbol al Rojo Vivo | — | YouTube | ✔ canal |
| San Lorenzo | Equipo Desafío Radio | Maxi Berardo | YouTube | ✔ canal ("reacciones en vivo") |
| San Lorenzo | A todo San Lorenzo | — | FM 87.9 / AM 1490 | ✘ no encontrado |
| Vélez | El Show de Vélez | — | YouTube | ✔ canal |
| Vélez | Vélez Digital | — | YouTube | ✔ canal |
| Vélez | Vélez 670 | — | AM 670 | ✘ no encontrado |
| Gimnasia (LP) | Radio Revolución | Alberto Raimundi | FM 98.9 | ✔ stream |
| Gimnasia (LP) | La Última Jugada | Claudio Cardoso | Keops FM 90.1 | ✔ stream |
| Rosario Central | Estadio 3 (Cadena 3 Rosario) | Emmanuel "Gato" Greco | FM 100.1 | ✔ stream |
| Rosario Central | Radio 2 Rosario | — | AM 1230 | ✔ stream |
| Rosario Central | Radio Nacional Rosario | — | AM 1300 | ✔ stream (verificar) |
| Instituto | La Cadena del Gol (Cadena 3) | — | Radio | ✔ stream |
| Instituto | Sucesos | — | FM 104.7 | ✔ stream (verificar) |
| Platense | Deportense | Jhonatan Sluzker | AM 680 | ✘ no encontrado |
| Platense | Platense de Primera | Alejandro Rodríguez | AM 1240 | ✔ stream HLS con video (gasta muchos datos; verificar) |
| Platense | Platense a lo Ancho | — | Web | ✘ no encontrado |

- Para los que no tienen link, la app pide pegarlo y lo recuerda.
- **Sacados por no transmitir partidos:** Boca de Selección y El Show de Boca (sin vivos hace 3–4 años), San Lorenzo Primero (2 años), La Visera (solo programas). **Más Radio 107.5** ya no existe: Costa Febre relata a River por El Destape (según La Nación, enero 2026).
- Platense: medios del **listado oficial del club** (cap.org.ar/medios-partidarios).
- En **Instituto y Rosario Central** son radios locales que transmiten al club, **no medios partidarios** (no se encontraron partidarios).
- **Barracas Central:** no se encontró ninguna transmisión partidaria.
- Los demás clubes no tienen relatos cargados todavía; cualquier usuario puede agregarlos desde la app.

---

## 9. Archivos del proyecto

| Archivo | Qué hace |
|---|---|
| `index.html` | La app completa: diseño, pantallas, dial, dibujos y asistente |
| `relatos.js` | **La lista de equipos y relatos** (colores, silueta del escudo, relatos). Es lo que más se actualiza |
| `motor.js` | Compara las dos transcripciones y calcula el retraso |
| `ia-worker.js` | Corre Whisper en el navegador |
| `sync.js` | Micrófono, reproductores (YouTube y radio), asistente de 3 pasos y memoria |
| `logo.svg` | El logo: micrófono celeste y blanco con RDP en dorado |
| `icono-512.png` | El logo sobre césped, para la pantalla bloqueada del celular |
| `ia/` | La IA incluida: Transformers.js, el motor ONNX Runtime y el modelo Whisper (el decoder en 3 partes). Licencias en `ia/LICENCIAS.md` |
| `fuentes.css` + `fuentes/` | Las tipografías (Barlow Condensed, Barlow, DotGothic16) incluidas en la app, licencia SIL Open Font License |
| `prueba.html` + `pruebas/tv.wav`, `pruebas/relato.wav` | Prueba la IA con dos grabaciones, sin micrófono |
| `README.md` | Presentación del proyecto para GitHub |
| `LICENSE` | Licencia GPL-3.0 (texto oficial completo) |

Archivos de diseño usados para decidir (no son parte de la app): `estilos.html`, `combinado.html`, `hinchas.html`, `hinchas2.html`, `app-completa.html` (maqueta/prototipo), `despegar.html`, `relatos-estilos.html`, `frecuencias.html`, `fuentes.html`, `neutros.html`, `pelotas.html`, `logo.html`, `abuelo.svg`.

Parámetros útiles de `index.html` para revisar el diseño: `?eq=BOC` (abre directo en un equipo), `?eq=BOC&demo` (muestra un relato elegido sin cargar el reproductor), `?eq=RIV&demo=fin&i=0` (muestra la pantalla "¡Sincronizado!" con el ajuste fino, sin micrófono; `i` es el número de relato empezando en 0), `?fuente=Nombre` (prueba otra tipografía chica), `?neutro=bandera|tiza|celeste|sol` (hincha de bienvenida).

---

## 10. Cómo probarla y publicarla

- **Localmente** necesita un servidor web (el micrófono y la IA no funcionan abriendo el archivo directo). Con Node.js: `npx serve .` y abrir la dirección que muestra.
- **En el celular** el micrófono solo funciona en páginas seguras (https): hay que publicarla. Opción prevista: **GitHub Pages** (gratis), subiendo los archivos de la app desde la web de GitHub.
- Para la primera prueba real: Chrome en el celular, **sin auriculares** al sincronizar, y descargar la IA (~76 MB) con wifi antes del partido.

---

## 11. Privacidad al publicar en GitHub

- Ningún archivo de la app contiene el nombre, mail ni cuenta del creador. **No subir** la carpeta `.claude/` (tiene un archivo de configuración local).
- Crear una **cuenta de GitHub nueva** con un mail nuevo y un usuario que no identifique (ej. `relatordelpueblo`), y activar **"Keep my email addresses private"**.
- Subir los archivos **desde la web de GitHub** con esa cuenta (no con programas de la compu que puedan tener el nombre real configurado).
- En la licencia, el copyright puede decir simplemente "Relator del Pueblo".

---

## 12. Qué quedó descartado (y por qué)

- **Primer diseño oscuro con verde neón** ("estética IA"): descartado.
- **Otras 4 estéticas** (Planilla, Tablero, Revista, Spika sola): se tomó Cancha + Spika + Afiche.
- **Escudos en grilla de 30 sin scroll** → reemplazado por el **dial de una hilera** con lupa.
- **Abuelo con radio** y varias series de hinchas (tiza de perfil, pictograma, ¡Gol! de frente, el 12 de espaldas, sello; contraluz, tiza nerviosa, grabado, fileteado) → se eligió el **Afiche ¡GOL!**.
- **Afiche como papel pegado con cinta** → directo sobre el césped. **Contorno de cal** alrededor de la figura → reemplazado por el **reflector**.
- **Trama de puntos** en las palabras → **red de arco** discreta.
- **Relatos como entradas de cancha**, teclas, pizarra, tinta, formación, bufanda, parches, casetes, chapas, tablero → **frecuencias con escala de dial**.
- **Cámara para leer el reloj de la tele:** descartada.
- **Logo con texto** y con ondas de sonido → solo el micrófono con RDP.
- **Courier Prime** para textos chicos → **DotGothic16**.
- **Cursivas:** eliminadas de toda la app.
- **Hincha neutral en bastones celestes y blancos** (parecido a Racing) → **Bandera con sol**.
- **Barra de carga** con trama de puntos y recuadro → pelotitas; luego pelotitas de puntitos → **pelota realista con geometría real**; llenado por pelotita entera → **de corrido**.
- **App que crecía hacia abajo** → banner fijo + cuadros que se deslizaban de costado → **una sola pantalla que se despliega hacia abajo con animaciones suaves** (los giros de costado se eliminaron por completo).
- **Botones "◂ Relato antes / Relato después ▸"** visibles desde el principio → **casetera** que aparece recién después de sincronizar.
- **Botones de canal con fondo tenido** del color del canal → botón beige con **círculo del color exacto**.
- **Logos de los canales:** no se usan. Nombrar la marca para referirse a ella suele estar aceptado, pero el logo es un dibujo protegido, puede sugerir que el canal respalda la app y no se puede publicar con licencia libre. Riesgo bajo pero no nulo de que pidan bajar el proyecto.
- **Lemas por club en el cartel del hincha:** en pausa (el muñeco tapa parte de las frases largas).
- **Borde de la camiseta** en el muñeco blanco de River: sacado.

---

## 13. Pendientes y limitaciones conocidas

- **Probar con micrófono real** durante un partido y calibrar la IA con grabaciones reales (un minuto de la tele y el mismo minuto de un relato, en `pruebas/`).
- **Publicar** en GitHub Pages para usarla desde el celular. Con la IA incluida, cada usuario nuevo baja unos 100 MB desde GitHub Pages, que tiene un límite orientativo de 100 GB por mes (unos 1.000 usuarios nuevos por mes). Si se supera, GitHub puede avisar; la solución sería volver a bajar la IA de Hugging Face.
- **Links:** quedan 5 sin stream (Racing Sport, A todo San Lorenzo, Vélez 670, Deportense, Platense a lo Ancho) y 4 para confirmar escuchando (Racing 24, Sucesos, Nacional Rosario, Platense de Primera). Los streams cambian con el tiempo: si uno falla, cualquier usuario puede pegar el nuevo, y en GitHub se puede proponer el cambio en `relatos.js`.
- **Verificar** relatores, banderas de la regla general y algunas siluetas de escudos.
- **"Girá el dial"** aparece dos veces (consigna arriba del dial y esquina del dial): se puede sacar una.
- **Preguntar siempre cómo ves el partido o recordarlo** (hoy se recuerda): decisión pendiente.
- **Privacidad, opcional:**
  - Un botón "Borrar todo lo guardado en este dispositivo" (preferencias, retrasos, links y la IA descargada).

- **Logo:** RDP se lee chico en el banner; se puede agrandar.
- **Limitaciones técnicas:** si el relato va atrasado respecto de la tele y no hay audio descargado por delante no se puede adelantar (hay que pausar la tele); las radios HLS (El Destape, Cadena Uno) no dejan adelantar nada; retroceder en vivos de YouTube depende de que el canal lo permita; algunas radios bloquean el acceso desde otras páginas; en celulares la IA tarda más (estimado 20–40 s por transcripción).
- **Futuro:** compartir retrasos entre usuarios (requiere servidor), cámara para mantener la sincronización, más relatos para los 30 clubes.

---

## 14. Código fuente completo

A continuación, el contenido exacto de cada archivo de la app tal como está ahora. Copiando cada bloque en un archivo con ese nombre (en la misma carpeta) se reconstruye la app completa. No se incluyen `LICENSE` (texto oficial de la GPL-3.0, se descarga de gnu.org) ni los audios de prueba.

### `index.html`

```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Relator del Pueblo</title>
<meta name="description" content="Juega el amor de tu vida. El relato lo elegís vos, sincronizado con la imagen.">
<meta name="theme-color" content="#2a5434">
<link rel="icon" href="logo.svg" type="image/svg+xml">
<!-- Las tipografías vienen incluidas en la app (carpeta fuentes/): así nadie le avisa a Google cada vez que alguien la abre -->
<link href="fuentes.css" rel="stylesheet">
<style>
  :root {
    --c1: #2f5d3a; --c2: #2a5434; --cal: #f2f4ee; --cal-s: rgba(242,244,238,.5);
    --papel: #f4efe3; --tinta: #1d1d1b; --dial: #efe5cf; --marron: #5a3e2b; --naranja: #c8682d;
    --tA: #1d1d1b; --tB: #c8682d; --tS: #c8682d;
    --chica: "DotGothic16", "Courier Prime", monospace;  /* tipografía de los textos chicos */
    color-scheme: light;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; }
  body {
    min-height: 100vh; color: var(--cal); font-family: "Barlow", system-ui, sans-serif;
    background: repeating-linear-gradient(180deg, var(--c1) 0 70px, var(--c2) 70px 140px);
    -webkit-font-smoothing: antialiased;
  }
  html, body { overflow: hidden; height: 100%; }
  /* columna de la app: banner fijo arriba y cuadros debajo */
  .app { position: relative; max-width: 460px; margin: 0 auto; height: 100vh; height: 100dvh; display: flex; flex-direction: column; padding: 36px 18px 0; }
  .app::before { content: ""; position: absolute; inset: 8px; border: 2px solid var(--cal-s); border-radius: 18px; pointer-events: none; z-index: 2; }
  .banner { flex: none; position: relative; z-index: 3; padding-bottom: 4px; }
  /* los cuadros se deslizan de costado; no se puede arrastrar ni scrollear hacia el siguiente */
  .visor { flex: 1; min-height: 0; overflow: hidden; overflow: clip; margin: 0 -18px; touch-action: pan-y; }
  .pista { display: flex; width: 100%; height: 100%; }
  .pantalla { width: 100%; height: 100%; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: none;
    display: flex; flex-direction: column; }
  .pantalla::-webkit-scrollbar { display: none; }
  .cancha { position: relative; padding: 4px 18px 30px; width: 100%; }
  /* solo en la bienvenida: el dibujo separado del dial y centrado en vertical */
  #p1 .cancha { padding-top: 6px; }
  #p1::before { content: ""; flex: 1 1 0; max-height: 28px; }   /* aire arriba del dibujo, con tope */
  #p1::after { content: ""; flex: 3 1 0; }                       /* el resto del espacio queda abajo */
  .cancha > * { position: relative; }
  [hidden] { display: none !important; }
  button { font: inherit; }

  /* ---------- Logo ---------- */
  .logo { display: flex; justify-content: center; }
  .logo svg { width: 60px; height: auto; display: block; }
  .logo-btn { display: block; margin: 0 auto; background: none; border: 0; padding: 0; cursor: pointer; border-radius: 8px; }
  .logo-btn:focus-visible { outline: 2px solid var(--cal); outline-offset: 4px; }
  .logo-btn:active svg { transform: scale(.94); }
  .consigna-dial { font-family: var(--chica); font-size: 12px; text-align: center; opacity: .85; margin: 8px 0 -6px; }
  .barra { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
  .barra .logo svg { width: 36px; }
  .volver { justify-self: start; background: none; border: 0; color: var(--cal); cursor: pointer; padding: 6px 0; font-family: var(--chica); font-size: 14px; }
  .consigna { font-family: var(--chica); font-size: 13px; opacity: .8; margin: -4px 0 10px; }
  /* cabecera del relato elegido */
  .elegido { margin-top: 18px; }
  .elegido .club { font-family: var(--chica); font-size: 12px; opacity: .85; display: flex; align-items: center; gap: 6px; }
  .elegido .club .bandera { width: 24px; height: 16px; }
  .elegido .num { font-family: "Barlow Condensed"; font-weight: 800; font-size: 34px; line-height: 1.05; text-transform: uppercase; color: var(--tA);
    -webkit-text-stroke: 1.4px var(--tS); paint-order: stroke fill; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 2px 4px 2px 0; margin-top: 4px; }
  .elegido .linea2 { display: flex; gap: 8px; align-items: baseline; font-family: var(--chica); font-size: 12px; margin-top: 2px; }
  .elegido .medio { font-weight: 700; color: #ffb15e; text-transform: uppercase; letter-spacing: 1px; font-size: 11px; }
  /* el hincha chico abajo, que crece un poco al festejar */
  /* lo que se despliega debajo del relato elegido */
  .detalle { margin: 24px 0 18px; }
  /* que los márgenes de adentro cuenten igual durante y después de desplegarse (si no, salta al final) */
  .equipo, .detalle, .bajada { display: flow-root; }
  .detalle .reproductor { margin-top: 6px; }
  /* el hincha: grande en la bienvenida; al elegir equipo se achica (y crece un poco al festejar) */
  #hinchaChico { position: relative; transition: margin .5s ease-in-out; }
  #hinchaChico svg.saliente { position: absolute; inset: 0; transition: opacity .5s ease-in-out; pointer-events: none; }
  #hinchaChico svg.entrante { animation: fundirEntrada .5s ease-in-out; }
  @keyframes fundirEntrada { from { opacity: 0; } to { opacity: 1; } }
  #hinchaChico svg { overflow: hidden; }   /* el dibujo no se sale de su lugar ni se mete sobre los botones */
  #hinchaChico.chico { margin: 22px 70px 0; }
  #hinchaChico.chico.festejo { margin: 10px 20px 0; }

  /* ---------- Dial Spika ---------- */
  .dial { margin-top: 14px; background: var(--dial); color: var(--tinta); border: 6px solid var(--marron); border-radius: 6px; padding: 7px; box-shadow: 0 4px 0 rgba(0,0,0,.25); }
  .dial-fila { display: flex; gap: 6px; }
  .ventana { position: relative; flex: 1; min-width: 0; border: 1px solid rgba(43,33,25,.35); background: #f5ecd8; }
  .cinta { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: 0 calc(50% - 21px); }
  .cinta::-webkit-scrollbar { display: none; }
  .est { flex: 0 0 42px; scroll-snap-align: center; display: flex; flex-direction: column; align-items: center; background: none; border: 0; padding: 3px 0 6px; cursor: pointer; color: var(--tinta); }
  .est .f { font-family: var(--chica); font-size: 9px; border-bottom: 1px solid var(--tinta); width: 100%; text-align: center; padding-bottom: 2px; margin-bottom: 5px; }
  .est svg { width: 30px; display: block; transition: transform .2s; }
  .est.sint svg { transform: scale(1.14); }
  .est.off svg { opacity: .72; }
  .aguja { position: absolute; left: 50%; top: 0; bottom: 0; width: 2px; background: var(--naranja); transform: translateX(-1px); pointer-events: none; }
  .ventana::before, .ventana::after { content: ""; position: absolute; top: 0; bottom: 0; width: 22px; z-index: 1; pointer-events: none; }
  .ventana::before { left: 0; background: linear-gradient(90deg, #f5ecd8, rgba(245,236,216,0)); }
  .ventana::after { right: 0; background: linear-gradient(-90deg, #f5ecd8, rgba(245,236,216,0)); }
  .buscar { flex: 0 0 36px; background: #b9ab8f; border: 2px solid var(--tinta); border-radius: 3px; cursor: pointer; display: grid; place-items: center; box-shadow: inset 0 -3px 0 rgba(0,0,0,.15); color: var(--tinta); }
  .buscar svg { width: 17px; height: 17px; }
  .dial-pie { display: flex; justify-content: space-between; font-family: var(--chica); font-size: 11px; margin-top: 5px; padding: 0 2px; }
  .dial-pie b { color: var(--naranja); }
  .busq { margin-top: 6px; }
  .busq input { width: 100%; background: #fffaf0; border: 2px solid var(--tinta); color: var(--tinta); font-family: var(--chica); font-size: 16px; padding: 7px 9px; outline: none; border-radius: 0; }
  .busq ul { list-style: none; margin: 0; padding: 0; border: 2px solid var(--tinta); border-top: 0; background: #fffaf0; max-height: 190px; overflow-y: auto; }
  .busq li { font-family: var(--chica); font-size: 14px; padding: 8px 9px; cursor: pointer; display: flex; justify-content: space-between; }
  .busq li:hover, .busq li:first-child { background: var(--tinta); color: var(--dial); }
  .busq li small { opacity: .7; }

  /* ---------- Afiche sobre el césped ---------- */
  .afiche { margin: 12px -4px 0; }
  .afiche svg { display: block; width: 100%; height: auto; overflow: visible; }
  .afiche.chico { margin: 8px 50px 0; }
  .bajada { text-align: center; margin-top: 16px; }
  .bajada .t { font-family: "Barlow Condensed"; font-weight: 800; font-size: 26px; line-height: 1.05; text-transform: uppercase; text-shadow: 2px 2px 0 #4a86bf; }
  .bajada .s { font-size: 14px; opacity: .8; margin-top: 6px; }

  /* ---------- Equipo elegido ---------- */
  .titulo { display: flex; justify-content: space-between; align-items: baseline; margin: 20px 0 10px; }
  .titulo h2 { margin: 0; font-family: "Barlow Condensed"; font-weight: 800; font-size: 30px; text-transform: uppercase; line-height: 1; color: var(--cal); text-shadow: 3px 2px 0 #000; display: flex; align-items: center; gap: 8px; }
  .titulo .bandera { width: 36px; height: 24px; flex: 0 0 36px; margin-top: 2px; filter: drop-shadow(2px 2px 0 rgba(0,0,0,.45)); }
  .titulo small { font-family: var(--chica); font-size: 11px; opacity: .8; }
  .vacio { font-size: 14px; opacity: .85; margin: 4px 0 8px; line-height: 1.4; }

  /* Lista de relatos: nombre de afiche + escala de dial continua */
  .fmix { display: grid; position: relative; }
  .fmix::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 14px;
    background: repeating-linear-gradient(180deg, var(--cal-s) 0 2px, transparent 2px 8px) left / 9px 100% no-repeat,
                linear-gradient(var(--cal-s), var(--cal-s)) 12px 0 / 2px 100% no-repeat; }
  .mfila { display: grid; grid-template-columns: 26px 1fr; align-items: center; cursor: pointer; min-height: 58px; }
  .mfila .cont { min-width: 0; padding: 8px 0; }
  .mfila .num { display: block; font-family: "Barlow Condensed"; font-weight: 800; font-size: 26px; line-height: 1;
    text-transform: uppercase; color: transparent; -webkit-text-stroke: 1px var(--cal); opacity: .75;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 2px 6px 2px 4px; margin-left: -4px; }
  .mfila .linea2 { display: flex; align-items: baseline; gap: 8px; margin-top: 2px; font-size: 12.5px; flex-wrap: wrap; }
  .mfila .relator { font-family: var(--chica); font-size: 12px; opacity: .8; }
  .mfila .medio { font-family: var(--chica); font-weight: 700; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; opacity: .75; }
  .mfila .quitar { background: none; border: 0; color: var(--cal); opacity: .6; font-size: 11px; text-decoration: underline; cursor: pointer; padding: 0; }
  .mfila:hover .num { opacity: 1; }
  .mfila.sel .num { color: var(--tA); opacity: 1; -webkit-text-stroke: 1.4px var(--tS); paint-order: stroke fill; }
  /* clubes que llevan el nombre del programa en blanco con borde de su color (por ahora River) */
  .nombre-blanco .mfila.sel .num, .nombre-blanco .elegido .num { color: #ffffff; -webkit-text-stroke: 1.6px var(--tA); }
  .mfila.sel .medio { color: #ffb15e; opacity: 1; }
  .mfila.sel .relator { opacity: .95; }
  .aguja-rel { position: absolute; left: 0; width: 16px; height: 3.5px; margin-top: -1.75px; top: 0; z-index: 1; pointer-events: none; opacity: 0;
    background: var(--tA); box-shadow: 0 0 0 .8px var(--tS); transition: top .55s cubic-bezier(.3, 1.35, .5, 1), opacity .2s; }

  .agregar-btn { margin-top: 10px; width: 100%; background: none; border: 2px dashed var(--cal-s); color: var(--cal); padding: 10px; cursor: pointer; font-family: "Barlow Condensed"; font-weight: 600; font-size: 16px; letter-spacing: .5px; opacity: .85; }
  .agregar-btn:hover { opacity: 1; }

  /* ---------- Hojas de papel (formularios y asistente) ---------- */
  .hoja { margin-top: 16px; background: var(--papel); color: var(--tinta); padding: 14px; box-shadow: 0 5px 0 rgba(0,0,0,.18); }
  .hoja label { display: grid; gap: 4px; font-family: var(--chica); font-weight: 700; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 10px; }
  .hoja input { font-family: "Barlow"; font-size: 16px; padding: 9px 10px; border: 2px solid var(--tinta); background: #fffaf0; color: var(--tinta); border-radius: 0; text-transform: none; letter-spacing: 0; }
  .hoja .msg { font-family: "Barlow Condensed"; font-weight: 800; font-size: 24px; text-transform: uppercase; line-height: 1.05; }
  .hoja .msg strong { color: var(--tA); }
  .hoja .det { font-size: 14px; margin-top: 6px; color: #4f4a41; line-height: 1.4; }
  .hoja .nota { font-size: 13px; color: #6d6553; margin: 8px 0 0; }
  .hoja .aviso { font-size: 13px; color: #9a5a00; margin: 8px 0 0; }
  .botones { display: flex; gap: 8px; margin-top: 12px; }
  .botones button { flex: 1; font-family: "Barlow Condensed"; font-weight: 700; font-size: 16px; padding: 10px; border: 2px solid var(--tinta); background: none; cursor: pointer; color: var(--tinta); }
  .botones .pri { background: var(--tinta); color: var(--papel); }
  .pasos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-bottom: 12px; }
  .pasos div { font-family: "Barlow Condensed"; font-weight: 700; font-size: 13px; text-transform: uppercase; text-align: center; padding: 5px 2px; border: 2px solid var(--tinta); color: #6d6553; }
  .pasos .ok { background: var(--tinta); color: var(--papel); }
  .pasos .act { background: var(--tA); color: var(--papel); border-color: var(--tA); box-shadow: 3px 2px 0 var(--tS); }
  /* barra de carga: una fila de pelotitas blancas y negras que se va completando, sin recuadro */
  :root { --pelota: url("data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%200%2040%2040'%3E%3Cdefs%3E%3CclipPath%20id%3D'b'%3E%3Ccircle%20cx%3D'20'%20cy%3D'20'%20r%3D'18'%2F%3E%3C%2FclipPath%3E%3CradialGradient%20id%3D's'%20cx%3D'14'%20cy%3D'12'%20r%3D'30'%20gradientUnits%3D'userSpaceOnUse'%3E%3Cstop%20offset%3D'0'%20stop-color%3D'%23fff'%20stop-opacity%3D'.35'%2F%3E%3Cstop%20offset%3D'.5'%20stop-color%3D'%23fff'%20stop-opacity%3D'0'%2F%3E%3Cstop%20offset%3D'1'%20stop-color%3D'%23000'%20stop-opacity%3D'.35'%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D'20'%20cy%3D'20'%20r%3D'18'%20fill%3D'%23ddd'%2F%3E%3Cg%20clip-path%3D'url(%23b)'%3E%3Cpolygon%20points%3D'20.12%2C31.16%2020.40%2C24.67%2027.08%2C21.98%2030.92%2C26.80%2026.62%2C32.48'%20fill%3D'rgb(12%2C12%2C12)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'29.94%2C6.74%2032.76%2C12.58%2028.00%2C14.87%2022.25%2C10.44%2023.44%2C5.42'%20fill%3D'rgb(24%2C24%2C24)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'8.31%2C28.80%2014.07%2C33.22%2014.52%2C36.61%209.04%2C34.28%205.20%2C29.45'%20fill%3D'rgb(12%2C12%2C12)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'8.18%2C6.43%2012.93%2C4.14%2018.98%2C2.08%2017.96%2C3.09%2011.28%2C5.78'%20fill%3D'rgb(31%2C31%2C31)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'36.60%2C17.40%2037.62%2C16.39%2037.33%2C22.87%2036.13%2C27.90%2035.68%2C24.51'%20fill%3D'rgb(10%2C10%2C10)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'14.65%2C20.25%208.60%2C22.31%205.78%2C16.48%2010.08%2C10.80%2015.57%2C13.14'%20fill%3D'rgb(33%2C33%2C33)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'30.92%2C26.80%2035.68%2C24.51%2036.13%2C27.90%2031.82%2C33.57%2027.07%2C35.86%2026.62%2C32.48'%20fill%3D'rgb(185%2C185%2C185)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'29.94%2C6.74%2030.96%2C5.72%2034.80%2C10.55%2037.62%2C16.39%2036.60%2C17.40%2032.76%2C12.58'%20fill%3D'rgb(185%2C185%2C185)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'20.12%2C31.16%2014.07%2C33.22%208.31%2C28.80%208.60%2C22.31%2014.65%2C20.25%2020.40%2C24.67'%20fill%3D'rgb(216%2C216%2C216)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'22.25%2C10.44%2015.57%2C13.14%2010.08%2C10.80%2011.28%2C5.78%2017.96%2C3.09%2023.44%2C5.42'%20fill%3D'rgb(250%2C250%2C250)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'26.62%2C32.48%2027.07%2C35.86%2021.02%2C37.92%2014.52%2C36.61%2014.07%2C33.22%2020.12%2C31.16'%20fill%3D'rgb(185%2C185%2C185)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'17.96%2C3.09%2018.98%2C2.08%2025.48%2C3.39%2030.96%2C5.72%2029.94%2C6.74%2023.44%2C5.42'%20fill%3D'rgb(221%2C221%2C221)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'2.38%2C23.61%202.67%2C17.13%205.78%2C16.48%208.60%2C22.31%208.31%2C28.80%205.20%2C29.45'%20fill%3D'rgb(229%2C229%2C229)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'11.28%2C5.78%2010.08%2C10.80%205.78%2C16.48%202.67%2C17.13%203.87%2C12.10%208.18%2C6.43'%20fill%3D'rgb(250%2C250%2C250)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'35.68%2C24.51%2030.92%2C26.80%2027.08%2C21.98%2028.00%2C14.87%2032.76%2C12.58%2036.60%2C17.40'%20fill%3D'rgb(187%2C187%2C187)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Cpolygon%20points%3D'22.25%2C10.44%2028.00%2C14.87%2027.08%2C21.98%2020.40%2C24.67%2014.65%2C20.25%2015.57%2C13.14'%20fill%3D'rgb(229%2C229%2C229)'%20stroke%3D'%232b2b2b'%20stroke-width%3D'.55'%20stroke-linejoin%3D'round'%2F%3E%3Ccircle%20cx%3D'20'%20cy%3D'20'%20r%3D'18'%20fill%3D'url(%23s)'%2F%3E%3C%2Fg%3E%3Ccircle%20cx%3D'20'%20cy%3D'20'%20r%3D'18'%20fill%3D'none'%20stroke%3D'%231b1b1b'%20stroke-width%3D'.9'%2F%3E%3C%2Fsvg%3E"); }
  .trama {
    height: 18px; margin-top: 12px; position: relative; overflow: hidden; }
  .trama::before { content: ""; position: absolute; inset: 0; background: var(--pelota) 0 50% / 21px 18px repeat-x; opacity: .18; }
  .trama div { position: absolute; inset: 0 auto 0 0; width: 0; transition: width .35s linear; background: var(--pelota) 0 50% / 21px 18px repeat-x; }
  .escucha { font-family: var(--chica); font-size: 12px; margin-top: 10px; color: #6d6553; line-height: 1.4; }
  .escucha b { color: var(--tinta); }

  /* ---------- Reproductor ---------- */
  .reproductor { margin-top: 16px; background: #000; border: 4px solid #141414; box-shadow: 4px 4px 0 rgba(0,0,0,.3); }
  .reproductor iframe { display: block; width: 100%; aspect-ratio: 16 / 9; border: 0; }
  .reproductor audio { display: none; }
  /* radio: una Spika chica, con el mismo marco que el dial */
  .reproductor.radio { background: var(--dial); color: var(--tinta); border: 6px solid var(--marron); border-radius: 6px; padding: 7px; box-shadow: 0 4px 0 rgba(0,0,0,.25); }
  .radio-fila { display: flex; align-items: center; gap: 10px; }
  .tecla { flex: 0 0 44px; height: 44px; background: #b9ab8f; border: 2px solid var(--tinta); border-radius: 3px; cursor: pointer; display: grid; place-items: center; box-shadow: inset 0 -3px 0 rgba(0,0,0,.15); color: var(--tinta); padding: 0; }
  .tecla svg { width: 20px; height: 20px; }
  .reproductor[data-estado="vivo"] .tecla, .reproductor[data-estado="carga"] .tecla { background: var(--papel); box-shadow: inset 0 3px 0 rgba(0,0,0,.18); }
  .radio-visor { flex: 1; min-width: 0; font-family: var(--chica); }
  .reproductor .prog { font-family: var(--chica); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin: 0 2px 7px; padding-bottom: 5px; border-bottom: 1px dashed rgba(90, 62, 43, .35); }
  .reproductor .prog b { font-family: "Barlow Condensed"; font-weight: 800; font-size: 15px; text-transform: uppercase; letter-spacing: .5px; }
  .radio-visor .estado { display: flex; align-items: center; gap: 7px; font-size: 15px; }
  .radio-visor .frec { font-size: 11px; color: var(--naranja); margin-top: 3px; padding-left: 16px; }
  .led { flex: none; width: 9px; height: 9px; border-radius: 50%; background: #8d8370; box-shadow: inset 0 1px 1px rgba(0,0,0,.35); }
  .reproductor[data-estado="vivo"] .led { background: #d8301f; box-shadow: 0 0 6px #ff5a3c; }
  .reproductor[data-estado="carga"] .led { background: var(--naranja); animation: titila .8s steps(2) infinite; }
  .reproductor[data-estado="error"] .led { background: #4a4438; }
  @keyframes titila { 50% { opacity: .25; } }
  .vumetro { flex: none; display: flex; align-items: flex-end; gap: 3px; height: 26px; padding-right: 4px; }
  .vumetro i { width: 4px; height: 4px; background: var(--marron); opacity: .35; }
  .reproductor[data-estado="vivo"] .vumetro i { opacity: 1; animation: vu .9s ease-in-out infinite alternate; }
  .reproductor[data-estado="vivo"] .vumetro i:nth-child(2) { animation-delay: -.3s; animation-duration: .7s; }
  .reproductor[data-estado="vivo"] .vumetro i:nth-child(3) { animation-delay: -.6s; animation-duration: 1.1s; }
  .reproductor[data-estado="vivo"] .vumetro i:nth-child(4) { animation-delay: -.2s; animation-duration: .8s; }
  .reproductor[data-estado="vivo"] .vumetro i:nth-child(5) { animation-delay: -.5s; animation-duration: 1s; }
  @keyframes vu { from { height: 4px; } to { height: 24px; } }
  .reproductor.radio .nota { color: #6d6553; margin: 8px 2px 0; }
  .reproductor .nota { color: var(--cal); font-size: 13px; margin: 6px 8px; }

  /* ---------- Sincronizar ---------- */
  .campo { margin-top: 18px; font-family: var(--chica); font-weight: 700; text-transform: uppercase; letter-spacing: 1px; font-size: 11px; opacity: .95; }
  select.linea { width: 100%; margin-top: 4px; padding: 6px 0; font-family: var(--chica); font-size: 15px; font-weight: 400; color: var(--cal); background: transparent; border: 0; border-bottom: 2px solid var(--cal-s); border-radius: 0; appearance: none; -webkit-appearance: none; cursor: pointer;
    background-image: linear-gradient(45deg, transparent 50%, var(--cal) 50%), linear-gradient(135deg, var(--cal) 50%, transparent 50%);
    background-position: calc(100% - 10px) 55%, calc(100% - 5px) 55%; background-size: 5px 5px; background-repeat: no-repeat; }
  .chips { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
  /* teclas de radio: el mismo estilo que el botón de búsqueda de la Spika */
  .chip, .sync { background: #b9ab8f; color: var(--tinta); border: 2px solid var(--tinta); border-radius: 3px; box-shadow: inset 0 -3px 0 rgba(0,0,0,.15); cursor: pointer; }
  .chip { flex: 1; min-width: 0; padding: 9px 6px;
    font-family: var(--chica); font-size: 14px; text-transform: none; letter-spacing: 0; transition: background .15s; }
  /* la elegida queda hundida, como una tecla apretada */
  .chip.sel { background: var(--dial); box-shadow: inset 0 3px 0 rgba(0,0,0,.18); padding: 10px 6px 8px; }
  .chip:has(.ico) { display: flex; align-items: center; justify-content: center; gap: 7px; }
  .chip .ico { flex: none; width: 22px; height: 22px; margin: -3px 0; }
  /* cada canal con un círculo del color exacto de su logo, para reconocerlo de un vistazo */
  .chip .punto { width: 18px; height: 18px; margin: 0; border-radius: 50%; border: 1.6px solid currentColor; box-sizing: border-box; }
  .punto.tnt    { background: #ff23ff; }
  .punto.espn   { background: #fa071d; }
  .punto.tyc    { background: #081259; }
  .punto.disney { background: radial-gradient(circle at 0% 100%, rgba(100, 208, 210, .75), transparent 45%),
                  linear-gradient(180deg, #001d2b 0%, #002535 22%, #003746 44%, #005363 67%, #007481 83%, #00a3ac 94%, #1bb4ba 100%); }
  .chips.dos { display: grid; grid-template-columns: 1fr 1fr; }
  .chip small { display: block; font-size: 10px; opacity: .75; margin-top: 2px; letter-spacing: .5px; }
  .desplegar { animation: desplegar .35s ease-out; transform-origin: top; }
  @keyframes desplegar { from { opacity: 0; transform: translateY(-8px); max-height: 0; } to { opacity: 1; transform: none; max-height: 200px; } }
  select.linea option { color: #1d1d1b; font-family: var(--chica); }
  .sync { margin-top: 20px; width: 100%; padding: 13px;
    font-family: "Barlow Condensed"; font-weight: 800; font-size: 28px; letter-spacing: 2px; text-transform: uppercase; }
  .sync:active { background: var(--dial); box-shadow: inset 0 3px 0 rgba(0,0,0,.18); }
  .sync.chica { font-size: 20px; padding: 10px; margin-top: 14px; }
  /* ajuste fino: casetera con teclas de rebobinar y adelantar y un contador de cinta */
  .ajuste { margin-top: 16px; background: var(--dial); color: var(--tinta); border: 6px solid var(--marron); border-radius: 6px; padding: 8px 8px 6px; box-shadow: 0 4px 0 rgba(0,0,0,.25); }
  .ajuste .fila { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; }
  .ajuste .tecla { width: 100%; height: 46px; flex: none; }
  .ajuste .tecla svg { width: 30px; height: 20px; }
  .ajuste .tecla:active { background: var(--papel); box-shadow: inset 0 3px 0 rgba(0,0,0,.18); }
  .contador { font-family: var(--chica); font-size: 17px; background: var(--tinta); color: #f2e3b3; padding: 6px 9px; border-radius: 2px; min-width: 74px; text-align: center; box-shadow: inset 0 2px 3px rgba(0,0,0,.6); letter-spacing: 1px; }
  .ajuste .rotulos { display: grid; grid-template-columns: 1fr auto 1fr; gap: 10px; font-family: var(--chica); font-size: 10px; text-align: center; margin-top: 5px; color: var(--marron); }
  .ajuste .rotulos span:nth-child(2) { min-width: 74px; }
  .mem { font-family: var(--chica); font-size: 11px; text-align: center; margin-top: 12px; opacity: .85; line-height: 1.4; }
  .listo { text-align: center; margin-top: 10px; }
  /* "¡Sincronizado!" pintado con la bandera del equipo (las franjas se ponen desde el código) */
  .listo .t { display: inline-block; font-family: "Barlow Condensed"; font-weight: 800; font-size: 34px; text-transform: uppercase; line-height: 1; padding: 2px 0;
    color: transparent; -webkit-background-clip: text; background-clip: text; }
  .listo .s { font-size: 15px; margin-top: 8px; line-height: 1.45; }
  .listo .s strong { background: var(--papel); color: var(--tinta); padding: 0 4px; }
  .listo .s small { display: block; opacity: .75; margin-top: 4px; font-size: 12px; }
  .listo.mal .t { font-size: 26px; }
  .pie { font-family: var(--chica); font-size: 10px; text-align: center; margin-top: 26px; letter-spacing: 1px; }
  .pie a { color: inherit; }
  /* "Relator del Pueblo" al pie: se toca y despliega de qué se trata la app */
  .pie summary { list-style: none; cursor: pointer; opacity: .6; display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px; }
  .pie summary::-webkit-details-marker { display: none; }
  .pie summary:hover, .pie[open] summary { opacity: .9; }
  /* una pelotita que gira media vuelta al abrir y cerrar */
  .pie summary::before { content: ""; width: 13px; height: 13px; background: var(--pelota) center / contain no-repeat; transition: transform .4s ease-out; }
  .pie[open] summary::before { transform: rotate(180deg); }
  .pie.cerrando summary::before { transform: rotate(0deg); }   /* la pelotita vuelve a girar mientras se cierra */
  .pie .acerca { text-align: left; font-size: 12px; letter-spacing: 0; line-height: 1.55; margin: 8px 4px 0; padding: 10px 12px; border: 1.5px solid var(--cal-s); border-radius: 4px; animation: aparecer .35s ease-out; }
  @keyframes aparecer { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
  .pie .acerca p { margin: 0 0 8px; } .pie .acerca p:last-child { margin: 0; opacity: .75; }
</style>
</head>
<body>
<div class="app">
  <!-- banner fijo: logo y dial siempre a la vista -->
  <header class="banner" id="banner"></header>
  <!-- debajo, tres cuadros que solo avanzan cuando el usuario elige algo -->
  <main class="visor">
    <div class="pista" id="pista">
      <section class="pantalla" id="p1" aria-label="Relator del Pueblo"><div class="cancha" id="c1"></div></section>
    </div>
  </main>
</div>

<script src="relatos.js"></script>
<script src="motor.js"></script>
<script src="sync.js"></script>
<script>
(function () {
  "use strict";
  // ======================= Datos =======================
  const EQ = window.RPT_EQUIPOS || [];
  const POR_COD = {}; EQ.forEach(e => POR_COD[e.corto] = e);
  const EQUIPOS = EQ.map(e => [e.corto, e.nombre]);
  const COLORES = {}, FORMA_CLUB = {};
  EQ.forEach(e => {
    const es = e.escudo || { tipo: "liso", colores: ["#888888", "#ffffff"] };
    COLORES[e.corto] = [es.tipo === "franja-h" ? "franja" : es.tipo, es.colores[0], es.colores[1] || "#ffffff"];
    FORMA_CLUB[e.corto] = e.forma || "clasico";
  });
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let uid = 0; const nid = p => p + (uid++);
  const lum = hex => { const h = hex.replace("#", ""); return (0.299 * parseInt(h.slice(0,2),16) + 0.587 * parseInt(h.slice(2,4),16) + 0.114 * parseInt(h.slice(4,6),16)) / 255; };

  // Relatos de un club: los de la lista + los que agregó el usuario + links guardados
  function relatosDe(cod) {
    const e = POR_COD[cod];
    const base = (e.relatos || []).map(r => ({ ...r, key: "p:" + r.nombre, propio: false })); // por nombre: sumar o sacar relatos no corre los links guardados
    const propios = store.get("rpt.propios." + e.id, []).map((r, i) => ({ ...r, key: "u" + i, propio: true }));
    return base.concat(propios).map(r => { const g = store.get(`rpt.link.${e.id}.${r.key}`, null); return g ? { ...r, url: g } : r; });
  }
  const nombreVisible = r => r.nombre.replace(/\s*\(.*?\)\s*/g, " ").trim();
  const medioDe = r => { const m = r.nombre.match(/\((.*?)\)/); return m ? m[1] : (r.tipo === "youtube" ? "YouTube" : "Radio"); };

  // El hincha de la pantalla de bienvenida (antes de elegir equipo)
  const NEUTROS = {
    bandera: { tinta: ["#74acdf", "#ffffff"], camiseta: ["banderaArg", "#74acdf", "#ffffff"], gorro: ["#74acdf", "#ffffff"] },
    tiza:    { tinta: ["#f2f4ee", "#74acdf"], camiseta: ["liso", "#f2f4ee", "#f2f4ee"], gorro: ["#f2f4ee", "#74acdf"] },
    celeste: { tinta: ["#74acdf", "#ffffff"], camiseta: ["liso", "#74acdf", "#ffffff"], gorro: ["#ffffff", "#74acdf"] },
    sol:     { tinta: ["#ffffff", "#c48a00"], camiseta: ["banderaArg", "#74acdf", "#ffffff"], gorro: ["#74acdf", "#ffffff"] }
  };
  const NEUTRO = NEUTROS[new URLSearchParams(location.search).get("neutro")] || NEUTROS.bandera;
  // ======================= Tintas del club =======================
  function tintas(cod) {
    if (!cod) return NEUTRO.tinta;   // sin equipo elegido
    const [, a, b] = COLORES[cod];
    const tA = lum(a) > .85 ? (lum(b) > .85 ? "#1d1d1b" : b) : a;
    let tB = lum(b) > .85 ? (lum(a) > .85 ? "#c8682d" : "#1d1d1b") : b;
    if (tB === tA) tB = "#c8682d";
    return [tA, tB];
  }
  function sombraLegible(tA, tB, a, b) {
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const dist = (x, y) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
    const fuerte = lum(tA) > .6 ? "#000000" : "#ffffff";
    if (lum(a) > .85 || lum(b) > .85) return fuerte;
    if (dist(tA, tB) < 130) return fuerte;
    if (dist(tB, "#2f5d3a") < 90) return fuerte;
    if (lum(tA) < .3 && lum(tB) < .5) return "#ffffff";
    return tB;
  }
  const NOMBRE_BLANCO = ["RIV"];   // nombres de programa en blanco con borde del color del club
  function aplicarTintas(cod) {
    document.body.classList.toggle("nombre-blanco", NOMBRE_BLANCO.includes(cod));
    const r = document.documentElement.style;
    const [tA, tB] = tintas(cod);
    r.setProperty("--tA", tA); r.setProperty("--tB", tB);
    r.setProperty("--tS", cod ? sombraLegible(tA, tB, COLORES[cod][1], COLORES[cod][2]) : tB);
  }

  // ======================= Dibujos =======================
  function relleno(tipo, a, b, x, y, w, h) {
    const R = (xx, yy, ww, hh, c) => `<rect x="${xx}" y="${yy}" width="${ww}" height="${hh}" fill="${c}"/>`;
    switch (tipo) {
      case "franja": return R(x, y, w, h, a) + R(x, y + h * .34, w, h * .16, b);
      case "bastones": { let s = R(x, y, w, h, b); const n = 7, sw = w / n; for (let i = 0; i < n; i += 2) s += R(x + i * sw, y, sw, h, a); return s; }
      case "banda": return R(x, y, w, h, a) + `<polygon points="${x},${y + h * .05} ${x + w * .2},${y} ${x + w},${y + h * .8} ${x + w},${y + h} ${x + w * .8},${y + h} ${x},${y + h * .24}" fill="${b}"/>`;
      case "mitad": return R(x, y, w / 2, h, a) + R(x + w / 2, y, w / 2, h, b);
      case "circulo": return R(x, y, w, h, a) + `<circle cx="${x + w * .64}" cy="${y + h * .4}" r="${Math.min(w, h) * .14}" fill="${b}"/>`;
      case "banderaArg": return R(x, y, w, h, a) + R(x, y + h * .36, w, h * .24, b) + `<circle cx="${x + w * .5}" cy="${y + h * .48}" r="${Math.min(w, h) * .09}" fill="#e2a50f" stroke="#c48a00" stroke-width="1"/>`;
      case "v": return R(x, y, w, h, a) + `<polygon points="${x + w * .2},${y} ${x + w * .36},${y} ${x + w * .5},${y + h * .4} ${x + w * .64},${y} ${x + w * .8},${y} ${x + w * .58},${y + h * .6} ${x + w * .42},${y + h * .6}" fill="${b}"/>`;
      default: return R(x, y, w, h, a);
    }
  }
  const recortar = (path, c) => { const id = nid("c"); return `<clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})">${c}</g>`; };
  const rayas = (a, b, x, y, w, h, n) => { let s = ""; for (let i = 0; i < n; i++) s += `<rect x="${x}" y="${y + i * h / n}" width="${w}" height="${h / n + .6}" fill="${i % 2 ? b : a}"/>`; return s; };

  // Siluetas aproximadas de los escudos reales (no se copia el dibujo del escudo)
  const SILUETAS = {
    clasico: "M22 2 L41 8 V25 C41 38 31 47 22 51 C13 47 3 38 3 25 V8 Z",
    recto: "M3 3 H41 V27 C41 39 31 47 22 51 C13 47 3 39 3 27 Z",
    espanol: "M3 3 H41 V29 C41 42 32 50 22 50 C12 50 3 42 3 29 Z",
    frances: "M3 3 H41 V31 C41 40 31 43 22 51 C13 43 3 40 3 31 Z",
    tresPicos: "M3 11 L10 3 L16 9 L22 2 L28 9 L34 3 L41 11 V27 C41 39 31 47 22 51 C13 47 3 39 3 27 Z",
    redondo: "M9 3 H35 Q41 3 41 9 V27 C41 39 31 47 22 51 C13 47 3 39 3 27 V9 Q3 3 9 3 Z",
    circulo: "M22 6.5 A19.5 19.5 0 1 1 21.99 6.5 Z",
    ovalo: "M22 3 A17.5 23.5 0 1 1 21.99 3 Z",
    cuadrado: "M8 7 H36 Q41 7 41 12 V42 Q41 47 36 47 H8 Q3 47 3 42 V12 Q3 7 8 7 Z",
    globo: "M22 4 C33 4 41 12 41 23 C41 33 31 40 26 48 H18 C13 40 3 33 3 23 C3 12 11 4 22 4 Z",
    arco: "M3 13 Q22 -3 41 13 V28 C41 40 31 47 22 51 C13 47 3 40 3 28 Z",
    escudoU: "M9 4 H35 Q41 4 41 10 V28 C41 41 32 49 22 49 C12 49 3 41 3 28 V10 Q3 4 9 4 Z"
  };
  function escudo(cod) {
    const F = SILUETAS[FORMA_CLUB[cod]] || SILUETAS.clasico;
    const id = nid("e"), [t, a, b] = COLORES[cod];
    let r;
    if (t === "franja") r = `<rect width="44" height="53" fill="${a}"/><rect y="20" width="44" height="12" fill="${b}"/>`;
    else if (t === "bastones") r = `<rect width="44" height="53" fill="${b}"/>` + [0,2,4].map(i => `<rect x="${3+i*7.6}" width="7.6" height="53" fill="${a}"/>`).join("");
    else if (t === "banda") r = `<rect width="44" height="53" fill="${a}"/><polygon points="0,6 12,0 44,40 44,53 34,53 0,14" fill="${b}"/>`;
    else if (t === "mitad") r = `<rect width="22" height="53" fill="${a}"/><rect x="22" width="22" height="53" fill="${b}"/>`;
    else if (t === "circulo") r = `<rect width="44" height="53" fill="${a}"/><circle cx="22" cy="24" r="9" fill="${b}"/>`;
    else if (t === "v") r = `<rect width="44" height="53" fill="${a}"/><polygon points="3,6 12,6 22,30 32,6 41,6 26,42 18,42" fill="${b}"/>`;
    else r = `<rect width="44" height="53" fill="${a}"/>`;
    return `<svg viewBox="0 0 44 53" aria-hidden="true"><defs><clipPath id="${id}"><path d="${F}"/></clipPath></defs><g clip-path="url(#${id})">${r}</g><path d="${F}" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="2"/></svg>`;
  }

  // Banderas: franjas horizontales (color de base afuera)
  const BANDERAS = {
    BOC: ["#0b3d91", "#f5c400", "#0b3d91"], RIV: ["#ffffff", "#e30613", "#ffffff"], NOB: ["#d0021b", "#111111"],
    SLO: ["#0a2a6b", "#d0021b", "#0a2a6b"], DYJ: ["#ffd400", "#00804a", "#ffd400"], ALD: ["#00843d", "#ffd100", "#00843d"],
    ROS: ["#0b3d91", "#f5c400", "#0b3d91", "#f5c400", "#0b3d91", "#f5c400"]
  };
  // banderas con franjas verticales en lugar de horizontales
  const BANDERAS_VERTICALES = { ROS: true
  };
  const coloresBandera = cod => BANDERAS[cod] || [COLORES[cod][1], COLORES[cod][2], COLORES[cod][1]];
  // Fondo con las franjas de la bandera, para pintar letras (por ejemplo "¡Sincronizado!")
  function franjasBandera(cod) {
    const c = coloresBandera(cod), n = c.length;
    const stops = c.map((col, i) => `${col} ${(i * 100 / n).toFixed(2)}% ${((i + 1) * 100 / n).toFixed(2)}%`).join(", ");
    return `linear-gradient(${BANDERAS_VERTICALES[cod] ? "90deg" : "180deg"}, ${stops})`;
  }
  // Las franjas horizontales se reparten solo en la altura real de las mayúsculas
  // (la caja del texto tiene espacio de más arriba y abajo, y la bandera quedaba corrida).
  function pintarConBandera(el, cod) {
    el.style.backgroundImage = franjasBandera(cod);
    if (BANDERAS_VERTICALES[cod]) return;
    document.fonts.ready.then(() => {
      const cs = getComputedStyle(el), ctx = document.createElement("canvas").getContext("2d");
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = ctx.measureText("SINCRONIZADO");
      // dónde apoyan las letras: un marcador invisible sobre la línea de base
      const marca = document.createElement("span");
      marca.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      el.appendChild(marca);
      const base = marca.getBoundingClientRect().top - el.getBoundingClientRect().top;
      marca.remove();
      const arriba = base - m.actualBoundingBoxAscent, alto = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const c = coloresBandera(cod), n = c.length;
      const stops = c.map((col, i) => `${col} ${i ? (arriba + i * alto / n).toFixed(2) + "px" : "0px"} ${i === n - 1 ? "100%" : (arriba + (i + 1) * alto / n).toFixed(2) + "px"}`).join(", ");
      el.style.backgroundImage = `linear-gradient(180deg, ${stops})`;
    });
  }
  function bandera(cod) {
    const colores = coloresBandera(cod);
    const X0 = 2, X1 = 34, ARR = 3, ABA = 21, AMP = 1.9, ONDAS = 2.2;
    const y = (x, base) => base + AMP * Math.sin(((x - X0) / (X1 - X0)) * ONDAS * Math.PI * 2) * (0.35 + 0.65 * (x - X0) / (X1 - X0));
    const borde = (base, d0, d1) => { let d = ""; const p = (d1 - d0) / 24; for (let i = 0; i <= 24; i++) { const x = d0 + i * p; d += `${i ? " L" : ""}${x.toFixed(2)} ${y(x, base).toFixed(2)}`; } return d; };
    const banda = (b0, b1) => `M${borde(b0, X0, X1)} L${borde(b1, X1, X0)} Z`;
    const alto = (ABA - ARR) / colores.length;
    const g = nid("pl");
    return `<svg class="bandera" viewBox="0 0 36 24" aria-hidden="true">
      <defs><linearGradient id="${g}" x1="${X0}" x2="${X0 + (X1 - X0) / ONDAS}" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
        <stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".3" stop-color="#000" stop-opacity="0"/>
        <stop offset=".55" stop-color="#000" stop-opacity=".32"/><stop offset=".85" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient></defs>
      ${BANDERAS_VERTICALES[cod]
        ? colores.map((c, i) => { const ancho = (X1 - X0) / colores.length, xa = X0 + i * ancho, xb = xa + ancho + .05;
            return `<path d="M${borde(ARR, xa, xb)} L${borde(ABA, xb, xa)} Z" fill="${c}"/>`; }).join("")
        : colores.map((c, i) => `<path d="${banda(ARR + i * alto, ARR + (i + 1) * alto + .05)}" fill="${c}"/>`).join("")}
      <path d="${banda(ARR, ABA)}" fill="url(#${g})"/>
      <path d="${banda(ARR, ABA)}" fill="none" stroke="rgba(0,0,0,.5)" stroke-width=".9" stroke-linejoin="round"/></svg>`;
  }

  // El hincha del afiche, con la radio en alto
  // Pie de cada pantalla: al tocarlo se despliega de qué se trata la app
  const PIE = `<details class="pie"><summary>RELATOR DEL PUEBLO</summary>
      <div class="acerca">
        <p>Relator del Pueblo es un proyecto personal, hecho por una sola persona con la ayuda de Claude Code, una herramienta de inteligencia artificial.</p>
        <p>Es libre, gratuito y de código abierto: cualquiera puede usarlo, revisarlo y mejorarlo.</p>
        <p>No usa servidores propios ni pide cuentas. Todo pasa en tu teléfono o computadora: el micrófono se usa solo mientras sincronizás, lo que escucha se procesa ahí mismo y se descarta, nunca se guarda ni se envía a ningún lado. Tus preferencias quedan guardadas solo en tu dispositivo.</p>
        <p>La inteligencia artificial viene incluida en la app: la primera vez que sincronizás se descarga desde acá mismo (unos 100 MB, conviene usar wifi) y queda guardada en tu dispositivo. Los relatos llegan directo desde cada radio o desde YouTube. La app no está afiliada a ningún club, radio ni canal de televisión.</p>
      </div></details>`;
  // Al abrir el pie, la pantalla se desliza sola hasta mostrar el texto entero
  document.addEventListener("toggle", e => {
    const d = e.target;
    if (!d.classList || !d.classList.contains("pie") || !d.open) return;
    const pantalla = d.closest(".pantalla"); if (!pantalla) return;
    requestAnimationFrame(() => {
      const falta = d.getBoundingClientRect().bottom - pantalla.getBoundingClientRect().bottom + 16;
      if (falta > 0) pantalla.scrollBy({ top: falta, behavior: "smooth" });
    });
  }, true);
  // Al cerrarlo, el texto se va con la animación inversa: se desvanece y se achica,
  // y la pantalla vuelve a subir suave a medida que se achica
  document.addEventListener("click", e => {
    const s = e.target.closest && e.target.closest(".pie summary"); if (!s) return;
    const d = s.parentElement; if (!d.open || d.dataset.cerrando) return;
    e.preventDefault();
    const a = d.querySelector(".acerca");
    d.dataset.cerrando = "1";
    a.style.height = a.offsetHeight + "px"; a.style.overflow = "hidden";
    a.getBoundingClientRect();
    a.style.transition = "height .35s ease-in, opacity .3s ease-in, transform .3s ease-in, margin .35s ease-in, padding .35s ease-in";
    Object.assign(a.style, { height: "0px", opacity: "0", transform: "translateY(-6px)", marginTop: "0px", paddingTop: "0px", paddingBottom: "0px", borderWidth: "0px" });
    d.classList.add("cerrando");
    setTimeout(() => { d.open = false; a.removeAttribute("style"); d.classList.remove("cerrando"); delete d.dataset.cerrando; }, 360);
  });
  // Lo que grita el hincha de cada club en el cartel (los que no están, gritan "¡VAMOS!").
  // Por ahora todos gritan "¡VAMOS!". Ejemplo para más adelante: RIV: "EL MÁS GRANDE, LEJOS"
  // (las frases largas se reparten solas en 2 o 3 renglones, pero el hincha tapa parte del texto).
  const LEMAS = {};
  const grito = cod => LEMAS[cod] || "¡VAMOS!";
  // Colores del muñeco cuando no conviene el automático: [cuerpo, sombra]
  const FIGURA = { RIV: ["#ffffff", "#e30613"] };
  function afiche(cod, texto, alto = 300) {
    const [tA, tB] = FIGURA[cod] || tintas(cod);
    // en un muñeco claro, las rayitas de la radio van del color de la sombra y la camiseta va sin borde
    const detalle = lum(tA) > .85 ? tB : "#f4efe3", bordeCamiseta = lum(tA) > .85 ? "none" : tA;
    const [t, a, b] = cod ? COLORES[cod] : NEUTRO.camiseta;
    const [gA, gB] = cod ? [a, b] : NEUTRO.gorro;
    const CAL = "#f2f4ee";
    const trama = lum(tB) > .3 && lum(tB) < .97 && !/^#c8682d$/i.test(tB) ? tB : CAL;
    const p1 = nid("p"), p2 = nid("p"), gF = nid("g");
    // Frases largas: se reparten en 1 a 3 renglones, eligiendo el corte que deja la letra más grande
    const palabras = texto.split(/\s+/);
    let renglones = [texto], fs = Math.min(132, 640 / texto.length);
    const probar = ls => { const f = Math.min(132, 640 / Math.max(...ls.map(l => l.length)), 250 / (ls.length * .9)); if (f > fs) { fs = f; renglones = ls; } };
    for (let i = 1; i < palabras.length; i++) {
      probar([palabras.slice(0, i).join(" "), palabras.slice(i).join(" ")]);
      for (let j = i + 1; j < palabras.length; j++) probar([palabras.slice(0, i).join(" "), palabras.slice(i, j).join(" "), palabras.slice(j).join(" ")]);
    }
    const interlinea = fs * .9, yTexto = 150 + fs * .33 - (renglones.length - 1) * interlinea / 2;
    const tspans = renglones.map((l, i) => `<tspan x="150" y="${(yTexto + i * interlinea).toFixed(1)}">${l}</tspan>`).join("");
    const figura = c => `
      <g stroke="${c}" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M138 150 L112 112 L102 76" stroke-width="15"/><path d="M166 150 L194 116 L206 84" stroke-width="15"/>
        <path d="M142 204 L120 232 L132 262" stroke-width="16"/><path d="M162 204 L190 226 L180 258" stroke-width="16"/></g>
      <circle cx="152" cy="124" r="19" fill="${c}"/>
      <path d="M130 120 C128 96 140 86 152 86 C166 86 176 96 174 120 Z" fill="${c}"/>
      <circle cx="152" cy="82" r="8" fill="${c}"/><circle cx="206" cy="78" r="9" fill="${c}"/>
      <g transform="rotate(-18 100 60)"><rect x="86" y="40" width="28" height="40" rx="4" fill="${c}"/><path d="M108 40 L118 4" stroke="${c}" stroke-width="3" stroke-linecap="round"/></g>`;
    const y0 = (300 - alto) / 2;
    return `<svg viewBox="0 ${y0} 300 ${alto}" aria-hidden="true">
      <defs>
        <pattern id="${p1}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0 H9 M0 0 V9" stroke="${trama}" stroke-width=".9" fill="none"/>
          <circle cx="0" cy="0" r=".9" fill="${trama}"/><circle cx="9" cy="0" r=".9" fill="${trama}"/><circle cx="0" cy="9" r=".9" fill="${trama}"/><circle cx="9" cy="9" r=".9" fill="${trama}"/></pattern>
        <pattern id="${p2}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-15)"><circle cx="2.5" cy="2.5" r="1.4" fill="#0c1f14"/></pattern>
        <radialGradient id="${gF}" cx="152" cy="160" r="135" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff7da" stop-opacity=".42"/><stop offset=".55" stop-color="#fff7da" stop-opacity=".16"/><stop offset="1" stop-color="#fff7da" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="152" cy="160" rx="150" ry="140" fill="url(#${gF})"/>
      <g transform="rotate(-9 150 150)"><text text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="${fs.toFixed(1)}" fill="url(#${p1})" stroke="${trama}" stroke-width=".8" letter-spacing="${renglones.length > 1 ? -1.5 : -3}" opacity=".6">${tspans}</text></g>
      <ellipse cx="152" cy="276" rx="70" ry="9" fill="url(#${p2})" opacity=".7"/>
      <g stroke="${CAL}" stroke-width="3" stroke-linecap="round" opacity=".85"><path d="M64 120 L40 112 M70 146 L38 146 M232 120 L262 110 M236 150 L266 152 M90 36 L82 20 M218 44 L230 28"/></g>
      <g transform="translate(5 4)">${figura(tB)}</g>
      ${figura(tA)}
      <g transform="rotate(-18 100 60)" stroke="${detalle}" stroke-linecap="round" fill="none"><path d="M91 48 H109" stroke-width="3"/><path d="M92 60 H108 M92 66 H108 M92 72 H108" stroke-width="1.8" opacity=".85"/></g>
      ${recortar("M136 142 Q152 136 168 142 L172 206 Q152 212 132 206 Z", relleno(t, a, b, 128, 134, 48, 80))}
      <path d="M136 142 Q152 136 168 142 L172 206 Q152 212 132 206 Z" fill="none" stroke="${bordeCamiseta}" stroke-width="2.5"/>
      ${recortar("M130 120 C128 96 140 86 152 86 C166 86 176 96 174 120 Z", rayas(gA, gB, 126, 84, 52, 38, 4))}
    </svg>`;
  }

  // ======================= Dial =======================
  const LUPA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10" cy="10" r="6.5"/><path d="M15 15 L21 21"/></svg>`;
  const tieneRelatos = c => relatosDe(c).length > 0;
  function dial(cod) {
    const n = cod ? POR_COD[cod].nombre : null;
    return `<div class="dial"><div class="dial-fila"><div class="ventana"><div class="cinta">${EQUIPOS.map(([c, nom], i) =>
        `<button class="est ${tieneRelatos(c) ? "" : "off"}" data-c="${c}" title="${esc(nom)}" aria-label="${esc(nom)}"><span class="f">${530 + i * 37}</span>${escudo(c)}</button>`).join("")}</div><div class="aguja"></div></div>
        <button class="buscar" aria-label="Buscar equipo">${LUPA}</button></div>
      <div class="dial-pie"><span>AM · FM · YT</span><span class="sintonia">${n ? `<b>●</b> ${esc(n)}` : "Girá el dial"}</span></div></div>`;
  }
  function activarDial(p, cod, alSintonizar) {
    const cinta = p.querySelector(".cinta");
    const items = [...cinta.querySelectorAll(".est")];
    const centrar = (i, suave) => cinta.scrollTo({ left: items[i].offsetLeft - cinta.clientWidth / 2 + items[i].offsetWidth / 2, behavior: suave ? "smooth" : "auto" });
    const idx = cod ? items.findIndex(it => it.dataset.c === cod) : 3;
    requestAnimationFrame(() => { centrar(idx, false); if (cod) items[idx].classList.add("sint"); });
    let t, tocado = false;
    const dialEl = p.querySelector(".dial");
    ["pointerdown", "touchstart", "wheel", "keydown"].forEach(ev => dialEl.addEventListener(ev, () => tocado = true, { passive: true }));
    cinta.addEventListener("scroll", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (!tocado) return;
        const centro = cinta.scrollLeft + cinta.clientWidth / 2;
        let m = 0, d = Infinity;
        items.forEach((it, i) => { const dd = Math.abs(it.offsetLeft + it.offsetWidth / 2 - centro); if (dd < d) { d = dd; m = i; } });
        items.forEach((it, i) => it.classList.toggle("sint", i === m));
        const c = items[m].dataset.c;
        p.querySelector(".sintonia").innerHTML = `<b>●</b> ${esc(POR_COD[c].nombre)}`;
        if (c !== cod) alSintonizar(c);
      }, 160);
    });
    items.forEach((it, i) => it.addEventListener("click", () => {
      tocado = true;
      const destino = items[i].offsetLeft - cinta.clientWidth / 2 + items[i].offsetWidth / 2;
      // si ya está bajo la aguja no hay movimiento (ni evento de scroll): lo elegimos directo
      if (Math.abs(cinta.scrollLeft - destino) < 3) {
        items.forEach((x, k) => x.classList.toggle("sint", k === i));
        p.querySelector(".sintonia").innerHTML = `<b>●</b> ${esc(POR_COD[it.dataset.c].nombre)}`;
        alSintonizar(it.dataset.c);
      } else centrar(i, true);
    }));
    p.querySelector(".buscar").addEventListener("click", () => {
      let caja = dialEl.querySelector(".busq");
      if (caja) { caja.remove(); return; }
      caja = document.createElement("div"); caja.className = "busq";
      caja.innerHTML = `<input type="text" placeholder="Escribí tu equipo…" autocomplete="off" aria-label="Buscar equipo"><ul></ul>`;
      dialEl.querySelector(".dial-fila").after(caja);
      const inp = caja.querySelector("input"), ul = caja.querySelector("ul");
      const sinT = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      const mostrar = () => {
        const q = sinT(inp.value.trim());
        const pts = x => { const n = sinT(x[1]); return (n.startsWith(q) ? 0 : n.split(/[\s(]+/).some(w => w.startsWith(q)) ? 2 : 4) + (tieneRelatos(x[0]) ? 0 : 1); };
        const hits = EQUIPOS.filter(e => !q || sinT(e[1]).includes(q)).sort((a, b) => q ? pts(a) - pts(b) : 0).slice(0, 6);
        ul.innerHTML = hits.map(([c, n]) => `<li data-c="${c}">${esc(n)}<small>${tieneRelatos(c) ? "" : "sin relatos aún"}</small></li>`).join("");
      };
      const elegir = c => { caja.remove(); tocado = true; centrar(items.findIndex(it => it.dataset.c === c), true); };
      inp.addEventListener("input", mostrar);
      inp.addEventListener("keydown", e => { if (e.key === "Enter") { const li = ul.querySelector("li"); if (li) elegir(li.dataset.c); } if (e.key === "Escape") caja.remove(); });
      ul.addEventListener("click", e => { const li = e.target.closest("li"); if (li) elegir(li.dataset.c); });
      mostrar(); inp.focus();
    });
    return {
      reiniciar() {
        items.forEach(it => it.classList.remove("sint"));
        p.querySelector(".sintonia").textContent = "Girá el dial";
        const caja = dialEl.querySelector(".busq"); if (caja) caja.remove();
      },
      centrarEn(c) {
        const i = items.findIndex(it => it.dataset.c === c); if (i < 0) return;
        centrar(i, false); items.forEach((it, k) => it.classList.toggle("sint", k === i));
        p.querySelector(".sintonia").innerHTML = `<b>●</b> ${esc(POR_COD[c].nombre)}`;
      }
    };
  }

  // ======================= YouTube / links =======================
  function idYouTube(url) {
    try { const u = new URL(url);
      if (u.hostname.includes("youtu.be")) return u.pathname.slice(1);
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/\/(live|embed|shorts)\/([\w-]{6,})/); return m ? m[2] : null;
    } catch { return null; }
  }
  const canalYouTube = url => { const m = (url || "").match(/youtube\.com\/channel\/(UC[\w-]+)/); return m ? m[1] : null; };
  const necesitaLink = r => !r.url || (r.tipo === "youtube" && !idYouTube(r.url) && !canalYouTube(r.url));

  // ======================= Estado =======================
  // La app es una sola pantalla que se va desplegando hacia abajo:
  //   bienvenida (hincha grande) → al elegir equipo se despliegan sus relatos y el hincha se achica
  //   → al elegir un relato se despliegan el reproductor y la sincronización.
  // st.pantalla: 0 = bienvenida, 1 = con un equipo elegido.
  let LOGO = "";
  const st = { cod: null, sel: -1, relatos: [], tvTipo: store.get("rpt.tvTipo", null), tvCanal: store.get("rpt.tvCanal", null), pantalla: 0 };
  const tvListo = () => !!(st.tvTipo && st.tvCanal);
  const claveMemoria = () => `${st.tvTipo || "?"}-${st.tvCanal || "?"}.${POR_COD[st.cod].id}.${st.relatos[st.sel].key}`;
  let agujaPrevia = null;
  // Cambia el dibujo del hincha por fundido: el viejo queda encima y se desvanece mientras aparece el nuevo
  function fundirHincha(svgNuevo) {
    const h = $("hinchaChico"); if (!h) return;
    h.querySelectorAll(".saliente").forEach(v => v.remove());   // si quedó uno a medio fundir, se va
    const viejo = h.querySelector("svg");
    h.insertAdjacentHTML("afterbegin", svgNuevo);
    if (!viejo) return;
    h.querySelector("svg").classList.add("entrante");
    viejo.classList.add("saliente");
    viejo.getBoundingClientRect();
    viejo.style.opacity = "0";
    setTimeout(() => viejo.remove(), 520);
  }
  // Cambia el contenido de un bloque y anima su altura de la vieja a la nueva
  // (así lo que está abajo, como el hincha, se mueve suave en vez de saltar)
  function suavizarAltura(el, cambiar) {
    const antes = el.offsetHeight;
    // si el contenido se achica, el navegador recorta el scroll de golpe: lo guardamos para devolverlo
    const pantalla = el.closest(".pantalla"), scroll = pantalla ? pantalla.scrollTop : 0;
    clearTimeout(el._suave);
    el.style.transition = ""; el.style.height = ""; el.style.overflow = "";
    cambiar();
    const despues = el.offsetHeight;
    if (Math.abs(antes - despues) < 2) return;
    el.style.overflow = "hidden"; el.style.height = antes + "px";
    if (pantalla) pantalla.scrollTop = scroll;
    el.getBoundingClientRect();
    el.style.transition = "height .45s ease-in-out";
    el.style.height = despues + "px";
    el._suave = setTimeout(() => { el.style.height = ""; el.style.overflow = ""; el.style.transition = ""; }, 470);
  }
  // Cierra un bloque achicándolo hasta altura 0 (lo inverso de desplegarAltura) y después lo oculta
  function plegarAltura(el, alTerminar) {
    el.style.overflow = "hidden"; el.style.height = el.offsetHeight + "px";
    el.getBoundingClientRect();
    el.style.transition = "height .4s ease-in, opacity .3s ease-in, margin .4s ease-in";
    el.style.height = "0px"; el.style.opacity = "0"; el.style.marginTop = "0px"; el.style.marginBottom = "0px";
    setTimeout(() => { el.hidden = true; el.removeAttribute("style"); if (alTerminar) alTerminar(); }, 420);
  }
  // Abre un bloque creciendo suave desde altura 0 hasta su altura real
  // (arranca cerrado ya mismo y mide en el cuadro siguiente, cuando ya tiene adentro el reproductor)
  function desplegarAltura(el) {
    el.style.overflow = "hidden"; el.style.height = "0px"; el.style.opacity = "0";
    requestAnimationFrame(() => {
      el.style.transition = "height .45s ease-out, opacity .3s ease-out";
      el.style.height = el.scrollHeight + "px"; el.style.opacity = "1";
      setTimeout(() => { el.style.height = ""; el.style.overflow = ""; el.style.transition = ""; }, 480);
    });
  }

  // ---------- Banner fijo: logo + dial ----------
  let dialCtl = null;
  function banner() {
    $("banner").innerHTML = `<button class="logo-btn" id="logoBtn" type="button" aria-label="Volver al inicio">${LOGO}</button>
      <div class="consigna-dial">Girá el dial o tocá la lupa para elegir tu equipo.</div>${dial(null)}`;
    dialCtl = activarDial($("banner"), null, c => { if (c !== st.cod || st.pantalla === 0) elegirEquipo(c); });
    $("logoBtn").onclick = volverAlInicio;
  }
  // Tocar el micrófono vuelve a la bienvenida: se pliegan los relatos y el hincha vuelve a ser grande
  function volverAlInicio() {
    if (st.pantalla === 0) return;
    window.RPTSync.desmontar();
    st.cod = null; st.sel = -1; agujaPrevia = null; st.pantalla = 0;
    aplicarTintas(null);
    dialCtl.reiniciar();
    $("p1").scrollTo({ top: 0, behavior: "smooth" });
    plegarAltura($("equipo"), () => { $("equipo").innerHTML = ""; });
    const h = $("hinchaChico");
    h.classList.remove("chico", "festejo"); fundirHincha(afiche(null, "¡VAMOS!")); hinchaTexto = "¡VAMOS!";
    const b = $("bajada"); b.hidden = false; desplegarAltura(b);
  }

  // ---------- Bienvenida: hincha grande y la bajada ----------
  function inicio() {
    aplicarTintas(null);
    $("c1").innerHTML = `
      <div class="equipo" id="equipo" hidden></div>
      <div class="afiche" id="hinchaChico">${afiche(null, "¡VAMOS!")}</div>
      <div class="bajada" id="bajada"><div class="t">Juega el amor de tu vida.<br>El relato lo elegís vos.</div></div>
      ${PIE}`;
  }

  // ---------- Al elegir equipo: se despliegan sus relatos y el hincha se achica con sus colores ----------
  function elegirEquipo(cod, sinAnimacion) {
    window.RPTSync.desmontar();
    const primeraVez = st.pantalla === 0;
    st.pantalla = 1;
    st.cod = cod; st.sel = -1; agujaPrevia = null;
    st.relatos = relatosDe(cod);
    aplicarTintas(cod);
    const e = POR_COD[cod];
    // el hincha se achica y se pone la camiseta del equipo
    const h = $("hinchaChico");
    h.classList.add("chico"); h.classList.remove("festejo");
    fundirHincha(afiche(cod, grito(cod))); hinchaTexto = grito(cod);
    // "Juega el amor de tu vida…" se va
    const b = $("bajada");
    if (!b.hidden) { if (sinAnimacion) b.hidden = true; else plegarAltura(b); }
    const eq = $("equipo");
    const armar = () => {
    eq.hidden = false;
    eq.innerHTML = `
      <div class="titulo"><h2>${esc(e.nombre)}${bandera(cod)}</h2><small id="cuenta"></small></div>
      <p class="consigna">Elegí quién te cuenta el partido.</p>
      <div id="lista"></div>
      <button class="agregar-btn" id="agregarBtn" type="button">+ Agregar un relato (radio o YouTube)</button>
      <form class="hoja" id="formAgregar" hidden>
        <label>Nombre del programa<input id="agNombre" required placeholder="Ej: La radio del barrio"></label>
        <label>Relator (opcional)<input id="agRelator" placeholder="Ej: Juan Pérez"></label>
        <label>Link (stream de radio o YouTube)<input id="agUrl" type="url" required placeholder="https://..."></label>
        <div class="botones"><button class="pri" type="submit">Guardar</button><button type="button" id="agCancelar">Cancelar</button></div>
        <p class="nota">Se guarda solo en este dispositivo.</p>
      </form>`;
    $("agregarBtn").onclick = () => { $("formAgregar").hidden = false; $("agregarBtn").hidden = true; $("agNombre").focus(); };
    $("agCancelar").onclick = () => { $("formAgregar").hidden = true; $("agregarBtn").hidden = false; };
    $("agUrl").oninput = () => $("agUrl").setCustomValidity("");
    $("formAgregar").onsubmit = ev => {
      ev.preventDefault();
      const nombre = $("agNombre").value.trim(), url = $("agUrl").value.trim();
      if (!nombre || !url) return;
      // solo links seguros (https): los http no suenan en una página segura y pueden ser espiados en el camino
      if (!/^https:\/\//i.test(url)) { $("agUrl").setCustomValidity("El link tiene que empezar con https://"); $("agUrl").reportValidity(); return; }
      const k = "rpt.propios." + e.id, lista = store.get(k, []);
      lista.push({ nombre, relator: $("agRelator").value.trim(), url, tipo: /youtu\.?be/i.test(url) ? "youtube" : "radio" });
      store.set(k, lista);
      st.relatos = relatosDe(cod);
      $("formAgregar").reset(); $("formAgregar").hidden = true; $("agregarBtn").hidden = false;
      elegirRelato(st.relatos.length - 1);
    };
    dibujarLista();
    };
    // la primera vez, los relatos se despliegan hacia abajo; si ya había un equipo,
    // cambia el contenido y la altura se acomoda suave (con más o menos radios)
    if (primeraVez) { armar(); if (!sinAnimacion) desplegarAltura(eq); }
    else suavizarAltura(eq, armar);
  }

  function dibujarLista() {
    const L = st.relatos;
    const abierto = $("detalle"); if (abierto) abierto.remove();   // lo desplegado debajo se vuelve a armar si hace falta
    $("cuenta").textContent = L.length ? `${L.length} relato${L.length === 1 ? "" : "s"}` : "";
    if (!L.length) {
      $("lista").innerHTML = `<p class="vacio">Todavía no hay relatos cargados para este equipo. Si conocés una radio o un canal que lo transmita, agregalo abajo.</p>`;
      return;
    }
    $("lista").innerHTML = `<div class="fmix"><span class="aguja-rel"></span>${L.map((r, i) => `
      <div class="mfila ${i === st.sel ? "sel" : ""}" data-i="${i}" role="button" tabindex="0">
        <span class="esc"></span>
        <span class="cont"><span class="num">${esc(nombreVisible(r))}</span>
          <span class="linea2"><span class="relator">Relato: ${esc(r.relator || "a confirmar")}</span><span class="medio">${esc(medioDe(r))}</span>
          ${r.propio ? `<button class="quitar" type="button" data-q="${i}">quitar</button>` : ""}</span></span></div>`).join("")}</div>`;
    $("lista").querySelectorAll(".mfila").forEach(f => {
      const i = +f.dataset.i;
      f.addEventListener("click", ev => { if (ev.target.closest(".quitar")) return; elegirRelato(i); });
      f.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); elegirRelato(i); } });
    });
    $("lista").querySelectorAll(".quitar").forEach(b => b.addEventListener("click", () => quitarPropio(st.relatos[+b.dataset.q])));
    ajustarNombres();
    moverAguja();
  }

  function quitarPropio(r) {
    const e = POR_COD[st.cod], k = "rpt.propios." + e.id, lista = store.get(k, []);
    lista.splice(Number(r.key.slice(1)), 1); store.set(k, lista);
    window.RPTSync.desmontar();
    st.sel = -1; st.relatos = relatosDe(st.cod);
    dibujarLista();
  }

  // ---------- Escuchar y sincronizar: se despliega debajo del relato elegido ----------
  function elegirRelato(i, demo, reabrir) {
    // tocar el relato que ya está abierto lo cierra (y lo de abajo sube suave)
    if (i === st.sel && $("detalle") && !demo && !reabrir) {
      window.RPTSync.desmontar();
      suavizarAltura($("equipo"), () => { st.sel = -1; dibujarLista(); });
      hincha(grito(st.cod));
      return;
    }
    // si ya había otro relato abierto, se cambia el contenido y la altura se acomoda suave;
    // si no había ninguno, se despliega desde cero
    if ($("detalle") && !demo) suavizarAltura($("equipo"), () => armarRelato(i));
    else { armarRelato(i, demo); if (!demo) desplegarAltura($("detalle")); }
    // la pantalla se desliza sola hasta mostrar lo que se abrió
    const pantalla = $("p1"), det = $("detalle");
    requestAnimationFrame(() => pantalla.scrollTo({ top: det.getBoundingClientRect().top - pantalla.getBoundingClientRect().top + pantalla.scrollTop - 10, behavior: demo ? "auto" : "smooth" }));
  }

  function armarRelato(i, demo) {
    window.RPTSync.desmontar();
    st.sel = i;
    dibujarLista();
    hincha(grito(st.cod));
    const r = st.relatos[i];
    // se abre debajo de toda la lista: el dial lateral y las otras radios quedan donde están
    // (el hincha chico queda siempre más abajo, fuera de este bloque)
    $("lista").insertAdjacentHTML("afterend", `<div class="detalle" id="detalle">
      <div class="hoja" id="pegar" hidden></div>
      <div class="reproductor" id="reproductor" hidden></div>
      <div id="zona"></div>
    </div>`);
    if (demo) return;
    if (necesitaLink(r)) {
      const p = $("pegar"); p.hidden = false;
      p.innerHTML = `<div class="msg">Falta el link</div>
        <div class="det">${r.tipo === "youtube" ? "Pegá el link de la transmisión en vivo de hoy (youtube.com/watch?v=… o youtube.com/live/…)." : "Todavía no tenemos el link del stream de esta radio. Si lo tenés, pegalo acá."}</div>
        <label style="margin-top:10px">Link<input id="pegarUrl" type="url" placeholder="https://..."></label>
        <div class="det" id="pegarAviso" hidden></div>
        <div class="botones"><button class="pri" type="button" id="pegarOk">Usar este link</button></div>`;
      const avisar = t => { const a = $("pegarAviso"); a.textContent = t; a.hidden = false; $("pegarUrl").focus(); };
      $("pegarOk").onclick = () => {
        const url = $("pegarUrl").value.trim();
        if (!/^https?:\/\//i.test(url)) return avisar("El link tiene que empezar con https://");
        // Un link de canal tipo youtube.com/@nombre no se puede abrir directo: hace falta el del vivo
        if (r.tipo === "youtube" && !idYouTube(url) && !canalYouTube(url))
          return avisar("Ese es el link del canal. Entrá al vivo y copiá el link de esa transmisión.");
        // Una página https no puede reproducir un stream http
        if (r.tipo !== "youtube" && location.protocol === "https:" && /^http:/i.test(url))
          return avisar("Este link empieza con http:// y el navegador no lo deja sonar. Buscá la versión https://");
        store.set(`rpt.link.${POR_COD[st.cod].id}.${r.key}`, url);
        st.relatos = relatosDe(st.cod);
        elegirRelato(i, false, true);
      };
      return;
    }
    montarRelato();
  }

  function montarRelato() {
    const r = st.relatos[st.sel];
    const datos = { ...r };
    if (r.tipo === "youtube") {
      const v = idYouTube(r.url);
      // youtube-nocookie.com: la versión de YouTube que no deja cookies de seguimiento hasta que se reproduce
      const yt = "https://www.youtube-nocookie.com/embed/";
      datos.embed = v ? `${yt}${v}` : `${yt}live_stream?channel=${canalYouTube(r.url)}`;
    }
    $("reproductor").hidden = false;
    zonaLista();
    window.RPTSync.montar($("reproductor"), datos, claveMemoria(), ui);
  }
  // El hincha chico de abajo cambia según el momento
  let hinchaTexto = "¡VAMOS!";
  function hincha(texto, festejo) {
    const h = $("hinchaChico"); if (!h) return;
    h.classList.toggle("festejo", !!festejo);
    if (hinchaTexto === texto) return;
    hinchaTexto = texto;
    fundirHincha(afiche(st.cod, texto));
  }

  // ---------- Zona de sincronización (debajo del reproductor) ----------
  // Cómo ve el partido: primero el tipo de servicio, después el canal
  // Dibujitos de línea para cada forma de ver el partido
  const ICONO_TV = {
    // cable coaxial: el cable curvo, la virola, la tuerca y el pinche
    cable: `<g transform="translate(0 -3)"><path d="M2 19c3 0 4-4 7-4"/><rect x="9" y="12.5" width="3.5" height="5" rx=".6"/><rect x="12.5" y="10.5" width="4.5" height="9" rx="1"/><path d="M12.5 15h4.5M17 15h4.5"/></g>`,
    // decodificador tipo Flow: la cajita con su luz y la señal arriba
    streaming: `<g transform="translate(0 -1)"><rect x="3.5" y="12" width="17" height="8" rx="2"/><circle cx="7" cy="16" r=".9" fill="currentColor" stroke="none"/><path d="M10.5 16h6.5M9 8.2a4.2 4.2 0 0 1 6 0M6.8 5.8a7.4 7.4 0 0 1 10.4 0"/></g>`,
    // antena satelital tipo DirecTV: el plato, el brazo con el LNB y el soporte
    satelital: `<path d="M4.5 4.5a10 10 0 0 0 12 12z"/><path d="M10.5 10.5l6-6"/><circle cx="17.6" cy="3.4" r="1.3"/><path d="M10 14.5V21M6.5 21h7"/>`
  };
  const iconoTV = v => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO_TV[v]}</svg>`;
  const TV_TIPO = [["cable", "Cable"], ["streaming", "Streaming"], ["satelital", "Satelital"]];
  const TV_CANAL = [["tnt", "TNT Sports"], ["espn", "ESPN Premium"], ["tyc", "TyC Sports"], ["disney", "Disney+"]];
  // Ajuste fino (solo después de sincronizar): ◀◀ atrasa el relato, ▶▶ lo adelanta, de a medio segundo
  const REBOBINAR = `<svg viewBox="0 0 30 20"><path d="M14 3v14L3 10zM27 3v14L16 10z" fill="currentColor"/></svg>`;
  const ADELANTAR = `<svg viewBox="0 0 30 20"><path d="M3 3v14l11-7zM16 3v14l11-7z" fill="currentColor"/></svg>`;
  const textoContador = s => s === 0 ? "0,0 s" : `${s > 0 ? "−" : "+"}${Math.abs(s).toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  const ajusteHTML = () => `<div class="ajuste">
      <div class="fila">
        <button type="button" class="tecla" data-aj="0.5" aria-label="Atrasar el relato medio segundo">${REBOBINAR}</button>
        <div class="contador" id="contador">${textoContador(ajusteTotal)}</div>
        <button type="button" class="tecla" data-aj="-0.5" aria-label="Adelantar el relato medio segundo">${ADELANTAR}</button>
      </div>
      <div class="rotulos"><span>Atrasar relato</span><span>ajuste</span><span>Adelantar relato</span></div>
    </div>`;
  let ajusteTotal = 0;   // lo que el usuario movió a mano desde la última sincronización (positivo = atrasado)
  function conectarAjuste() {
    $("zona").querySelectorAll("[data-aj]").forEach(b => b.onclick = () => window.RPTSync.ajusteManual(Number(b.dataset.aj)));
  }
  let memoriaTexto = "";
  function zonaLista() {
    const chips = (lista, actual, grupo, clase) => `<div class="chips ${clase || ""}" role="radiogroup">${lista.map(([v, n, nota]) =>
      `<button type="button" class="chip ${v === actual ? "sel" : ""}" data-g="${grupo}" data-v="${v}" role="radio" aria-checked="${v === actual}">${ICONO_TV[v] ? iconoTV(v) : grupo === "canal" ? `<span class="ico punto ${v}" aria-hidden="true"></span>` : ""}${n}${nota ? `<small>${nota}</small>` : ""}</button>`).join("")}</div>`;
    const listo = tvListo();
    // Cada paso aparece desplegándose recién cuando se elige el anterior: tipo → canal → Sincronizar
    const abrir = zonaLista.abrirCanales, abrirSync = zonaLista.abrirSync;
    zonaLista.abrirCanales = zonaLista.abrirSync = false;
    $("zona").innerHTML = `
      <div class="campo">¿Cómo ves el partido?${chips(TV_TIPO, st.tvTipo, "tipo")}</div>
      ${st.tvTipo ? `<div class="campo canales ${abrir ? "desplegar" : ""}">¿En qué canal?${chips(TV_CANAL, st.tvCanal, "canal", "dos")}</div>` : ""}
      ${listo ? `<div class="${abrirSync ? "desplegar" : ""}"><button class="sync" id="syncBtn" type="button">Sincronizar</button></div>` : ""}
      <div class="mem" id="mem">${esc(memoriaTexto)}</div>`;
    $("zona").querySelectorAll(".chip").forEach(b => b.onclick = () => {
      if (b.dataset.g === "tipo") { zonaLista.abrirCanales = !st.tvTipo; st.tvTipo = b.dataset.v; store.set("rpt.tvTipo", st.tvTipo); }
      else { zonaLista.abrirSync = !st.tvCanal; st.tvCanal = b.dataset.v; store.set("rpt.tvCanal", st.tvCanal); }
      window.RPTSync.cambiarClave(claveMemoria());
      zonaLista();
    });
    if (listo) $("syncBtn").onclick = () => window.RPTSync.sincronizar(ui);
  }
  const AFICHE_PASO = { 0: "OÍDO", 1: "OÍDO", 2: "SHHH", 3: "UFFF" };
  /* Barra de carga única para toda la sincronización: arranca vacía, se llena de a una
     pelotita sincronizada con lo que va pasando y nunca vuelve para atrás.
       paso 1 escuchar la tele ........ 0% → 35%
       paso 2 escuchar el relato ...... 35% → 70%
       la IA compara ................. 70% → 85% (avanza despacio mientras trabaja)
       paso 3 (si hace falta) ........ 85% → 98%
       ¡listo! ....................... 100%                                                    */
  let avance = 0, tramo = [0, 0], goteo = null;
  function pintarBarra() {
    const b = $("asBarra"); if (!b) return;
    b.style.width = (avance * 100).toFixed(2) + "%";   // se llena de corrido, como una barra de progreso
  }
  const subirA = x => { avance = Math.max(avance, Math.min(1, x)); pintarBarra(); };
  function definirTramo(n, texto) {
    clearInterval(goteo); goteo = null;
    if (n === 1) tramo = [0, .35];
    else if (n === 2 && /compar/i.test(texto)) {
      tramo = [.70, .85];
      subirA(.70);
      goteo = setInterval(() => subirA(avance + (.85 - avance) * .04), 300);   // la IA no informa avance: se acerca de a poco
    }
    else if (n === 2) tramo = [.35, .70];
    else if (n === 3) tramo = [.85, .98];
    else tramo = [avance, avance];
  }
  function zonaAsistente() {
    if ($("asMsg")) return;
    avance = 0; tramo = [0, 0];
    $("zona").innerHTML = `
      <div class="hoja" id="asistente">
        <div class="pasos" id="asPasos"><div>1 · Tele</div><div>2 · Relato</div><div>3 · Comparar</div></div>
        <div class="msg" id="asMsg"></div>
        <div class="trama" id="asTrama"><div id="asBarra"></div></div>
        <p class="nota" id="asDescarga" hidden></p>
        <p class="aviso" id="asAviso" hidden></p>
        <div class="escucha" id="asEscucha" hidden></div>
        <div class="botones"><button class="pri" type="button" id="asContinuar" hidden></button><button type="button" id="asCancelar">Cancelar</button></div>
      </div>`;
    $("asContinuar").onclick = () => { $("asContinuar").hidden = true; const r = continuar; continuar = null; if (r) r(); };
    $("asCancelar").onclick = () => { window.RPTSync.cancelar(); const r = continuar; continuar = null; if (r) r(); };
  }
  let continuar = null, pasoAfiche = -1;
  function marcarPaso(n) {
    $("asPasos").querySelectorAll("div").forEach((d, i) => { d.className = i + 1 < n ? "ok" : i + 1 === n ? "act" : ""; });
    hincha(AFICHE_PASO[n] || "OÍDO");
  }

  // Lo que el asistente de sync.js le va contando a la pantalla
  const ui = {
    paso(n, texto) {
      zonaAsistente(); marcarPaso(n);
      $("asMsg").textContent = texto;
      $("asContinuar").hidden = true; $("asCancelar").hidden = false;
      definirTramo(n, texto);
      pintarBarra();
    },
    progreso(p) { subirA(tramo[0] + p * (tramo[1] - tramo[0])); },   // de a una pelotita entera
    descarga(p, total) {
      const d = $("asDescarga"); if (!d) return;
      d.hidden = p >= 1;
      d.textContent = `Descargando la IA (solo la primera vez, ~${Math.round(total / 1048576)} MB): ${Math.round(p * 100)}%`;
    },
    aviso(t) {
      const a = $("asAviso");
      if (a) { a.hidden = !t; a.textContent = t || ""; }
      else { memoriaTexto = t || memoriaTexto; const m = $("mem"); if (m) m.textContent = t; }
    },
    texto(cual, t, agregar) {
      const e = $("asEscucha"); if (!e) return;
      e.hidden = false;
      const previo = e.dataset[cual] || "";
      e.dataset[cual] = agregar ? (previo + " " + t) : t;
      const corto = s => (s || "").trim().split(/\s+/).slice(-14).join(" ");
      e.innerHTML = (e.dataset.tele ? `TELE: <b>"…${esc(corto(e.dataset.tele))}"</b><br>` : "") + (e.dataset.relato ? `RELATO: <b>"…${esc(corto(e.dataset.relato))}"</b>` : "");
    },
    esperarContinuar(n, html, etiqueta) {
      zonaAsistente(); marcarPaso(n);
      $("asMsg").innerHTML = html;
      clearInterval(goteo); goteo = null;   // mientras espera al usuario, la barra queda quieta
      const b = $("asContinuar"); b.textContent = etiqueta; b.hidden = false; b.focus();
      return new Promise(res => { continuar = res; });
    },
    fin(ok, html, advertencia) {
      clearInterval(goteo); goteo = null;
      // si salió bien, primero se completan todas las pelotitas y después aparece el ¡GOOOL!
      if (ok && $("asBarra")) { subirA(1); setTimeout(() => ui.mostrarFin(ok, html, advertencia), 650); }
      else ui.mostrarFin(ok, html, advertencia);
    },
    mostrarFin(ok, html, advertencia) {
      pasoAfiche = -1;
      if (ok && !advertencia) {
        hincha("GOOOL", true);
        ajusteTotal = 0;
        $("zona").innerHTML = `
          <div class="listo"><div class="t" id="listoTitulo">¡Sincronizado!</div><div class="s">${html.replace(/^¡Sincronizado!\s*/, "").replace("<br><small>", "<small>")}</div></div>
          <div class="desplegar">${ajusteHTML()}</div>
          <div class="mem" id="mem">${esc(memoriaTexto)}</div>
          <button class="sync chica" id="otraVez" type="button">Volver a sincronizar</button>`;
        pintarConBandera($("listoTitulo"), st.cod);
      } else {
        hincha(grito(st.cod));
        $("zona").innerHTML = `
          <div class="hoja"><div class="det">${html}</div>
            <div class="botones"><button class="pri" type="button" id="otraVez">Probar de nuevo</button></div></div>
          <div class="mem" id="mem">${esc(memoriaTexto)}</div>`;
      }
      $("otraVez").onclick = () => window.RPTSync.sincronizar(ui);
      conectarAjuste();
    },
    // sync.js avisa cada ajuste a mano que logró aplicar
    ajustado(paso) {
      ajusteTotal = Math.round((ajusteTotal + paso) * 10) / 10;
      const c = $("contador"); if (c) c.textContent = textoContador(ajusteTotal);
    },
    memoria(dato) {
      memoriaTexto = dato
        ? `Recordado para este relato: ${(Math.round(Math.abs(dato.adelanto) * 10) / 10).toLocaleString("es-AR")} s ${dato.adelanto >= 0 ? "adelantado" : "atrasado"} respecto de tu tele (${dato.n} ${dato.n === 1 ? "vez" : "veces"}).`
        : "Primera vez con este relato: tocá Sincronizar con la tele sonando.";
      const m = $("mem"); if (m) m.textContent = memoriaTexto;
    }
  };

  // ---------- Detalles ----------
  function moverAguja() {
    const lista = document.querySelector("#lista .fmix"); if (!lista) return;
    const ag = lista.querySelector(".aguja-rel"), sel = lista.querySelector(".mfila.sel");
    if (!sel) { ag.style.opacity = 0; agujaPrevia = null; return; }
    const destino = sel.offsetTop + sel.offsetHeight / 2;
    ag.style.transition = "none"; ag.style.top = (agujaPrevia ?? 0) + "px"; ag.style.opacity = 1;
    ag.getBoundingClientRect(); ag.style.transition = "";
    requestAnimationFrame(() => { ag.style.top = destino + "px"; });
    agujaPrevia = destino;
  }
  function ajustarNombres() {
    const ajustar = () => document.querySelectorAll(".mfila .num").forEach(el => {
      let fs = 26; el.style.fontSize = fs + "px";
      while (el.scrollWidth > el.clientWidth + 1 && fs > 17) { fs -= 1; el.style.fontSize = fs + "px"; }
    });
    ajustar();
    if (document.fonts) document.fonts.ready.then(ajustar);
  }

  // El nombre del relato elegido (pantalla 3) también se achica para entrar en una línea

  // ======================= Arranque =======================
  // Parámetros para probar diseño: ?fuente=Nombre+de+Google+Fonts  ?eq=BOC  ?demo
  const P = new URLSearchParams(location.search);
  if (P.get("fuente")) {
    const fam = P.get("fuente");
    const l = document.createElement("link"); l.rel = "stylesheet";
    // sin pedir pesos: algunas fuentes solo tienen uno y el pedido fallaría
    l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fam).replace(/%20/g, "+")}&display=swap`;
    document.head.appendChild(l);
    document.documentElement.style.setProperty("--chica", `"${fam}", monospace`);
  }
  fetch("logo.svg").then(r => r.text()).catch(() => "").then(svg => {
    LOGO = `<div class="logo" role="img" aria-label="Relator del Pueblo">${svg}</div>`;
    const eq = P.get("eq");
    banner();
    inicio();
    // Por si el navegador intenta correr el visor (por ejemplo al enfocar un campo), lo volvemos a su lugar
    const visor = document.querySelector(".visor");
    visor.addEventListener("scroll", () => { if (visor.scrollLeft) visor.scrollLeft = 0; });
    if (eq && POR_COD[eq]) {
      elegirEquipo(eq, true);
      requestAnimationFrame(() => dialCtl.centrarEn(eq));
      if (P.get("demo") === "fin") {   // muestra la pantalla de "¡Sincronizado!" sin usar el micrófono (para probar el diseño)
        elegirRelato(Number(P.get("i") || 0));
        ui.mostrarFin(true, "¡Sincronizado! El relato venía <strong>12,4 s</strong> adelantado.");
      } else if (P.get("demo") !== null) {   // muestra un relato elegido sin cargar el reproductor
        elegirRelato(1, true); zonaLista(); ui.memoria({ adelanto: 12.4, n: 2 });
      }
    }
  });
})();
</script>
</body>
</html>
```

### `relatos.js`

```javascript
/*
  Relator del Pueblo — lista de equipos y relatos.

  Este archivo es el único que hace falta tocar para sumar o corregir relatos.
  Cualquiera puede proponer cambios acá sin saber programar mucho.

  Cada relato tiene:
    nombre : cómo se muestra en la app
    relator: quién relata (opcional)
    tipo   : "radio" (stream de audio directo) o "youtube"
    url    : link del stream de radio, del vivo de YouTube o del canal
    lugar  : "cancha" o "estudio" (dónde suele relatar; ayuda a saber si irá adelantado)
    verificar: true si el link todavía no fue confirmado

  Los equipos con "activo: false" se muestran en gris hasta que tengan relatos.
  "forma" es la silueta aproximada del escudo real: clasico, recto, espanol, frances,
  tresPicos, redondo, circulo, ovalo, cuadrado, globo, arco o escudoU. Si alguna no se parece, se corrige aca.
*/

window.RPT_EQUIPOS = [
  { id: "aldosivi", nombre: "Aldosivi", corto: "ALD", forma: "redondo", activo: false, escudo: { tipo: "bastones", colores: ["#00843d", "#ffd100"] } },
  { id: "argentinos", nombre: "Argentinos Juniors", corto: "ARG", forma: "circulo", activo: false, escudo: { tipo: "liso", colores: ["#d6202a", "#ffffff"] } },
  { id: "atl-tucuman", nombre: "Atlético Tucumán", corto: "ATU", forma: "recto", activo: false, escudo: { tipo: "bastones", colores: ["#5bb5e6", "#ffffff"] } },
  { id: "banfield", nombre: "Banfield", corto: "BAN", forma: "recto", activo: false, escudo: { tipo: "bastones", colores: ["#00703c", "#ffffff"] } },
  { id: "barracas", nombre: "Barracas Central", corto: "BAR", forma: "arco", activo: false, escudo: { tipo: "bastones", colores: ["#c8102e", "#ffffff"] } },
  { id: "belgrano", nombre: "Belgrano", corto: "BEL", forma: "circulo", activo: false, escudo: { tipo: "liso", colores: ["#6ec1f0", "#ffffff"] } },
  {
    id: "boca", nombre: "Boca Juniors", corto: "BOC", forma: "escudoU", activo: true,
    escudo: { tipo: "franja-h", colores: ["#0b3d91", "#f5c400"] },
    relatos: [
      { nombre: "Radio Del Plata (AM 1030)", relator: "Daniel Mollo", tipo: "radio", url: "https://streaming01.shockmedia.com.ar:10217/stream", lugar: "cancha", verificar: false },
      { nombre: "Planeta Boca Juniors", relator: "Luciano Cofano", tipo: "youtube", url: "https://www.youtube.com/channel/UCKLmFYyYG40mSkamRNcMXRw", lugar: "estudio", verificar: false }
    ]
  },
  { id: "central-cordoba", nombre: "Central Córdoba", corto: "CCO", forma: "clasico", activo: false, escudo: { tipo: "bastones", colores: ["#111111", "#ffffff"] } },
  { id: "defensa", nombre: "Defensa y Justicia", corto: "DYJ", forma: "espanol", activo: false, escudo: { tipo: "mitad", colores: ["#ffd400", "#00804a"] } },
  { id: "riestra", nombre: "Deportivo Riestra", corto: "RIE", forma: "recto", activo: false, escudo: { tipo: "franja-h", colores: ["#ffffff", "#111111"] } },
  { id: "estudiantes-lp", nombre: "Estudiantes (LP)", corto: "EST", forma: "recto", activo: false, escudo: { tipo: "bastones", colores: ["#d1001f", "#ffffff"] } },
  { id: "estudiantes-rc", nombre: "Estudiantes (RC)", corto: "ERC", forma: "cuadrado", activo: false, escudo: { tipo: "franja-h", colores: ["#7cc7ec", "#ffffff"] } },
  {
    id: "gimnasia-lp", nombre: "Gimnasia (LP)", corto: "GEL", forma: "circulo", activo: true, escudo: { tipo: "franja-h", colores: ["#ffffff", "#0b2b6b"] },
    relatos: [
      { nombre: "Radio Revolución (FM 98.9)", relator: "Alberto Raimundi", tipo: "radio", url: "https://streaming01.shockmedia.com.ar/9878/stream", lugar: "cancha", verificar: false },
      { nombre: "La Última Jugada (Keops FM 90.1)", relator: "Claudio Cardoso", tipo: "radio", url: "https://streaming2.locucionar.com/proxy/keopsfm?mp=/stream", lugar: "cancha", verificar: false }
    ]
  },
  { id: "gimnasia-mza", nombre: "Gimnasia (Mendoza)", corto: "GIM", forma: "recto", activo: false, escudo: { tipo: "bastones", colores: ["#111111", "#ffffff"] } },
  { id: "huracan", nombre: "Huracán", corto: "HUR", forma: "globo", activo: false, escudo: { tipo: "liso", colores: ["#d0021b", "#ffffff"] } },
  {
    id: "independiente", nombre: "Independiente", corto: "IND", forma: "tresPicos", activo: true,
    escudo: { tipo: "liso", colores: ["#d0021b", "#ffffff"] },
    relatos: [
      { nombre: "Muy Independiente", relator: "", tipo: "youtube", url: "https://www.youtube.com/channel/UCakYe1P-halMxM747KHAhZA", lugar: "estudio", verificar: false },
      { nombre: "Fútbol al Rojo Vivo", relator: "", tipo: "youtube", url: "https://www.youtube.com/channel/UCkA_hDtd5UeiBIxiWsJ8HCg", lugar: "estudio", verificar: false }
    ]
  },
  { id: "ind-rivadavia", nombre: "Independiente Rivadavia", corto: "IRM", forma: "circulo", activo: false, escudo: { tipo: "liso", colores: ["#0b2b6b", "#ffffff"] } },
  {
    id: "instituto", nombre: "Instituto", corto: "INS", forma: "recto", activo: true, escudo: { tipo: "bastones", colores: ["#d0021b", "#ffffff"] },
    relatos: [
      { nombre: "La Cadena del Gol (Cadena 3)", relator: "", tipo: "radio", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/radio3.mp3", lugar: "cancha", verificar: false },
      { nombre: "Sucesos (FM 104.7)", relator: "", tipo: "radio", url: "https://streaming.dainusradio.com:2341/stream/1/", lugar: "cancha", verificar: true }
    ]
  },
  { id: "lanus", nombre: "Lanús", corto: "LAN", forma: "circulo", activo: false, escudo: { tipo: "liso", colores: ["#7a1f2b", "#ffffff"] } },
  { id: "newells", nombre: "Newell's Old Boys", corto: "NOB", forma: "recto", activo: false, escudo: { tipo: "mitad", colores: ["#111111", "#d0021b"] } },
  {
    id: "platense", nombre: "Platense", corto: "PLA", forma: "recto", activo: true, escudo: { tipo: "franja-h", colores: ["#ffffff", "#5a3a22"] },
    // Medios partidarios según el listado oficial del club (cap.org.ar/medios-partidarios)
    relatos: [
      { nombre: "Deportense (AM 680)", relator: "Jhonatan Sluzker", tipo: "radio", url: "", lugar: "cancha", verificar: true },
      // Cadena Uno solo transmite con video: suena bien pero gasta muchos datos en el celular
      { nombre: "Platense de Primera (AM 1240)", relator: "Alejandro Rodríguez", tipo: "radio", url: "https://tv.streamcasthd.com:3008/live/cadenaunoam1240live.m3u8", lugar: "cancha", verificar: true },
      { nombre: "Platense a lo Ancho (Web)", relator: "", tipo: "radio", url: "", lugar: "cancha", verificar: true }
    ]
  },
  {
    id: "racing", nombre: "Racing Club", corto: "RAC", forma: "recto", activo: true,
    escudo: { tipo: "bastones", colores: ["#6cc4ee", "#ffffff"] },
    relatos: [
      { nombre: "Racing 24 Radio Online", relator: "Ramiro Gregorio", tipo: "radio", url: "https://streaming1.locucionar.com/proxy/racing24?mp=/stream", lugar: "cancha", verificar: false },
      { nombre: "Esperanza Racinguista", relator: "", tipo: "youtube", url: "https://www.youtube.com/channel/UCoFWjmGI2F8VLVO2xKNbHcw", lugar: "cancha", verificar: false },
      { nombre: "Racing Sport (FM 100.5 / AM 1380)", relator: "", tipo: "radio", url: "", lugar: "cancha", verificar: true }
    ]
  },
  {
    id: "river", nombre: "River Plate", corto: "RIV", forma: "redondo", activo: true,
    escudo: { tipo: "banda", colores: ["#ffffff", "#e30613"] },
    relatos: [
      // En 2026 Costa Febre relata a River por El Destape (según La Nación, enero 2026). Más Radio 107.5 ya no transmite.
      { nombre: "El Destape Radio (AM 1070)", relator: "Lito Costa Febre", tipo: "radio", url: "https://live-ar1.cdnrad.com/hls/radio-2123/live.m3u8", lugar: "cancha", verificar: false },
      { nombre: "Costa Febre Monumental", relator: "Lito Costa Febre", tipo: "youtube", url: "https://www.youtube.com/channel/UCzbLuIuaZLt7JhJ_aI6mMXA", lugar: "cancha", verificar: false },
      { nombre: "La Página Millonaria", relator: "Renzo Pantich",tipo: "youtube", url: "https://www.youtube.com/channel/UCCFy6nNa53k6NyFHTZrFHRw", lugar: "cancha", verificar: false }
    ]
  },
  {
    id: "rosario-central", nombre: "Rosario Central", corto: "ROS", forma: "circulo", activo: true, escudo: { tipo: "bastones", colores: ["#0b3d91", "#f5c400"] },
    relatos: [
      { nombre: "Estadio 3 (Cadena 3 Rosario, FM 100.1)", relator: "Emmanuel \"Gato\" Greco", tipo: "radio", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/c3rosario.mp3", lugar: "cancha", verificar: false },
      { nombre: "Radio 2 Rosario (AM 1230)", relator: "", tipo: "radio", url: "https://streaming320tb.locucionar.com/proxy/radio2?mp=/stream", lugar: "cancha", verificar: false },
      { nombre: "Radio Nacional Rosario (AM 1300)", relator: "", tipo: "radio", url: "https://sa.mp3.icecast.magma.edge-access.net/sc_rad5", lugar: "cancha", verificar: true }
    ]
  },
  {
    id: "san-lorenzo", nombre: "San Lorenzo", corto: "SLO", forma: "circulo", activo: true,
    escudo: { tipo: "bastones", colores: ["#0a2a6b", "#d0021b"] },
    relatos: [
      { nombre: "Equipo Desafío Radio", relator: "Maxi Berardo", tipo: "youtube", url: "https://www.youtube.com/channel/UCAgGq6sf2YRVqycl_DDYmVA", lugar: "estudio", verificar: false },
      { nombre: "A todo San Lorenzo (FM 87.9 / AM 1490)", relator: "", tipo: "radio", url: "", lugar: "cancha", verificar: true }
    ]
  },
  { id: "sarmiento", nombre: "Sarmiento", corto: "SAR", forma: "recto", activo: false, escudo: { tipo: "liso", colores: ["#007a3d", "#ffffff"] } },
  { id: "talleres", nombre: "Talleres", corto: "TAL", forma: "recto", activo: false, escudo: { tipo: "bastones", colores: ["#0a2a6b", "#ffffff"] } },
  { id: "tigre", nombre: "Tigre", corto: "TIG", forma: "recto", activo: false, escudo: { tipo: "franja-h", colores: ["#0b2b6b", "#d0021b"] } },
  { id: "union", nombre: "Unión", corto: "UNI", forma: "recto", activo: false, escudo: { tipo: "bastones", colores: ["#d0021b", "#ffffff"] } },
  {
    id: "velez", nombre: "Vélez Sarsfield", corto: "VEL", forma: "recto", activo: true, escudo: { tipo: "v", colores: ["#ffffff", "#0b3d91"] },
    relatos: [
      { nombre: "El Show de Vélez", relator: "", tipo: "youtube", url: "https://www.youtube.com/channel/UCW2lvHKcxz4fmIVdCCY3srA", lugar: "cancha", verificar: false },
      { nombre: "Vélez Digital", relator: "", tipo: "youtube", url: "https://www.youtube.com/channel/UCSKIGUQugcbjN4UMfZea77g", lugar: "cancha", verificar: false },
      { nombre: "Vélez 670 (AM 670)", relator: "", tipo: "radio", url: "", lugar: "estudio", verificar: true }
    ]
  }
];
```

### `sync.js`

```javascript
/*
  Relator del Pueblo — Sincronización.

  Cómo funciona (resumen para quien quiera mejorarlo):
    Paso 1  La tele suena, el relato está en pausa. Grabamos ~20 s de la tele.
    Paso 2  La tele en silencio. El relato suena por el parlante del dispositivo
            desde donde quedó pausado. Grabamos ~20 s del relato.
            -> Si con eso ya hay coincidencias claras, listo.
    Paso 3  (si hace falta) La tele vuelve a sonar. Grabamos de a 10 s hasta 60 s
            y vamos comparando, porque si el relato va adelantado la tele
            "llega" a esa jugada unos segundos después.

  Cada palabra de la tele tiene la hora del reloj del dispositivo (T) y cada
  palabra del relato tiene la posición del reproductor (P). Buscamos el X = T - P
  en el que más coinciden (ver motor.js). Después ponemos el relato en la
  posición (ahora - X).
*/
(function () {
  "use strict";
  const ahora = () => performance.now() / 1000;
  // ======================= Pantalla encendida =======================
  // Mientras suena un relato de YouTube (YouTube se pausa si se apaga la pantalla) o durante la
  // sincronización (hay que tocar botones y usar el micrófono), le pedimos al celular que no apague la pantalla.
  const pantalla = { motivos: new Set(), lock: null, pidiendo: false };
  async function pedirPantalla() {
    if (!("wakeLock" in navigator) || pantalla.lock || pantalla.pidiendo || !pantalla.motivos.size || document.visibilityState !== "visible") return;
    pantalla.pidiendo = true;
    try {
      const l = await navigator.wakeLock.request("screen");
      l.addEventListener("release", () => { if (pantalla.lock === l) pantalla.lock = null; });
      if (pantalla.motivos.size) pantalla.lock = l; else l.release().catch(() => {});
    } catch {} finally { pantalla.pidiendo = false; }
  }
  function mantenerPantalla(motivo, si) {
    if (si) pantalla.motivos.add(motivo); else pantalla.motivos.delete(motivo);
    if (pantalla.motivos.size) pedirPantalla();
    else if (pantalla.lock) { pantalla.lock.release().catch(() => {}); pantalla.lock = null; }
  }
  // el celular suelta el pedido al pasar a otra app; al volver lo pedimos de nuevo si sigue haciendo falta
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pedirPantalla(); });

  // ======================= Controles en la pantalla bloqueada =======================
  // Le cuenta al celular qué radio está sonando: aparece en la pantalla bloqueada con play/pausa,
  // y el sistema la trata como música (es menos probable que la corte para ahorrar batería).
  function controlesBloqueo(relato, audio) {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const frecuencia = (relato.nombre.match(/\(([^)]*)\)/) || [, ""])[1];
    try {
      ms.metadata = new MediaMetadata({
        title: relato.nombre.replace(/\s*\([^)]*\)\s*/g, " ").trim(),
        artist: [relato.relator, frecuencia].filter(Boolean).join(" · ") || "Radio",
        album: "Relator del Pueblo",
        artwork: [{ src: new URL("icono-512.png", location.href).href, sizes: "512x512", type: "image/png" }]
      });
      ms.setActionHandler("play", () => audio.play().catch(() => {}));
      ms.setActionHandler("pause", () => audio.pause());
      ms.setActionHandler("stop", () => audio.pause());
    } catch {}
    audioBloqueo = audio;
    // solo informa el reproductor que está en pantalla (el que se cierra avisa "pausa" al irse, y eso no cuenta)
    audio.addEventListener("playing", () => { if (audioBloqueo === audio) ms.playbackState = "playing"; });
    audio.addEventListener("pause", () => { if (audioBloqueo === audio) ms.playbackState = "paused"; });
  }
  let audioBloqueo = null;
  function limpiarControlesBloqueo() {
    audioBloqueo = null;
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    ms.metadata = null; ms.playbackState = "none";
    ["play", "pause", "stop"].forEach(a => { try { ms.setActionHandler(a, null); } catch {} });
  }

  const ICONO_PLAY =`<svg viewBox="0 0 20 20"><path d="M6 3.5v13l11-6.5z" fill="currentColor"/></svg>`;
  const ICONO_PAUSA = `<svg viewBox="0 0 20 20"><path d="M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z" fill="currentColor"/></svg>`;
  const esperar = (s) => new Promise(r => setTimeout(r, s * 1000));

  // ======================= Memoria de retrasos =======================
  const Memoria = {
    leer(clave) { try { return JSON.parse(localStorage.getItem("rpt.mem." + clave)) || null; } catch { return null; } },
    guardar(clave, adelanto, peso) {
      const prev = this.leer(clave);
      let valor = adelanto;
      if (prev && isFinite(prev.adelanto)) valor = prev.adelanto * (1 - peso) + adelanto * peso;
      const dato = { adelanto: valor, n: (prev ? prev.n : 0) + 1, fecha: new Date().toISOString() };
      try { localStorage.setItem("rpt.mem." + clave, JSON.stringify(dato)); } catch {}
      return dato;
    },
    ajustar(clave, delta) {
      const prev = this.leer(clave);
      if (!prev) return null;
      prev.adelanto += delta;
      try { localStorage.setItem("rpt.mem." + clave, JSON.stringify(prev)); } catch {}
      return prev;
    }
  };

  // ======================= Micrófono =======================
  class Grabador {
    async iniciar() {
      if (this.ctx) { if (this.ctx.state === "suspended") await this.ctx.resume(); return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Este navegador no permite usar el micrófono (hace falta https).");
      }
      // Sin cancelación de eco: necesitamos escuchar también lo que suena por el propio parlante.
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const codigo = `
        class Captura extends AudioWorkletProcessor {
          constructor() { super(); this.buf = new Float32Array(4096); this.n = 0; }
          process(inputs) {
            const ch = inputs[0] && inputs[0][0];
            if (ch) for (let i = 0; i < ch.length; i++) {
              this.buf[this.n++] = ch[i];
              if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice(0)); this.n = 0; }
            }
            return true;
          }
        }
        registerProcessor("rpt-captura", Captura);`;
      const url = URL.createObjectURL(new Blob([codigo], { type: "application/javascript" }));
      await this.ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      const fuente = this.ctx.createMediaStreamSource(this.stream);
      this.nodo = new AudioWorkletNode(this.ctx, "rpt-captura");
      this.sr = this.ctx.sampleRate;
      this.frames = 0;          // cantidad de muestras recibidas desde el inicio
      this.t0 = null;           // hora del reloj de la primera muestra
      this.oyentes = new Set();
      this.nodo.port.onmessage = (e) => {
        const bloque = e.data;
        if (this.t0 === null) this.t0 = ahora() - bloque.length / this.sr - (this.ctx.baseLatency || 0);
        const inicio = this.frames;
        this.frames += bloque.length;
        for (const f of this.oyentes) f(bloque, inicio);
      };
      fuente.connect(this.nodo);
      // El nodo tiene que estar conectado para que procese; va a un destino mudo.
      const mudo = this.ctx.createGain(); mudo.gain.value = 0;
      this.nodo.connect(mudo).connect(this.ctx.destination);
      if (this.ctx.state === "suspended") await this.ctx.resume();
    }

    // Cierra el micrófono por completo (se apaga el indicador del celular). Se llama al terminar cada
    // sincronización, salga bien, mal o se cancele; si hay que volver a sincronizar se abre de nuevo.
    detener() {
      if (this.oyentes) this.oyentes.clear();
      if (this.stream) this.stream.getTracks().forEach(t => t.stop());
      if (this.nodo) { this.nodo.port.onmessage = null; try { this.nodo.disconnect(); } catch {} }
      if (this.ctx) this.ctx.close().catch(() => {});
      this.stream = this.nodo = this.ctx = null;
    }

    // Graba "segundos" de audio. Devuelve { audio (16 kHz), inicio (hora reloj), nivel }
    grabar(segundos, alAvanzar, señalCancelar) {
      return new Promise((resolve, reject) => {
        const total = Math.round(segundos * this.sr);
        const partes = [];
        let juntadas = 0, primera = null;
        const oyente = (bloque, inicioFrame) => {
          if (señalCancelar && señalCancelar.cancelado) { this.oyentes.delete(oyente); reject(new Error("cancelado")); return; }
          if (primera === null) primera = inicioFrame;
          partes.push(bloque); juntadas += bloque.length;
          if (alAvanzar) alAvanzar(Math.min(1, juntadas / total));
          if (juntadas >= total) {
            this.oyentes.delete(oyente);
            const audio = new Float32Array(juntadas);
            let o = 0; for (const p of partes) { audio.set(p, o); o += p.length; }
            const inicio = this.t0 + primera / this.sr;
            let s = 0; for (let i = 0; i < audio.length; i += 8) s += audio[i] * audio[i];
            const nivel = Math.sqrt(s / (audio.length / 8));
            this.a16k(audio).then(a => resolve({ audio: a, inicio, nivel }), reject);
          }
        };
        this.oyentes.add(oyente);
      });
    }

    async a16k(audio) {
      if (this.sr === 16000) return audio;
      const largo = Math.ceil(audio.length * 16000 / this.sr);
      const off = new OfflineAudioContext(1, largo, 16000);
      const b = off.createBuffer(1, audio.length, this.sr);
      b.copyToChannel(audio, 0);
      const s = off.createBufferSource(); s.buffer = b; s.connect(off.destination); s.start();
      const r = await off.startRendering();
      return r.getChannelData(0).slice(0);
    }
  }

  // ======================= IA (Whisper en un worker) =======================
  class IA {
    constructor() { this.pendientes = new Map(); this.sig = 1; this.lista = false; }
    asegurar(alProgreso) {
      if (this.cargando) return this.cargando;
      this.worker = new Worker("ia-worker.js", { type: "module" });
      const archivos = new Map();
      this.cargando = new Promise((resolve, reject) => {
        this.worker.onmessage = (e) => {
          const m = e.data;
          if (m.tipo === "progreso" && m.total) {
            archivos.set(m.archivo, [m.cargado, m.total]);
            let c = 0, t = 0; for (const [a, b] of archivos.values()) { c += a; t += b; }
            if (alProgreso) alProgreso(c / t, t);
          } else if (m.tipo === "lista") { this.lista = true; resolve(); }
          else if (m.tipo === "resultado") { const p = this.pendientes.get(m.id); if (p) { this.pendientes.delete(m.id); p.resolve(m); } }
          else if (m.tipo === "error") {
            if (m.id && this.pendientes.has(m.id)) { this.pendientes.get(m.id).reject(new Error(m.mensaje)); this.pendientes.delete(m.id); }
            else { this.cargando = null; reject(new Error(m.mensaje)); }
          }
        };
        this.worker.onerror = (e) => { this.cargando = null; reject(new Error(e.message || "No se pudo iniciar la IA")); };
        this.worker.postMessage({ tipo: "cargar" });
      });
      return this.cargando;
    }
    transcribir(audio) {
      const id = this.sig++;
      return new Promise((resolve, reject) => {
        this.pendientes.set(id, { resolve, reject });
        this.worker.postMessage({ tipo: "transcribir", id, audio }, [audio.buffer]);
      });
    }
  }

  // ======================= Reproductores =======================
  let ytListo = null;
  function cargarYT() {
    if (ytListo) return ytListo;
    ytListo = new Promise((resolve) => {
      if (window.YT && window.YT.Player) return resolve();
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(); };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    });
    return ytListo;
  }

  class ReproductorYT {
    constructor(iframe) {
      this.tipo = "youtube";
      this.listo = cargarYT().then(() => new Promise((resolve) => {
        this.p = new YT.Player(iframe, { events: {
          onReady: () => resolve(),
          // mientras el video suena, la pantalla no se apaga (si se apaga, YouTube lo pausa)
          onStateChange: e => mantenerPantalla("youtube", e.data === 1 || e.data === 3)
        } });
      }));
    }
    pos() { return this.p.getCurrentTime(); }
    async play() { this.p.playVideo(); await this.esperarEstado(1, 8); }
    pause() { this.p.pauseVideo(); }
    silenciar(si) { si ? this.p.mute() : this.p.unMute(); }
    sonando() { return this.p.getPlayerState() === 1; }
    async irA(t) {
      this.p.seekTo(t, true);
      await esperar(1.2);
      return Math.abs(this.pos() - t) < 1.5;
    }
    async esperarEstado(estado, max) {
      const fin = ahora() + max;
      while (ahora() < fin) { if (this.p.getPlayerState() === estado) return true; await esperar(0.15); }
      return false;
    }
  }

  class ReproductorAudio {
    constructor(audio) { this.tipo = "radio"; this.a = audio; this.listo = Promise.resolve(); }
    pos() { return this.a.currentTime; }
    async play() {
      await this.a.play();
      const fin = ahora() + 8;
      while (ahora() < fin && (this.a.paused || this.a.readyState < 3)) await esperar(0.15);
    }
    pause() { this.a.pause(); }
    silenciar(si) { this.a.muted = si; }
    sonando() { return !this.a.paused; }
    async irA(t) {
      const r = this.a.seekable;
      for (let i = 0; i < r.length; i++) {
        if (t >= r.start(i) && t <= r.end(i)) { this.a.currentTime = t; await esperar(0.5); return Math.abs(this.pos() - t) < 1; }
      }
      return false;
    }
    // Adelanta "seg" segundos sonando a 1,5x, solo si ya hay ese audio descargado por delante
    async acelerar(seg) {
      // Los streams HLS (.m3u8) en vivo se pausan solos si se les cambia la velocidad: ahí no se puede
      if (/\.m3u8/i.test(this.a.src)) return false;
      const b = this.a.buffered;
      const adelante = b.length ? b.end(b.length - 1) - this.a.currentTime : 0;
      if (adelante < seg + 0.4) return false;
      const inicio = this.a.currentTime, t0 = ahora();
      this.a.playbackRate = 1.5;
      let ok = true;
      while (this.a.currentTime - inicio - (ahora() - t0) < seg && ahora() - t0 < seg * 3 + 2) {
        if (this.a.paused) { ok = false; break; }
        await esperar(0.05);
      }
      this.a.playbackRate = 1;
      if (!ok) this.a.play().catch(() => {});
      return ok;
    }
  }

  // ======================= Sesión de un relato =======================
  /*
    retenido: cuántos segundos está el relato "retenido" respecto de cómo
    sonaría si nunca lo hubiéramos tocado. Es lo que se guarda en la memoria
    (positivo = el relato venía adelantado y lo frenamos).
  */
  const grabador = new Grabador();
  const ia = new IA();
  let sesion = null;

  function montar(caja, relato, claveMemoria, ui) {
    desmontar();
    caja.innerHTML = "";
    caja.classList.remove("radio"); delete caja.dataset.estado;
    let rep;
    if (relato.tipo === "youtube") {
      const iframe = document.createElement("iframe");
      iframe.src = relato.embed + (relato.embed.includes("?") ? "&" : "?") +
        "enablejsapi=1&playsinline=1&origin=" + encodeURIComponent(location.origin);
      iframe.title = relato.nombre;
      iframe.allow = "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      caja.appendChild(iframe);
      rep = new ReproductorYT(iframe);
    } else {
      // Reproductor propio, como una radio chica: tecla de play, luz de estado y vúmetro
      caja.classList.add("radio");
      const audio = document.createElement("audio");
      audio.preload = "none"; audio.src = relato.url;
      caja.innerHTML = `<div class="prog"><b></b><span></span></div>
        <div class="radio-fila">
          <button type="button" class="tecla" aria-label="Escuchar">${ICONO_PLAY}</button>
          <div class="radio-visor">
            <div class="estado"><i class="led"></i><span>Tocá para escuchar</span></div>
            <div class="frec"></div></div>
          <div class="vumetro" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <p class="nota" hidden>No se pudo reproducir. Puede que el link sea una página web y no un stream de audio directo.</p>`;
      caja.appendChild(audio);
      const tecla = caja.querySelector(".tecla"), txt = caja.querySelector(".estado span"), err = caja.querySelector(".nota");
      // nombre del programa (sin la frecuencia entre paréntesis) y el relator
      caja.querySelector(".prog b").textContent = relato.nombre.replace(/\s*\([^)]*\)\s*/g, " ").trim();
      caja.querySelector(".prog span").textContent = relato.relator ? ` · ${relato.relator}` : "";
      caja.querySelector(".frec").textContent =(relato.nombre.match(/\(([^)]*)\)/) || [, "Radio"])[1];
      const estado = (clase, texto, icono) => { caja.dataset.estado = clase; txt.textContent = texto; tecla.innerHTML = icono; };
      tecla.onclick = () => {
        if (!audio.paused) return audio.pause();
        if (audio.error) { reintentos = 0; err.hidden = true; audio.src = relato.url; audio.load(); }   // después de un corte, volver a conectar
        audio.play().catch(() => {});
      };
      audio.addEventListener("waiting", () => estado("carga", "Sintonizando…", ICONO_PAUSA));
      audio.addEventListener("playing", () => { err.hidden = true; reintentos = 0; estado("vivo", audio.muted ? "En vivo · sin sonido" : "En vivo", ICONO_PAUSA); });
      audio.addEventListener("volumechange", () => { if (!audio.paused) estado("vivo", audio.muted ? "En vivo · sin sonido" : "En vivo", ICONO_PAUSA); });
      audio.addEventListener("pause", () => estado("pausa", "En pausa", ICONO_PLAY));
      audio.addEventListener("play", () => { if (audio.readyState < 3) estado("carga", "Sintonizando…", ICONO_PAUSA); });
      // Si el stream se corta, reconecta solo hasta 2 veces antes de avisar
      let reintentos = 0;
      audio.addEventListener("error", () => {
        if (!audio.error || audio.error.code === 1) return;          // 1 = cancelado por nosotros, no es un error real
        if (reintentos < 2) {
          reintentos++;
          estado("carga", "Reconectando…", ICONO_PAUSA);
          setTimeout(() => { audio.src = relato.url; audio.load(); audio.play().catch(() => {}); }, 800);
          return;
        }
        estado("error", "Sin señal", ICONO_PLAY); err.hidden = false;
      });
      controlesBloqueo(relato, audio);
      rep = new ReproductorAudio(audio);
    }
    sesion = { rep, relato, clave: claveMemoria, retenido: 0, ui, cancelar: null, memoriaAplicada: false };
    const mem = Memoria.leer(claveMemoria);
    ui.memoria(mem);
    // Si hay un retraso recordado y el relato va adelantado, lo aplicamos apenas empiece a sonar.
    if (mem && mem.adelanto > 0.3) vigilarPrimerPlay(sesion, mem.adelanto);
    return sesion;
  }

  async function vigilarPrimerPlay(s, adelanto) {
    await s.rep.listo;
    while (sesion === s && !s.rep.sonando()) await esperar(0.3);
    if (sesion !== s || s.memoriaAplicada) return;
    s.memoriaAplicada = true;
    await esperar(1);
    s.ui.aviso(`Aplicando el retraso recordado (${fmt(adelanto)} s)…`);
    await mover(s, -adelanto);
    s.ui.aviso(`Retraso recordado aplicado: ${fmt(adelanto)} s. Si no coincide, tocá SINCRONIZAR.`);
  }

  function desmontar() {
    if (sesion && sesion.cancelar) sesion.cancelar.cancelado = true;
    sesion = null;
    limpiarControlesBloqueo();
    mantenerPantalla("youtube", false);
  }

  // Cambia dónde se guarda/lee la memoria (por ejemplo, si el usuario cambia cómo ve el partido)
  // sin recargar el reproductor.
  function cambiarClave(clave) {
    if (!sesion) return;
    sesion.clave = clave;
    sesion.ui.memoria(Memoria.leer(clave));
  }

  /*
    Mueve el relato "delta" segundos (negativo = más tarde / retener,
    positivo = adelantar). Usa saltos si el reproductor lo permite;
    si no, pausa el tiempo necesario. Devuelve los segundos que no pudo adelantar.
  */
  async function mover(s, delta, opciones) {
    opciones = opciones || {};
    const rep = s.rep;
    if (Math.abs(delta) < 0.15) { if (opciones.reanudar) await rep.play(); return 0; }
    const destino = rep.pos() + delta;
    if (await rep.irA(destino)) {
      s.retenido -= delta;
      if (opciones.reanudar || rep.sonando()) await rep.play();
      return 0;
    }
    if (delta < 0) {
      rep.pause();
      await esperar(-delta);
      s.retenido -= delta;
      await rep.play();
      return 0;
    }
    // En vivo no se puede saltar hacia adelante, pero si hay audio guardado por delante
    // (porque antes lo retuvimos) lo recuperamos sonando un ratito más rápido.
    if (rep.acelerar && rep.sonando() && await rep.acelerar(delta)) {
      s.retenido -= delta;
      return 0;
    }
    if (opciones.reanudar) await rep.play();
    return delta; // no se pudo adelantar: el relato va atrasado respecto de la tele
  }

  // ======================= Asistente de sincronización =======================
  async function sincronizar(ui) {
    const s = sesion;
    if (!s) return;
    const cancelar = { cancelado: false };
    s.cancelar = cancelar;
    const chequear = () => { if (cancelar.cancelado) throw new Error("cancelado"); };
    const rep = s.rep;
    const W0Ref = {};
    mantenerPantalla("sincronizar", true);   // durante los 3 pasos la pantalla no se apaga

    try {
      ui.paso(0, "Preparando…");
      await rep.listo;

      // La IA se descarga en paralelo (solo la primera vez).
      const iaLista = ia.asegurar((p, total) => ui.descarga(p, total));

      ui.paso(0, "Pidiendo permiso para usar el micrófono…");
      await grabador.iniciar();
      chequear();

      // El relato tiene que estar andando para tomar una referencia; después lo pausamos.
      rep.silenciar(true);
      if (!rep.sonando()) await rep.play();
      await esperar(1.5);
      chequear();
      const W0 = ahora(), P0 = rep.pos(), retenido0 = s.retenido;
      Object.assign(W0Ref, { W0, P0, retenido0 });
      rep.pause();

      // ---- Paso 1: escuchar la tele ----
      await ui.esperarContinuar(1, "Asegurate de que la <strong>tele se escuche bien</strong> y acercá el dispositivo. Sacate los auriculares.", "Escuchar la tele");
      chequear();
      ui.paso(1, "Escuchando la tele…");
      const teleA = await grabador.grabar(20, p => ui.progreso(p), cancelar);
      if (teleA.nivel < 0.004) ui.aviso("Se escuchó muy bajo. Si falla, subí un poco el volumen de la tele.");
      const transTeleA = iaLista.then(() => ia.transcribir(teleA.audio));

      // ---- Paso 2: escuchar el relato ----
      await ui.esperarContinuar(2, "Ahora <strong>silenciá la tele</strong> (mute). Vamos a escuchar el relato por el parlante.", "Ya silencié la tele");
      chequear();
      ui.paso(2, "Escuchando el relato…");
      rep.silenciar(false);
      await rep.play();
      const posInicio = rep.pos(), horaInicio = ahora();
      const rel = await grabador.grabar(20, p => ui.progreso(p), cancelar);
      // Posición del relato en el momento de la primera muestra grabada
      const Prel = posInicio + (rel.inicio - horaInicio);
      rep.pause();
      const transRel = iaLista.then(() => ia.transcribir(rel.audio));

      ui.paso(2, "La IA está comparando los relatos…");
      if (!ia.lista) ui.aviso("Descargando la IA (solo la primera vez)…");
      const [ra, rr] = await Promise.all([transTeleA, transRel]);
      chequear();
      ui.texto("tele", ra.texto); ui.texto("relato", rr.texto);

      const M = window.RPTMotor;
      const tele = M.tokenizar(ra.chunks, teleA.inicio);
      // P de cada palabra del relato = posición al empezar a grabar + segundos dentro de la grabación
      const relato = M.tokenizar(rr.chunks, Prel);
      const mem = Memoria.leer(s.clave);
      const previo = mem ? (W0 - P0 + mem.adelanto - retenido0) : null;

      let r = M.estimar(tele, relato, { previo });

      // ---- Paso 3 (si hace falta): la tele todavía no llegó a esas jugadas ----
      if (r.confianza !== "alta") {
        await ui.esperarContinuar(3, "Todavía no encontré la jugada. <strong>Volvé a subir el volumen de la tele</strong>: seguramente el relato va adelantado y la tele todavía no llegó.", "Ya subí la tele");
        chequear();
        for (let i = 0; i < 6 && r.confianza !== "alta"; i++) {
          ui.paso(3, `Escuchando la tele y comparando… (${(i + 1) * 10} s)`);
          const t = await grabador.grabar(10, p => ui.progreso((i + p) / 6), cancelar);
          const rt = await ia.transcribir(t.audio);
          chequear();
          ui.texto("tele", rt.texto, true);
          tele.push(...M.tokenizar(rt.chunks, t.inicio));
          r = M.estimar(tele, relato, { previo });
        }
      }

      if (!r.ok) {
        ui.fin(false, "No encontré coincidencias claras entre la tele y el relato. Puede que el relato vaya <strong>muy atrasado</strong>, que el audio se haya escuchado mal, o que estén en una pausa del partido. Probá de nuevo en una jugada con acción.");
        await rep.play();
        return;
      }

      // ---- Aplicar ----
      // "adelanto": cuántos segundos hay que retener el relato respecto de cómo sonaría
      // sin tocarlo (positivo = el relato va adelantado respecto de la tele).
      const adelanto = P0 + retenido0 - W0 + r.X;
      const destino = ahora() - r.X;
      const faltante = await mover(s, destino - rep.pos(), { reanudar: true });
      const dato = Memoria.guardar(s.clave, adelanto, mem ? 0.4 : 1);
      ui.memoria(dato);

      const palabras = r.palabras.slice(0, 6).join(", ");
      const detalle = `<br><small>Palabras que coincidieron: ${esc(palabras)} · confianza ${r.confianza}</small>`;
      if (faltante > 0.5) {
        ui.fin(true, `El relato va <strong>${fmt(faltante)} s atrasado</strong> respecto de tu tele y no se puede adelantar. Si podés, <strong>pausá la tele ${Math.round(faltante)} segundos</strong> y después ajustá con los botones.` + detalle, true);
      } else {
        ui.fin(true, `¡Sincronizado! El relato iba <strong>${fmt(adelanto)} s ${adelanto >= 0 ? "adelantado" : "atrasado"}</strong> respecto de tu tele. Ya podés <strong>silenciar la tele</strong>.` + detalle);
      }
    } catch (e) {
      if (String(e.message) === "cancelado") { ui.fin(false, "Sincronización cancelada."); try { await rep.play(); } catch {} }
      else {
        console.error(e);
        let msg = e && e.name === "NotAllowedError" ? "No hay permiso para usar el micrófono. Habilitalo en el navegador y probá de nuevo." : "Algo falló: " + esc(e.message || e);
        ui.fin(false, msg);
        try { await rep.play(); } catch {}
      }
    } finally {
      grabador.detener();   // el micrófono no queda abierto ni un segundo más de lo necesario
      mantenerPantalla("sincronizar", false);
      s.cancelar = null;
      if (typeof W0Ref.W0 === "number") {
        // Cuánto quedó retenido el relato en total (las pausas de la sincronización también cuentan).
        s.retenido = (W0Ref.P0 + W0Ref.retenido0 + (ahora() - W0Ref.W0)) - rep.pos();
      }
    }
  }

  // Los toques seguidos se suman y se aplican de a uno, para que no se pisen entre sí
  let ajustePendiente = 0, ajustando = false;
  async function ajusteManual(segundos) {
    // segundos > 0: el relato suena más tarde; segundos < 0: más temprano
    const s = sesion; if (!s) return;
    if (!ajustando && !s.rep.sonando()) { s.ui.aviso("Primero poné play al relato."); return; }
    ajustePendiente += segundos;
    if (ajustando) return;
    ajustando = true;
    try {
      while (sesion === s && Math.abs(ajustePendiente) > 0.01) {
        const paso = ajustePendiente; ajustePendiente = 0;
        const faltante = await mover(s, -paso);
        if (faltante > 0) { s.ui.aviso("Esta transmisión no deja adelantar más el relato."); ajustePendiente = 0; break; }
        if (s.ui.ajustado) s.ui.ajustado(paso);
        const dato = Memoria.ajustar(s.clave, paso);
        if (dato) s.ui.memoria(dato);
      }
    } finally { ajustando = false; ajustePendiente = 0; }
  }

  function cancelar() { if (sesion && sesion.cancelar) sesion.cancelar.cancelado = true; }

  function fmt(n) { return (Math.round(Math.abs(n) * 10) / 10).toLocaleString("es-AR"); }
  function esc(t) { return String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  window.RPTSync = { montar, desmontar, cambiarClave, sincronizar, ajusteManual, cancelar, Memoria };
})();
```

### `motor.js`

```javascript
/*
  Relator del Pueblo — Motor de comparación.

  Recibe dos transcripciones con la hora de cada palabra:
    - la de la TELE, medida con el reloj del dispositivo (segundos)
    - la del RELATO, medida con la posición del reproductor (segundos)
  y busca el valor X = horaTele - posiciónRelato en el que más palabras coinciden.

  Con X, en cualquier momento "ahora" el relato debería estar en la posición (ahora - X).

  Las palabras que más pesan son los nombres propios (jugadores), las palabras
  poco frecuentes y las secuencias de palabras que coinciden en el mismo orden.
*/
(function (raiz) {
  "use strict";

  // Palabras muy comunes en cualquier relato: no sirven para ubicar una jugada.
  const COMUNES = new Set((
    "para pero como cuando donde porque entonces ahora este esta esto estos estas ese esa eso esos esas aquel " +
    "aqui alli hay habia tiene tienen tenia hace hacer hizo puede pueden quiere viene vamos vaya bien mucho mucha " +
    "muy mas menos todo toda todos todas nada algo otro otra otros otras mismo misma desde hasta sobre entre contra " +
    "tambien siempre nunca solo cada ellos ellas usted ustedes nosotros porque pues claro bueno dale igual " +
    "partido pelota balon juego jugada equipo minuto minutos tiempo segundo primer primero cancha arco area " +
    "pase pasa centro tiro remate pierna derecha izquierda cabeza campo juega juegan sigue ataque lado " +
    "atras adelante ahi alla aca ojo atencion cuidado senor senores gente hinchada estadio hoy noche tarde " +
    "este ella ella fue era ser estar esta estaba sido van iba ir dice dijo creo digo mira miren " +
    "uno una unos unas dos tres cuatro cinco " +
    // Frases que Whisper suele "inventar" cuando solo hay ruido o música:
    "super indice subtitulos subtitulo amara comunidad realizados gracias suscribete suscribanse canal video musica"
  ).split(/\s+/));

  function normalizar(palabra) {
    return String(palabra || "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase().replace(/[^a-zñ]/g, "");
  }

  /*
    Convierte la salida de Whisper ({chunks:[{text, timestamp:[ini, fin]}]})
    en una lista de palabras útiles, sumando "base" a cada tiempo
    (base = hora o posición del inicio de esa grabación).
  */
  function tokenizar(chunks, base) {
    const out = [];
    let finDeFrase = true;
    for (const c of chunks || []) {
      const raw = String(c.text || "").trim();
      if (!raw) continue;
      const ini = Array.isArray(c.timestamp) ? c.timestamp[0] : null;
      if (ini == null || !isFinite(ini)) { finDeFrase = /[.!?¡¿]$/.test(raw); continue; }
      const limpia = raw.replace(/^[¡¿"'(]+/, "").replace(/[.,;:!?¡¿"')]+$/, "");
      const norm = normalizar(limpia);
      const mayuscula = /^[A-ZÁÉÍÓÚÑ]/.test(limpia) && !finDeFrase;
      finDeFrase = /[.!?]["')]*$/.test(raw);
      if (norm.length < 4 || COMUNES.has(norm)) continue;
      out.push({ t: base + ini, raw: limpia, norm, cap: mayuscula });
    }
    return out;
  }

  function levenshtein(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let filaMin = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < filaMin) filaMin = cur[j];
      }
      if (filaMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  // ¿Son "la misma palabra"? Tolera pequeñas diferencias de transcripción en nombres largos.
  function parecidas(a, b) {
    if (a === b) return true;
    const n = Math.min(a.length, b.length);
    if (n >= 8) return levenshtein(a, b, 2) <= 2;
    if (n >= 5) return levenshtein(a, b, 1) <= 1;
    return false;
  }

  function contar(tokens) {
    const m = new Map();
    for (const t of tokens) m.set(t.norm, (m.get(t.norm) || 0) + 1);
    return m;
  }

  function pesoBase(tok) {
    return 1 + (tok.cap ? 2 : 0) + (tok.norm.length >= 7 ? 0.5 : 0);
  }

  /*
    tele, relato: listas de tokenizar()
    opciones.previo: X esperado (por ejemplo, de la memoria), opcional
    Devuelve { ok, X, confianza, apoyo, palabras, puntaje, segundo, pares }
  */
  function estimar(tele, relato, opciones) {
    opciones = opciones || {};
    const sigma = opciones.sigma || 0.7;
    const cTele = contar(tele), cRel = contar(relato);

    // 1) Todos los pares de palabras parecidas
    const pares = [];
    const cache = new Map();
    for (let i = 0; i < tele.length; i++) {
      const a = tele[i];
      for (let j = 0; j < relato.length; j++) {
        const b = relato[j];
        const k = a.norm + "|" + b.norm;
        let p = cache.get(k);
        if (p === undefined) { p = parecidas(a.norm, b.norm); cache.set(k, p); }
        if (!p) continue;
        const w = (pesoBase(a) * pesoBase(b)) / ((cTele.get(a.norm) || 1) * (cRel.get(b.norm) || 1));
        pares.push({ i, j, X: a.t - b.t, w, norm: a.norm, raw: a.raw });
      }
    }
    if (!pares.length) return { ok: false, motivo: "sin-coincidencias", pares: 0 };

    // 2) Bonus por secuencias: si la palabra siguiente también coincide con un X parecido
    const porIJ = new Map(pares.map(p => [p.i + ":" + p.j, p]));
    for (const p of pares) {
      for (let di = 1; di <= 3; di++) {
        for (let dj = 1; dj <= 3; dj++) {
          const q = porIJ.get((p.i + di) + ":" + (p.j + dj));
          if (q && Math.abs(q.X - p.X) < 1.5) { p.w *= 1.6; q.w *= 1.6; }
        }
      }
    }

    // 3) Votación: cada par "vota" por su X con una campana de ancho sigma
    function puntaje(X) {
      let s = 0;
      for (const p of pares) { const d = p.X - X; s += p.w * Math.exp(-(d * d) / (2 * sigma * sigma)); }
      if (opciones.previo != null && isFinite(opciones.previo)) {
        const d = X - opciones.previo;
        s *= 1 + 0.5 * Math.exp(-(d * d) / (2 * 25));
      }
      return s;
    }
    const candidatos = pares.map(p => ({ X: p.X, s: puntaje(p.X) })).sort((a, b) => b.s - a.s);
    const mejor = candidatos[0];
    const segundo = candidatos.find(c => Math.abs(c.X - mejor.X) > 3) || { X: null, s: 0 };

    // 4) Afinar: promedio ponderado de los pares cercanos al ganador
    const cerca = pares.filter(p => Math.abs(p.X - mejor.X) <= 1.2);
    const sw = cerca.reduce((s, p) => s + p.w, 0);
    const X = cerca.reduce((s, p) => s + p.X * p.w, 0) / sw;
    const palabras = [...new Set(cerca.map(p => p.raw))];
    const apoyo = new Set(cerca.map(p => p.norm)).size;
    const ratio = segundo.s > 0 ? mejor.s / segundo.s : Infinity;

    let confianza = "baja";
    if (apoyo >= 3 && ratio >= 1.6) confianza = "alta";
    else if (apoyo >= 2 && ratio >= 1.3) confianza = "media";

    return { ok: confianza !== "baja", X, confianza, apoyo, palabras, puntaje: mejor.s, segundo: segundo.s, ratio, pares: pares.length };
  }

  const api = { normalizar, tokenizar, estimar, parecidas };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.RPTMotor = api;
})(typeof window !== "undefined" ? window : globalThis);
```

### `ia-worker.js`

```javascript
/*
  Relator del Pueblo — La IA que escucha (Whisper, corre dentro del navegador del usuario).
  Se ejecuta aparte para que la app no se trabe mientras transcribe.

  Mensajes que recibe:
    { tipo: "cargar" }
    { tipo: "transcribir", id, audio: Float32Array (16 kHz, mono) }
  Mensajes que envía:
    { tipo: "progreso", archivo, cargado, total }
    { tipo: "lista", dispositivo }
    { tipo: "resultado", id, chunks:[{text, timestamp:[ini, fin]}], texto, precision }
    { tipo: "error", id?, mensaje }
*/
// Todo lo de la IA viene incluido en la app (carpeta ia/): la librería Transformers.js 3.8.1, el motor
// onnxruntime y el modelo Whisper. No se conecta a Hugging Face ni a jsDelivr. Licencias en ia/LICENCIAS.md.
import { pipeline, env } from "./ia/transformers.min.js";

const BASE = new URL("./ia/", self.location.href).href;
env.allowRemoteModels = false;                       // nunca pedir nada a huggingface.co
env.allowLocalModels = true;
env.localModelPath = BASE + "modelos/";
env.backends.onnx.wasm.wasmPaths = BASE;             // el motor (onnxruntime) también desde la app, no desde jsDelivr

// El modelo más grande está partido en 3 pedazos (para poder subirlo a GitHub desde la web, que
// acepta archivos de hasta 25 MB). La primera vez se bajan los pedazos, se unen y queda guardado
// en el dispositivo; las siguientes veces se usa lo guardado.
const PARTIDOS = { "decoder_model_merged_quantized.onnx": 3 };
const CACHE = "rdp-ia-v1";
env.useBrowserCache = false;
env.useCustomCache = true;
env.customCache = {
  async match(pedido) {
    const url = typeof pedido === "string" ? pedido : pedido.url;
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(url);
    if (guardado) return guardado;
    const nombre = url.split("/").pop();
    const partes = PARTIDOS[nombre];
    if (!partes) return undefined;                    // archivo normal: la librería lo baja de la app y lo guarda con put()
    const trozos = [], tamaños = [];
    let total = 0, cargado = 0;
    for (let i = 1; i <= partes; i++) {
      const r = await fetch(`${url}.parte${i}`);
      if (!r.ok) throw new Error(`No se pudo bajar ${nombre} (parte ${i})`);
      tamaños.push(+r.headers.get("content-length") || 0);
      trozos.push(r);
    }
    total = tamaños.reduce((a, b) => a + b, 0);
    const blobs = [];
    for (const r of trozos) {                         // se leen de a pedazos para poder mostrar el avance
      const lector = r.body.getReader(), datos = [];
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        datos.push(value); cargado += value.length;
        self.postMessage({ tipo: "progreso", archivo: nombre, cargado, total });
      }
      blobs.push(new Blob(datos));
    }
    const unido = new Response(new Blob(blobs), { headers: { "Content-Type": "application/octet-stream", "Content-Length": String(total) } });
    await cache.put(url, unido.clone());
    return unido;
  },
  async put(pedido, respuesta) {
    const url = typeof pedido === "string" ? pedido : pedido.url;
    await (await caches.open(CACHE)).put(url, respuesta);
  }
};

const MODELO = "onnx-community/whisper-base_timestamped";
let transcriptor = null;
let cargando = null;
let dispositivo = "wasm";

async function cargar() {
  if (transcriptor) return transcriptor;
  if (cargando) return cargando;
  cargando = (async () => {
    const progress_callback = (p) => {
      if (p.status === "progress") {
        self.postMessage({ tipo: "progreso", archivo: p.file, cargado: p.loaded, total: p.total });
      }
    };
    // Versión cuantizada (más liviana): ~77 MB, se descarga de la app una sola vez y queda guardada.
    transcriptor = await pipeline("automatic-speech-recognition", MODELO, {
      device: "wasm",
      dtype: { encoder_model: "q8", decoder_model_merged: "q8" },
      progress_callback
    });
    self.postMessage({ tipo: "lista", dispositivo });
    return transcriptor;
  })();
  try { return await cargando; }
  catch (e) { cargando = null; throw e; }
}

self.onmessage = async (ev) => {
  const m = ev.data || {};
  try {
    if (m.tipo === "cargar") { await cargar(); return; }
    if (m.tipo === "transcribir") {
      const t = await cargar();
      let salida, precision = "palabra";
      try {
        salida = await t(m.audio, {
          language: "spanish", task: "transcribe",
          return_timestamps: "word", chunk_length_s: 30, stride_length_s: 5
        });
      } catch (e) {
        // Si fallan los tiempos por palabra, usamos tiempos por frase (menos precisos).
        precision = "frase";
        salida = await t(m.audio, {
          language: "spanish", task: "transcribe",
          return_timestamps: true, chunk_length_s: 30, stride_length_s: 5
        });
      }
      let chunks = salida.chunks || [];
      if (precision === "frase") chunks = repartirPalabras(chunks);
      self.postMessage({ tipo: "resultado", id: m.id, chunks, texto: salida.text || "", precision });
    }
  } catch (e) {
    self.postMessage({ tipo: "error", id: m.id, mensaje: String(e && e.message || e) });
  }
};

// Reparte el tiempo de una frase entre sus palabras (aproximación de respaldo).
function repartirPalabras(frases) {
  const out = [];
  for (const f of frases) {
    const palabras = String(f.text || "").trim().split(/\s+/).filter(Boolean);
    const [a, b] = f.timestamp || [];
    if (!palabras.length || a == null) continue;
    const fin = b == null ? a + palabras.length * 0.4 : b;
    const paso = (fin - a) / palabras.length;
    palabras.forEach((w, i) => out.push({ text: " " + w, timestamp: [a + i * paso, a + (i + 1) * paso] }));
  }
  return out;
}
```

### `logo.svg`

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <!-- Relator del Pueblo: micrófono antiguo de radio, celeste y blanco, con RDP en dorado (el sol de la bandera) -->
  <defs>
    <clipPath id="cabeza"><rect x="30" y="8" width="60" height="80" rx="30"/></clipPath>
  </defs>

  <!-- sombra corrida, como una segunda tinta -->
  <g transform="translate(5 4)" fill="#1b2a41" stroke="#1b2a41" opacity=".35">
    <rect x="30" y="8" width="60" height="80" rx="30"/>
    <path d="M24 48 V62 Q24 98 60 98 Q96 98 96 62 V48" stroke-width="7" fill="none"/>
    <rect x="54" y="98" width="12" height="32"/>
    <path d="M30 150 L35 138 Q60 128 85 138 L90 150 Z"/>
  </g>

  <!-- cabeza: franjas celeste, blanca, celeste -->
  <g clip-path="url(#cabeza)">
    <rect x="30" y="8" width="60" height="28" fill="#74acdf"/>
    <rect x="30" y="36" width="60" height="24" fill="#ffffff"/>
    <rect x="30" y="60" width="60" height="28" fill="#74acdf"/>
    <!-- rejilla -->
    <path d="M39 8 V36 M45 8 V36 M51 8 V36 M57 8 V36 M63 8 V36 M69 8 V36 M75 8 V36 M81 8 V36 M39 60 V88 M45 60 V88 M51 60 V88 M57 60 V88 M63 60 V88 M69 60 V88 M75 60 V88 M81 60 V88" stroke="#1b2a41" stroke-width="1.6" opacity=".28"/>
    <!-- brillo del metal -->
    <path d="M38 26 Q38 16 47 12" stroke="#ffffff" stroke-width="4" opacity=".85"/>
  </g>
  <!-- RDP en dorado, el color del sol -->
  <text x="60.5" y="55.5" text-anchor="middle" font-family="Barlow Condensed, 'Arial Narrow', sans-serif" font-weight="800" font-size="21" letter-spacing="1.5" fill="#c48a00">RDP</text>
  <rect x="30" y="8" width="60" height="80" rx="30" stroke="#1b2a41" stroke-width="3.2"/>
  <path d="M30 36 H90 M30 60 H90" stroke="#1b2a41" stroke-width="2.4"/>

  <!-- horquilla con perillas -->
  <path d="M24 48 V62 Q24 98 60 98 Q96 98 96 62 V48" stroke="#1b2a41" stroke-width="7"/>
  <path d="M24 48 V62 Q24 98 60 98 Q96 98 96 62 V48" stroke="#dfe9f3" stroke-width="3"/>
  <circle cx="24" cy="48" r="6.5" fill="#ffffff" stroke="#1b2a41" stroke-width="3"/>
  <circle cx="96" cy="48" r="6.5" fill="#ffffff" stroke="#1b2a41" stroke-width="3"/>

  <!-- pie -->
  <rect x="54" y="98" width="12" height="32" fill="#74acdf" stroke="#1b2a41" stroke-width="3"/>
  <path d="M30 150 L35 138 Q60 128 85 138 L90 150 Z" fill="#ffffff" stroke="#1b2a41" stroke-width="3"/>
  <path d="M42 139 Q60 133 78 139" stroke="#74acdf" stroke-width="2.4"/>
</svg>
```

### `fuentes.css`

```css
/* Tipografías incluidas en la app (licencia SIL Open Font License), para no depender de Google Fonts. */
@font-face {
  font-family: 'Barlow';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(fuentes/barlow-400-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Barlow';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(fuentes/barlow-400-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'Barlow';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url(fuentes/barlow-500-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Barlow';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url(fuentes/barlow-500-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'Barlow';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url(fuentes/barlow-600-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Barlow';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url(fuentes/barlow-600-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url(fuentes/barlowcondensed-500-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url(fuentes/barlowcondensed-500-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url(fuentes/barlowcondensed-600-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url(fuentes/barlowcondensed-600-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url(fuentes/barlowcondensed-700-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url(fuentes/barlowcondensed-700-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 800;
  font-display: swap;
  src: url(fuentes/barlowcondensed-800-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: 800;
  font-display: swap;
  src: url(fuentes/barlowcondensed-800-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'DotGothic16';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(fuentes/dotgothic16-400-latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'DotGothic16';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(fuentes/dotgothic16-400-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
```

### `prueba.html`

```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relator del Pueblo Prueba IA</title>
<style>
  body { background: #0d1117; color: #e8edf2; font-family: system-ui, sans-serif; padding: 16px; max-width: 800px; margin: auto; }
  pre { background: #161b22; padding: 12px; border-radius: 10px; white-space: pre-wrap; font-size: 13px; }
  button { padding: 10px 16px; border-radius: 10px; border: 0; background: #3ddc84; font-weight: 700; cursor: pointer; }
  input { background: #161b22; color: #e8edf2; border: 1px solid #2b3440; border-radius: 8px; padding: 8px; }
</style>
</head>
<body>
<h1>Prueba de la IA (sin micrófono)</h1>
<p>Compara dos grabaciones: <code>pruebas/tv.wav</code> y <code>pruebas/relato.wav</code>.
  Sirve para que cualquiera pueda probar mejoras del motor con audios de partidos reales.</p>
<p>Desfase esperado (opcional): <input id="esperado" value="-7.3" size="6"> s
  <button id="ir">Probar</button></p>
<pre id="log">Listo.</pre>
<script src="motor.js"></script>
<script>
const log = (t) => { document.getElementById("log").textContent += "\n" + t; };
async function cargarWav(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const ctx = new OfflineAudioContext(1, 16000, 16000);
  const audio = await ctx.decodeAudioData(buf);
  const off = new OfflineAudioContext(1, Math.ceil(audio.duration * 16000), 16000);
  const s = off.createBufferSource(); s.buffer = audio; s.connect(off.destination); s.start();
  return (await off.startRendering()).getChannelData(0).slice(0);
}
document.getElementById("ir").onclick = async () => {
  document.getElementById("log").textContent = "Cargando la IA…";
  const w = new Worker("ia-worker.js", { type: "module" });
  let n = 0; const pend = new Map();
  const listo = new Promise((res, rej) => {
    w.onmessage = (e) => {
      const m = e.data;
      if (m.tipo === "lista") res();
      if (m.tipo === "resultado") pend.get(m.id)(m);
      if (m.tipo === "error") { log("ERROR: " + m.mensaje); rej(new Error(m.mensaje)); }
    };
  });
  w.postMessage({ tipo: "cargar" });
  const transcribir = (a) => new Promise(r => { const id = ++n; pend.set(id, r); w.postMessage({ tipo: "transcribir", id, audio: a }, [a.buffer]); });
  const [tv, rel] = await Promise.all([cargarWav("pruebas/tv.wav"), cargarWav("pruebas/relato.wav")]);
  await listo; log("IA lista.");
  let t = performance.now();
  const rt = await transcribir(tv); log(`Tele (${((performance.now() - t) / 1000).toFixed(1)} s, ${rt.precision}): ${rt.texto}`);
  t = performance.now();
  const rr = await transcribir(rel); log(`Relato (${((performance.now() - t) / 1000).toFixed(1)} s, ${rr.precision}): ${rr.texto}`);
  const r = RPTMotor.estimar(RPTMotor.tokenizar(rt.chunks, 0), RPTMotor.tokenizar(rr.chunks, 0));
  log("\nRESULTADO: " + JSON.stringify({ ...r, X: r.X && +r.X.toFixed(2) }, null, 1));
  const esp = Number(document.getElementById("esperado").value);
  if (r.X != null && isFinite(esp)) log(`Error vs esperado: ${(r.X - esp).toFixed(2)} s`);
  window.__resultado = { X: r.X, confianza: r.confianza, esperado: esp };
};
</script>
</body>
</html>
```

### `README.md`

````markdown
# Relator del Pueblo (RDP)

Mirá el partido en la tele y escuchá **el relato que vos quieras** (radio partidaria,
periodista, canal de YouTube) **sincronizado con la imagen**.

Una IA escucha unos segundos de la tele y del relato elegido, reconoce las mismas
jugadas (por los nombres de los jugadores y lo que dicen los relatores) y ajusta el
retraso para que el "¡GOOOL!" llegue justo con la imagen.

- **Gratis y libre** (licencia GPL-3.0). Cualquiera puede usarla, copiarla y mejorarla.
- **Sin servidores.** La IA (Whisper) corre dentro del navegador de cada usuario.
  Nada se graba ni se envía a ningún lado.
- **Recuerda los retrasos** de cada relato en cada dispositivo, así cada vez hay que ajustar menos.

## Cómo se usa

1. Elegí tu equipo y el relato que querés escuchar.
2. Indicá cómo ves el partido (cable, satelital, streaming…).
3. Tocá **SINCRONIZAR** y seguí los 3 pasos:
   1. La app escucha la tele unos segundos.
   2. Silenciás la tele y la app escucha el relato por el parlante.
   3. Si hace falta, volvés a subir la tele mientras la IA busca la jugada.
4. Silenciá la tele y disfrutá. Si queda un poquito corrido, usá las teclas ◀◀ / ▶▶ que aparecen
   después de sincronizar (medio segundo por toque).

**Importante:** durante la sincronización no uses auriculares (la app tiene que escuchar el relato
por el parlante). Si el relato va *atrasado* respecto de la tele (pasa con algunos streamers que
relatan mirando la tele), la app te va a pedir que pauses la tele unos segundos.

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
````

### `ia/LICENCIAS.md`

```markdown
# Licencias de la IA incluida en la app

La carpeta `ia/` contiene software y un modelo de terceros, sin modificar, para que la app no
tenga que descargarlos de otros sitios. Todos permiten redistribuirse:

| Qué | Archivos | Autor | Licencia |
|---|---|---|---|
| Transformers.js 3.8.1 | `transformers.min.js` | Hugging Face | [Apache-2.0](https://github.com/huggingface/transformers.js/blob/main/LICENSE) |
| ONNX Runtime Web (incluido en Transformers.js) | `ort-wasm-simd-threaded.jsep.mjs`, `ort-wasm-simd-threaded.jsep.wasm` | Microsoft | [MIT](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) |
| Whisper base (versión ONNX con tiempos por palabra) | `modelos/onnx-community/whisper-base_timestamped/` | OpenAI (modelo original); conversión de onnx-community | [MIT](https://github.com/openai/whisper/blob/main/LICENSE) |

Fuentes originales:
- https://www.npmjs.com/package/@huggingface/transformers (versión 3.8.1, carpeta `dist/`)
- https://huggingface.co/onnx-community/whisper-base_timestamped

El archivo `onnx/decoder_model_merged_quantized.onnx` está partido en tres pedazos
(`.parte1`, `.parte2`, `.parte3`) solo para poder subirlo a GitHub desde la web, que acepta
archivos de hasta 25 MB. La app los une al descargarlos; unidos son idénticos al original
(SHA-256 verificado contra el publicado por Hugging Face).
```
