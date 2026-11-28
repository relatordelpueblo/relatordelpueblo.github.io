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
    opciones.rango: [min, max] valores de X posibles; los pares fuera de ese rango se ignoran (opcional)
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
        if (opciones.rango && (a.t - b.t < opciones.rango[0] || a.t - b.t > opciones.rango[1])) continue;
        const w =(pesoBase(a) * pesoBase(b)) / ((cTele.get(a.norm) || 1) * (cRel.get(b.norm) || 1));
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
