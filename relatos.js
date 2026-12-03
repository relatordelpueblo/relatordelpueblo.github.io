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

// Radios nacionales de Buenos Aires que transmiten fútbol de Primera. No son partidarias: se suman a los
// clubes que todavía no tienen una radio propia con link. Todas dejan leer su audio (sincronización de un toque).
const RADIOS_NACIONALES = [
  { nombre: "La Red (AM 910)", relator: "", tipo: "radio", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/LA_RED_AM910AAC.aac", lugar: "cancha", verificar: true },
  { nombre: "Radio Mitre (AM 790)", relator: "", tipo: "radio", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/AM790_56AAC.aac", lugar: "cancha", verificar: true },
  { nombre: "Radio Rivadavia (AM 630)", relator: "", tipo: "radio", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/RIVADAVIAAAC.aac", lugar: "cancha", verificar: true },
  { nombre: "Radio Continental (AM 590)", relator: "", tipo: "radio", url: "https://frontend.radiohdvivo.com/continental/live", lugar: "cancha", verificar: true }
];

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
      // Mollo dejó Del Plata: desde enero de 2026 relata a Boca en Splendid AM 990, con Roberto Leto en los
      // comentarios (diarioelnorte.com.ar, 23/1/2026). El 29/11/2026 Del Plata pasaba otro programa durante el partido.
      { nombre: "Splendid (AM 990)", relator: "Daniel Mollo", tipo: "radio", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/AM990AAC.aac", lugar: "cancha", verificar: false },
      // "Relator oficial de la campaña de Boca" en Continental desde abril de 2025 (bragadoinforma.com.ar)
      { nombre: "Radio Continental (AM 590)", relator: "Julio Pavoni", tipo: "radio", url: "https://frontend.radiohdvivo.com/continental/live", lugar: "cancha", verificar: false },
      // Transmite los partidos en vivo por YouTube (por ejemplo, Boca–Gimnasia del 29/11/2026)
      { nombre: "Planeta Boca Juniors", relator: "Luciano Cofano", tipo: "youtube", url: "https://www.youtube.com/channel/UCKLmFYyYG40mSkamRNcMXRw", lugar: "estudio", verificar: false }
    ]
  },
  { id: "central-cordoba", nombre: "Central Córdoba", corto: "CCO", forma: "clasico", activo: false, escudo: { tipo: "bastones", colores: ["#111111", "#ffffff"] } },
  { id: "defensa", nombre: "Defensa y Justicia", corto: "DYJ", forma: "espanol", activo: false, escudo: { tipo: "mitad", colores: ["#ffd400", "#00804a"] } },
  { id: "riestra", nombre: "Deportivo Riestra", corto: "RIE", forma: "recto", activo: false, escudo: { tipo: "franja-h", colores: ["#ffffff", "#111111"] } },
  {
    id: "estudiantes-lp", nombre: "Estudiantes (LP)", corto: "EST", forma: "recto", activo: true, escudo: { tipo: "bastones", colores: ["#d1001f", "#ffffff"] },
    relatos: [
      // "La Transmisión Pincha", la única partidaria según vivelaplata.com.ar (final Libertadores 2026)
      { nombre: "Atentos Pinchas", relator: "Juan Manuel Tucci", tipo: "youtube", url: "https://www.youtube.com/channel/UCRqxJ75Dy7vkX2GyICdXHkg", lugar: "cancha", verificar: false },
      // Radios de La Plata (relatan a Estudiantes y a Gimnasia; no son partidarias)
      { nombre: "FM La Redonda (100.3)", relator: "Hernán Castro Balbi", tipo: "radio", url: "https://01.solumedia.com.ar:8290/stream", lugar: "cancha", verificar: false },
      { nombre: "Radio Provincia (AM 1270)", relator: "Luciano Marcelli", tipo: "radio", url: "https://streaming.provinciaradio.com.ar:7008/am", lugar: "cancha", verificar: false },
      { nombre: "Radio Universidad (AM 1390)", relator: "Damián Zárate", tipo: "radio", url: "https://stream.radiouniversidad.unlp.edu.ar:8050/am", lugar: "estudio", verificar: false }
    ]
  },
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
      { nombre: "Fútbol al Rojo Vivo", relator: "", tipo: "youtube", url: "https://www.youtube.com/channel/UCkA_hDtd5UeiBIxiWsJ8HCg", lugar: "estudio", verificar: false },
      // "La Voz del Diablo" (eqradio.net/eventos/transmisiones-de-independiente). La radio no deja leer su audio: sincroniza con el método de 3 pasos
      { nombre: "La Voz del Diablo (EQ Radio)", relator: "Gianfranco Durante", tipo: "radio", url: "https://server.laradio.online/proxy/julian_duarte?mp=/stream", lugar: "cancha", verificar: true },
      // Radios nacionales (no partidarias): suelen transmitir los partidos de Primera
      ...RADIOS_NACIONALES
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
    // Medios partidarios según el listado oficial del club (cap.org.ar/medios-partidarios), revisado el 30/11/2026
    relatos: [
      // Transmite todos los partidos en vivo por su canal de YouTube ("Transmisión RADIAL en vivo"), de local, de
      // visitante y por Copa Argentina (semifinal del 29/10/2026). En AM 1240 Cadena Uno solo tiene un programa semanal.
      { nombre: "Platense de Primera", relator: "Alejandro Rodríguez", tipo: "youtube", url: "https://www.youtube.com/channel/UCKcO6NReHhDHwoPjAeoI6PA", lugar: "cancha", verificar: false },
      // Transmite por AM 680 Radio Magna (General San Martín), pero la web de la radio y la de Deportense ya no
      // existen y no se encontró un link de audio: queda oculto hasta conseguirlo (el usuario puede pegar uno)
      { nombre: "Deportense (AM 680)", relator: "Jhonatan Sluzker", tipo: "radio", url: "", lugar: "cancha", verificar: true }
      // "Platense a lo Ancho" dejó de transmitir los partidos en 2019 (filo.news, 8/10/2019) y su web ya no existe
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
      // Costa Febre volvió a Radio del Plata desde el Torneo Clausura 2026 (debutó el 25/7 con River–Barracas;
      // notidial.com, 25/7/2026, y su Instagram). Antes, en el Apertura 2026, relataba por El Destape.
      // El link es el que usa la página oficial (amdelplata.com) y deja leer su audio.
      { nombre: "Radio del Plata (AM 1030)", relator: "Lito Costa Febre", tipo: "radio", url: "https://streaming01.shockmedia.com.ar:10217/stream", lugar: "cancha", verificar: false },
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
      { nombre: "Vélez 670 (AM 670)", relator: "", tipo: "radio", url: "", lugar: "estudio", verificar: true },
      // Radios nacionales (no partidarias): suelen transmitir los partidos de Primera
      ...RADIOS_NACIONALES
    ]
  }
];
