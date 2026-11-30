/*
  Relator del Pueblo — Motor de comparación.

  Recibe dos transcripciones con la hora de cada palabra:
    - la de la TELE, medida con el reloj del dispositivo (segundos)
    - la del RELATO, medida con la posición del reproductor (segundos)
  y busca el valor X = horaTele - posiciónRelato en el que más palabras coinciden.

  Con X, en cualquier momento "ahora" el relato debería estar en la posición (ahora - X).

  Si se conocen los planteles (planteles.json), se usa estimarCadenas(): busca los mismos
  jugadores nombrados en el mismo orden en la tele y en el relato. Si no, estimar(): las palabras
  que más pesan son los nombres propios, las palabras poco frecuentes y las secuencias que
  coinciden en el mismo orden.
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

  // ---------------- Nombres de jugadores ----------------
  // Cómo "suena" una palabra en castellano, para reconocer apellidos aunque la IA los escriba un poco mal
  // (Gonsales = González, Mancusso = Mancuso, Barbosa = Barboza, Piobi = Piovi…)
  function sonido(norm) {
    let s = norm.replace(/ch/g, "1").replace(/h/g, "").replace(/1/g, "ch");
    s = s.replace(/v/g, "b").replace(/w/g, "u").replace(/z/g, "s").replace(/c([ei])/g, "s$1").replace(/ll/g, "y")
      .replace(/qu/g, "k").replace(/c/g, "k").replace(/g([ei])/g, "j$1").replace(/(.)\1+/g, "$1");
    return s;
  }
  const NO_APELLIDO = new Set(["de", "del", "la", "las", "los", "van", "der", "den", "da", "do", "dos", "y", "e", "jr", "junior"]);

  /*
    Prepara la lista de jugadores del partido (apellidos) y las palabras a ignorar (nombres de los
    equipos: los dos relatores los dicen todo el tiempo y no sirven para ubicar una jugada).
    Los apellidos compuestos ("González Pírez", "Tobio Burgos") valen también por cada parte.
  */
  function prepararNombres(apellidos, ignorar) {
    const porSonido = new Map();
    for (const ap of apellidos || []) {
      const jugador = normalizar(ap.replace(/\s+/g, "")) && ap.trim();
      if (!jugador) continue;
      const partes = ap.split(/[\s-]+/).map(normalizar).filter(p => p && !NO_APELLIDO.has(p));
      for (const p of partes) {
        if (p.length < 3 || (partes.length > 1 && p.length < 4)) continue;
        const k = sonido(p);
        if (!porSonido.has(k)) porSonido.set(k, jugador);
      }
    }
    const ign = new Set();
    for (const t of ignorar || []) for (const p of String(t).split(/[\s.()-]+/)) { const n = normalizar(p); if (n.length >= 3) ign.add(n); }
    for (const n of ign) porSonido.delete(sonido(n));   // un "jugador" que se llame como el equipo no sirve
    return { porSonido, sonidos: [...porSonido.keys()], ignorar: ign };
  }

  function buscarJugador(norm, N) {
    if (!N || norm.length < 3) return null;
    const k = sonido(norm);
    if (N.porSonido.has(k)) return N.porSonido.get(k);
    if (k.length < 5) return null;                       // los apellidos cortos tienen que coincidir justo
    let mejor = null, dist = 9, empate = false;
    for (const c of N.sonidos) {
      if (Math.abs(c.length - k.length) > 2 || c.length < 5) continue;
      const lim = Math.min(c.length, k.length) >= 8 ? 2 : 1;
      const d = levenshtein(k, c, lim);
      if (d > lim) continue;
      if (d < dist) { dist = d; mejor = c; empate = false; } else if (d === dist && N.porSonido.get(c) !== N.porSonido.get(mejor)) empate = true;
    }
    return mejor && !empate ? N.porSonido.get(mejor) : null;
  }

  /*
    Convierte la salida de Whisper ({chunks:[{text, timestamp:[ini, fin]}]})
    en una lista de palabras útiles, sumando "base" a cada tiempo
    (base = hora o posición del inicio de esa grabación).
    Si se pasa N (de prepararNombres), marca los jugadores (campo "jugador") e ignora los nombres de los equipos.
  */
  function tokenizar(chunks, base, N) {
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
      if (N && N.ignorar.has(norm)) continue;
      const jugador = !COMUNES.has(norm) ? buscarJugador(norm, N) : null;
      if (jugador) {
        const prev = out[out.length - 1];
        // "Mancuso, Mancuso" o "González Pírez" seguidos cuentan como una sola mención
        if (prev && prev.jugador === jugador && base + ini - prev.t < 2) continue;
        out.push({ t: base + ini, raw: limpia, norm: "@" + normalizar(jugador), cap: true, jugador });
        continue;
      }
      if (norm.length < 4 || COMUNES.has(norm)) continue;
      out.push({ t: base + ini, raw: limpia, norm, cap: mayuscula });
    }
    return out;
  }

  /*
    Comparación por CADENAS DE JUGADORES (cuando se conocen los planteles).
    Busca los mismos jugadores nombrados en el mismo orden, en la tele y en el relato, con el mismo
    desfase X (±2,5 s) y sin grandes huecos entre uno y otro. Es lo que más confianza da:
      3 o más jugadores distintos encadenados -> 100 % (confianza alta)
      2 encadenados -> 66 % (media)
      1 -> no alcanza
    Si hay otra cadena igual de larga con un X distinto, no se decide (podría ser casualidad).
  */
  function estimarCadenas(tele, relato, opciones) {
    opciones = opciones || {};
    // Cada relator nombra al jugador en un momento un poco distinto: se toleran 3,5 s de diferencia
    const TOL = 3.5, HUECO = 15;
    const A = tele.filter(x => x.jugador), B = relato.filter(x => x.jugador);
    const pares = [];
    for (const a of A) for (const b of B) {
      if (a.jugador !== b.jugador) continue;
      const X = a.t - b.t;
      if (opciones.rango && (X < opciones.rango[0] || X > opciones.rango[1])) continue;
      pares.push({ X, ta: a.t, tb: b.t, jug: a.jugador });
    }
    const vistos = { tele: [...new Set(A.map(x => x.jugador))], relato: [...new Set(B.map(x => x.jugador))] };
    if (!pares.length) return { ok: false, confianza: "baja", motivo: "sin-cadena", apoyo: 0, vistos, metodo: "nombres" };

    function cadenaEn(Xc) {
      const Q = pares.filter(p => Math.abs(p.X - Xc) <= TOL).sort((a, b) => a.ta - b.ta || a.tb - b.tb);
      const dist = Q.map(p => new Set([p.jug])), largo = Q.map(() => 1), prev = Q.map(() => -1);
      let mejor = -1;
      for (let x = 0; x < Q.length; x++) {
        for (let y = 0; y < x; y++) {
          const a = Q[y], b = Q[x];
          if (b.ta <= a.ta || b.tb <= a.tb || b.ta - a.ta > HUECO || b.tb - a.tb > HUECO || Math.abs(b.X - a.X) > TOL) continue;
          const d = new Set(dist[y]); d.add(b.jug);
          if (d.size > dist[x].size || (d.size === dist[x].size && largo[y] + 1 > largo[x])) { dist[x] = d; largo[x] = largo[y] + 1; prev[x] = y; }
        }
        if (mejor < 0 || dist[x].size > dist[mejor].size || (dist[x].size === dist[mejor].size && largo[x] > largo[mejor])) mejor = x;
      }
      const cad = [];
      for (let k = mejor; k >= 0; k = prev[k]) cad.unshift(Q[k]);
      return cad;
    }
    const mediana = v => { const s = [...v].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

    let mejor = null;
    for (const p of pares) {
      const c = cadenaEn(p.X), d = new Set(c.map(q => q.jug)).size;
      if (!mejor || d > mejor.d || (d === mejor.d && c.length > mejor.c.length)) mejor = { c, d, X: mediana(c.map(q => q.X)) };
    }
    let segundo = 0;
    for (const p of pares) if (Math.abs(p.X - mejor.X) > 4) segundo = Math.max(segundo, new Set(cadenaEn(p.X).map(q => q.jug)).size);

    // Otras palabras (no nombres) que coinciden con ese mismo desfase: sirven solo de confirmación
    const otrasT = tele.filter(x => !x.jugador), otrasR = relato.filter(x => !x.jugador), extra = new Set();
    for (const a of otrasT) for (const b of otrasR) if (Math.abs(a.t - b.t - mejor.X) <= 1.5 && parecidas(a.norm, b.norm)) extra.add(a.norm);

    let confianza = "baja";
    if (mejor.d >= 3 && segundo < mejor.d) confianza = "alta";
    else if (mejor.d === 2 && segundo < 2) confianza = "media";        // 2 jugadores seguidos y ninguna otra cadena igual
    const porcentaje = mejor.d >= 3 ? 100 : mejor.d === 2 ? 66 : 33;
    return {
      ok: confianza !== "baja", X: mejor.X, confianza, porcentaje, apoyo: mejor.d, segundo, extra: extra.size,
      palabras: mejor.c.map(q => q.jug).filter((j, i, v) => v.indexOf(j) === i), vistos, metodo: "nombres"
    };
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

  // ---------------- Jugadas de ESPN ----------------
  /*
    ESPN publica cada jugada del partido (pase, lateral, falta, remate…) con el jugador y la hora real
    en que pasó ("wallclock", al segundo). Ejemplos de texto:
      "Lautaro Blanco (Boca Juniors) Pass at 15'"   "Foul by Mateo Pérez Curci (Independiente)."
    Se toma el nombre que está justo antes de "(equipo)" y se lo reconoce con la lista de jugadores (N).
    Devuelve [{ w (hora real, en segundos), jugador, texto }] ordenadas por hora.
  */
  const NOMBRE_ANTES_DE_EQUIPO = /((?:[A-ZÁÉÍÓÚÑÜ][\p{L}'’.-]*\s+)*[A-ZÁÉÍÓÚÑÜ][\p{L}'’.-]*)\s*\(/gu;
  function marcarJugadas(items, N) {
    const out = [];
    if (!N) return out;
    for (const p of items || []) {
      if (!p || !p.wallclock || !p.text) continue;
      const w = Date.parse(p.wallclock) / 1000;
      if (!isFinite(w)) continue;
      const vistos = new Set();
      for (const m of p.text.matchAll(NOMBRE_ANTES_DE_EQUIPO)) {
        const palabras = m[1].trim().split(/\s+/);
        // el nombre de pila no cuenta (salvo jugadores de un solo nombre, como "Murilo")
        const candidatas = palabras.length > 1 ? palabras.slice(1) : palabras;
        let jugador = null;
        for (let i = candidatas.length - 1; i >= 0 && !jugador; i--) {
          const n = normalizar(candidatas[i]);
          if (!N.ignorar.has(n)) jugador = buscarJugador(n, N);
        }
        const equipo = (p.text.slice(m.index + m[0].length).match(/^([^)]+)\)/) || [])[1] || null;
        if (jugador && !vistos.has(jugador)) { vistos.add(jugador); out.push({ w, jugador, equipo, texto: p.text }); }
      }
    }
    return out.sort((a, b) => a.w - b.w);
  }

  /*
    ANCLAR una transcripción (de la tele o de la radio) a las jugadas de ESPN.
      menciones: lo que devuelve tokenizar() (t = hora o posición de cada palabra; importan las que son jugadores)
      jugadas:   lo que devuelve marcarJugadas() (w = hora real de cada jugada)
    Busca el desfase D = t - w en el que más jugadores nombrados coinciden con una jugada de ese mismo
    jugador (±1,5 s). Cada jugada y cada nombre cuentan una sola vez. Es la "cadena de jugadores", pero
    contra una lista exacta (ESPN) en vez de contra el otro relato: por eso funciona aunque la tele y la
    radio digan cosas distintas.
    opciones: rango [Dmin, Dmax] donde puede estar D, minimo (coincidencias para darlo por bueno) y
    margen (cuántas más que el mejor desfase alternativo, a más de 4 s; 2 si no se dice).
    Además, con menos de 8 coincidencias tienen que aparecer jugadores de los dos equipos (o 3 más que el
    mejor alternativo): los mismos jugadores de un equipo tocándose la pelota una y otra vez (como
    Blanco → Villa por la izquierda) pueden armar una cadena falsa en otro momento del partido.
  */
  function anclar(menciones, jugadas, opciones) {
    opciones = opciones || {};
    const [dmin, dmax] = opciones.rango || [-Infinity, Infinity];
    const TOL = opciones.tol || 1.5, minimo = opciones.minimo || 4, margen = opciones.margen;
    const ms = (menciones || []).filter(m => m.jugador);
    const porJugador = new Map();
    for (const j of jugadas || []) { if (!porJugador.has(j.jugador)) porJugador.set(j.jugador, []); porJugador.get(j.jugador).push(j); }
    const candidatos = new Set();
    for (const m of ms) for (const j of porJugador.get(m.jugador) || []) {
      const d = m.t - j.w;
      if (d >= dmin && d <= dmax) candidatos.add(Math.round(d * 2) / 2);
    }
    const coincidencias = (D) => {
      const usadas = new Set(), pares = [];
      for (const m of ms) {
        let mejor = null, dist = TOL + 1e-9;
        for (const j of porJugador.get(m.jugador) || []) {
          if (usadas.has(j)) continue;
          const e = Math.abs(m.t - j.w - D);
          if (e <= dist) { dist = e; mejor = j; }
        }
        if (mejor) { usadas.add(mejor); pares.push({ m, j: mejor }); }
      }
      return pares;
    };
    const res = [];
    for (const D of candidatos) res.push({ D, pares: coincidencias(D) });
    res.sort((a, b) => b.pares.length - a.pares.length || a.D - b.D);
    const vacio = { ok: false, D: null, n: 0, segundo: 0, confianza: "baja", pares: [], nombres: ms.length };
    if (!res.length || !res[0].pares.length) return vacio;
    const mejor = res[0], n = mejor.pares.length;
    const lejos = res.find(r => Math.abs(r.D - mejor.D) > 4);
    const segundo = lejos ? lejos.pares.length : 0;
    // Desfase fino: la mediana de las diferencias de los pares que coinciden
    const ds = mejor.pares.map(p => p.m.t - p.j.w).sort((a, b) => a - b);
    const D = ds.length % 2 ? ds[(ds.length - 1) / 2] : (ds[ds.length / 2 - 1] + ds[ds.length / 2]) / 2;
    const equipos = new Set(mejor.pares.map(p => p.j.equipo).filter(Boolean)).size;
    const ok = n >= minimo && n >= segundo + (margen != null ? margen : 2) && (n >= 8 || equipos >= 2 || n >= segundo + 3);
    return {
      ok, D, n, segundo, confianza: ok ? "alta" : "baja", nombres: ms.length,
      pares: mejor.pares.sort((a, b) => a.m.t - b.m.t).map(p => ({ jugador: p.m.jugador, dicho: p.m.raw, t: p.m.t, w: p.j.w, texto: p.j.texto }))
    };
  }

  const api = { normalizar, tokenizar, estimar, estimarCadenas, prepararNombres, parecidas, sonido, marcarJugadas, anclar };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.RPTMotor = api;
})(typeof window !== "undefined" ? window : globalThis);
