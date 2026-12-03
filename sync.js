/*
  Relator del Pueblo — Sincronización.

  Cómo funciona (resumen para quien quiera mejorarlo):

  MÉTODO ESPN (radios, en partidos que ESPN publica jugada por jugada): un solo toque.
    La tele y la radio no se comparan entre sí (son dos relatores distintos que dicen cosas
    distintas): cada una se compara contra la lista de jugadas de ESPN, que trae cada pase,
    lateral o falta con el jugador y la hora real exacta. Así se sabe cuánto atrasada viene la
    tele y cuánto la radio. Ver sincronizarESPN().

  MÉTODO DIRECTO (radios, cuando no hay datos de ESPN): un solo toque, sin pasos.
    Mientras la radio suena, la app guarda en memoria sus últimos ~5 min, leídos directo de
    internet (limpios). Al sincronizar, la radio se calla (sigue andando), el micrófono escucha
    la tele de a 20 s y la IA busca esa misma jugada en lo que guardó de la radio.
    Ver sincronizarDirecto().

  MÉTODO CLÁSICO (YouTube, y radios que no dejan leer su audio):
    Paso 1  La tele suena, el relato está en pausa. Grabamos ~20 s de la tele.
    Paso 2  La tele en silencio. El relato suena por el parlante del dispositivo
            desde donde quedó pausado. Grabamos ~20 s del relato.
            -> Si con eso ya hay coincidencias claras, listo.
    Paso 3  (si hace falta) La tele vuelve a sonar. Grabamos de a 20 s hasta 60 s
            y vamos comparando, porque si el relato va adelantado la tele
            "llega" a esa jugada unos segundos después.

  Whisper necesita pedazos de 20 s o más: con menos entiende peor y ubica mal las palabras.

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
  // Pieza de audio que junta el sonido de a bloques de 4096 muestras y se los pasa a la app.
  async function cargarCaptura(ctx) {
    const codigo = `
      class Captura extends AudioWorkletProcessor {
        constructor() { super(); this.buf = new Float32Array(4096); this.n = 0; }
        process(inputs) {
          const ch = inputs[0] && inputs[0][0];
          // Cada bloque va con la hora del audio en que terminó (t): así se sabe a qué momento corresponde
          // aunque la página lo reciba tarde (con la pantalla apagada o la app en segundo plano llegan de a montones)
          if (ch) for (let i = 0; i < ch.length; i++) {
            this.buf[this.n++] = ch[i];
            if (this.n === this.buf.length) { this.port.postMessage({ d: this.buf.slice(0), t: currentTime + (i + 1) / sampleRate }); this.n = 0; }
          }
          return true;
        }
      }
      registerProcessor("rpt-captura", Captura);`;
    const url = URL.createObjectURL(new Blob([codigo], { type: "application/javascript" }));
    try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
  }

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
      await cargarCaptura(this.ctx);
      const fuente = this.ctx.createMediaStreamSource(this.stream);
      this.nodo = new AudioWorkletNode(this.ctx, "rpt-captura");
      this.sr = this.ctx.sampleRate;
      this.frames = 0;          // cantidad de muestras recibidas desde el inicio
      this.t0 = null;           // hora del reloj de la primera muestra
      this.oyentes = new Set();
      this.nodo.port.onmessage = (e) => {
        const bloque = e.data.d;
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

  // ======================= Memoria corta del relato (radios) =======================
  /*
    Mientras la radio suena, la app guarda los últimos ~5 min de su audio tal como llega por internet
    (limpio, sin pasar por el parlante ni el micrófono). Al sincronizar busca ahí la jugada que escucha
    en la tele. Queda solo en la memoria del dispositivo: no se guarda en disco ni se envía a ningún lado,
    y se borra al cerrar el relato.
    Hace falta que la radio deje leer su audio (CORS) y que el navegador tenga captureStream
    (Chrome, Edge y los navegadores de Android). Si no se puede, se usa la sincronización clásica.
  */
  // 5 minutos: ESPN publica cada jugada ~1 minuto después (a veces 2,5), así que para ubicar la radio
  // en esas jugadas hace falta tener guardado su audio de hace unos minutos. Ocupa ~19 MB de memoria.
  const CAPTURA_SEG = 300;
  const capturaPosible = () => typeof HTMLMediaElement !== "undefined" && "captureStream" in HTMLMediaElement.prototype;

  class CapturaRelato {
    constructor(audio) {
      this.a = audio; this.activa = true; this.tramos = []; this.ctx = null; this.pista = null; this.ultima = -1;
      this.generacion = 0;   // cambia cada vez que la radio se reconecta (lo ubicado antes deja de valer)
      this.alSonar = () => this.conectar();
      this.alVaciar = () => { this.tramos = []; this.ultima = -1; this.dif = null; this.generacion++; };   // al reconectar, la posición vuelve a 0
      audio.addEventListener("playing", this.alSonar);
      audio.addEventListener("emptied", this.alVaciar);
    }
    disponible() { return this.activa && !!this.fuente; }
    desactivar() { this.activa = false; this.cerrar(); }
    async conectar() {
      if (!this.activa || this.conectando) return;
      this.conectando = true;
      try {
        if (!this.stream) this.stream = this.a.captureStream();
        const viva = () => this.stream.getAudioTracks().find(t => t.readyState === "live");
        let pista = viva();
        for (let i = 0; !pista && i < 20; i++) { await esperar(0.1); pista = viva(); }
        if (!pista || pista === this.pista) return;
        if (!this.ctx) {
          this.ctx = new (window.AudioContext || window.webkitAudioContext)();
          await cargarCaptura(this.ctx);
          this.nodo = new AudioWorkletNode(this.ctx, "rpt-captura");
          const mudo = this.ctx.createGain(); mudo.gain.value = 0;
          this.nodo.connect(mudo).connect(this.ctx.destination);
          this.nodo.port.onmessage = e => this.recibir(e.data);
          this.razon = this.ctx.sampleRate / 16000; this.acum = 0; this.suma = 0; this.cuenta = 0;
        }
        if (this.fuente) try { this.fuente.disconnect(); } catch {}
        this.fuente = this.ctx.createMediaStreamSource(new MediaStream([pista]));
        this.fuente.connect(this.nodo);
        this.pista = pista;
        if (this.ctx.state === "suspended") await this.ctx.resume();
      } catch (e) {
        console.warn("No se puede leer el audio del relato; se usa la sincronización clásica.", e);
        this.desactivar();
      } finally { this.conectando = false; }
    }
    // Llega un bloque de audio de la radio: se pasa a 16 kHz y se anota en qué posición del reproductor está.
    // La posición sale de la hora del audio en que terminó el bloque (m.t) más la diferencia entre la
    // posición del reproductor y esa hora (que no cambia mientras la radio suena de corrido). Así no
    // importa que los bloques lleguen tarde o de a montones.
    recibir(m) {
      const bloque = m.d, a = this.a;
      if (a.paused || a.readyState < 3) { this.pausada = true; return; }   // en pausa o cargando: lo que llega es silencio
      const dif = a.currentTime - this.ctx.currentTime;
      // la diferencia se suaviza (la posición del reproductor se actualiza de a saltitos); si cambia de golpe
      // (se adelantó, se atrasó o se trabó la radio) se toma la nueva
      if (this.dif == null || this.pausada || Math.abs(dif - this.dif) > 0.3) this.dif = dif;
      else this.dif += (dif - this.dif) * 0.05;
      const r = this.razon, out = new Float32Array(Math.ceil(bloque.length / r) + 1);
      let n = 0;
      for (let i = 0; i < bloque.length; i++) {             // promedio de cada grupo de muestras (sirve de filtro)
        this.suma += bloque[i]; this.cuenta++; this.acum++;
        if (this.acum >= r) { out[n++] = this.suma / this.cuenta; this.acum -= r; this.suma = 0; this.cuenta = 0; }
      }
      if (!n) return;
      const ini = m.t + this.dif - (this.ctx.baseLatency || 0) - bloque.length / this.ctx.sampleRate;
      let t = this.tramos[this.tramos.length - 1];
      if (!t || this.pausada || Math.abs(ini - (t.p0 + t.n / 16000)) > 0.3) { t = { p0: ini, partes: [], n: 0 }; this.tramos.push(t); }
      this.pausada = false;
      t.partes.push(out.slice(0, n)); t.n += n;
      let total = this.tramos.reduce((s, x) => s + x.n, 0);
      while (total > CAPTURA_SEG * 16000 && this.tramos.length) {   // se descarta lo más viejo
        const x = this.tramos[0], p = x.partes.shift();
        x.n -= p.length; x.p0 += p.length / 16000; total -= p.length;
        if (!x.partes.length) this.tramos.shift();
      }
    }
    // [posición más vieja, posición más nueva] que hay guardadas
    rango() {
      if (!this.tramos.length) return null;
      const u = this.tramos[this.tramos.length - 1];
      return [this.tramos[0].p0, u.p0 + u.n / 16000];
    }
    // El audio guardado entre dos posiciones del reproductor (del tramo continuo que más cubre)
    recorte(desde, hasta) {
      let mejor = null, largo = 0;
      for (const t of this.tramos) {
        const a = Math.max(desde, t.p0), b = Math.min(hasta, t.p0 + t.n / 16000);
        if (b - a > largo) { largo = b - a; mejor = { t, a, b }; }
      }
      if (!mejor || largo < 3) return null;
      const { t, a, b } = mejor;
      const i0 = Math.round((a - t.p0) * 16000), i1 = Math.round((b - t.p0) * 16000);
      const audio = new Float32Array(i1 - i0);
      let o = 0, base = 0;
      for (const p of t.partes) {
        const s = Math.max(i0 - base, 0), e = Math.min(i1 - base, p.length);
        if (e > s) { audio.set(p.subarray(s, e), o); o += e - s; }
        base += p.length;
        if (base >= i1) break;
      }
      return { inicio: a, audio };
    }
    cerrar() {
      this.a.removeEventListener("playing", this.alSonar);
      this.a.removeEventListener("emptied", this.alVaciar);
      if (this.nodo) { this.nodo.port.onmessage = null; try { this.nodo.disconnect(); } catch {} }
      if (this.fuente) try { this.fuente.disconnect(); } catch {}
      if (this.ctx) this.ctx.close().catch(() => {});
      this.tramos = []; this.ctx = this.nodo = this.fuente = this.pista = null;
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
    // En los vivos, YouTube informa la hora real en que se emitió lo que se está mostrando. Devuelve esa hora
    // menos la posición (un número fijo mientras el vivo sigue), o null si no lo informa.
    refOffset() {
      try {
        const i = this.p.playerInfo || {};
        const r = i.mediaReferenceTime, c = i.currentTime;
        return r > 1e9 && isFinite(c) ? r - c : null;
      } catch { return null; }
    }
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
    refOffset() { return null; }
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
      // Para poder leer el audio de la radio (memoria corta para sincronizar) hay que pedirlo "con permiso" (CORS)
      var captura = capturaPosible() ? new CapturaRelato(audio) : null;
      if (captura) audio.crossOrigin = "anonymous";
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
      let yaSono = false;
      audio.addEventListener("playing", () => { yaSono = true; });
      // Si la radio se corta y se reconecta, vuelve al vivo y pierde el retraso aplicado: se vuelve a aplicar
      // apenas suena (si hay jugadas de ESPN, después se afina sola en segundo plano).
      audio.addEventListener("emptied", () => {
        const s = sesion;
        if (s && s.rep && s.rep.a === audio && s.retenido > 0.3 && !s.cancelar) { s.reaplicar = s.retenido; s.retenido = 0; }
      });
      audio.addEventListener("playing", () => {
        const s = sesion;
        if (!s || !s.rep || s.rep.a !== audio || !s.reaplicar) return;
        const x = s.reaplicar; s.reaplicar = 0;
        if (!s.cancelar) reaplicarRetraso(s, x);
      });
      audio.addEventListener("error", () => {
        if (!audio.error || audio.error.code === 1) return;          // 1 = cancelado por nosotros, no es un error real
        if (audio.crossOrigin && !yaSono) {
          // Puede ser una radio que no deja leer su audio: se escucha igual, pero se sincroniza con el método clásico
          audio.removeAttribute("crossorigin");
          if (captura) captura.desactivar();
          audio.src = relato.url; audio.load(); audio.play().catch(() => {});
          return;
        }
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
    sesion = { rep, relato, clave: claveMemoria, retenido: 0, ui, cancelar: null, memoriaAplicada: false, captura: captura || null };
    const s = sesion;
    const mem = Memoria.leer(claveMemoria);
    ui.memoria(mem);
    // YouTube con el atraso del relato y de la tele medidos hace poco: se sincroniza solo y con precisión
    // (con la hora de emisión que informa YouTube). Si no, o si no se puede, se usa el retraso recordado.
    const primerPlay = () => { if (sesion === s && mem && mem.adelanto > 0.3) vigilarPrimerPlay(s, mem.adelanto); };
    if (relato.tipo === "youtube" && AtrasoRelato.leer(claveMemoria, 4) && AtrasoTele.leer(claveMemoria, 6)) vigilarYouTube(s).then(hecho => { if (!hecho) primerPlay(); }, primerPlay);
    else primerPlay();
    // Radios: se van ubicando solas en las jugadas del partido mientras suenan
    if (s.captura) ubicarRadioEnFondo(s);
    return s;
  }

  async function vigilarPrimerPlay(s, adelanto) {
    await s.rep.listo;
    while (sesion === s && !s.rep.sonando()) await esperar(0.3);
    if (sesion !== s || s.memoriaAplicada) return;
    s.memoriaAplicada = true;
    await esperar(1);
    s.ui.aviso(`Aplicando el retraso recordado (${fmt(adelanto)} s)…`);
    await mover(s, -adelanto, { interrumpible: true });
    if (sesion !== s) return;
    // Ya quedó sincronizado con lo que se recordaba: se muestra así (con el ajuste fino y "volver a sincronizar")
    if (s.ui.recordado && !s.cancelar) s.ui.recordado(adelanto);
    else s.ui.aviso(`Retraso recordado aplicado: ${fmt(adelanto)} s. Si no coincide, tocá SINCRONIZAR.`);
  }

  async function reaplicarRetraso(s, x) {
    await esperar(1);
    if (sesion !== s || s.cancelar) return;
    s.ui.aviso(`La radio se reconectó: vuelvo a aplicar el retraso (${fmt(x)} s)…`);
    await mover(s, -x, { interrumpible: true });
    if (sesion === s && !s.cancelar) s.ui.aviso(`La radio se reconectó y volví a aplicar el retraso de ${fmt(x)} s. Si no coincide, ajustalo con los botones.`);
  }

  // Cada vez que la radio se reconecta su posición vuelve a empezar: lo que el usuario ajustó o confirmó
  // vale para esa "vuelta" de la radio (para YouTube, siempre la misma)
  const vueltaDe = s => s.captura ? s.captura.generacion : 0;

  /*
    El usuario confirma que quedó bien sincronizado ("Está bien así"):
      - se guarda ese retraso tal cual en la memoria de este relato (sin promediar con los anteriores);
      - la app deja de trabajar en segundo plano y no vuelve a ajustar sola (hasta que la radio se reconecte);
      - si el relato estaba ubicado en las jugadas de ESPN, se recalcula el atraso de la tele con lo que el
        usuario confirmó de oído: así la próxima radio que elija se sincroniza sola con ese valor.
  */
  function confirmar() {
    const s = sesion;
    if (!s) return null;
    s.confirmado = vueltaDe(s);
    s.ui.memoria(Memoria.guardar(s.clave, s.retenido, 1));
    const ub = radioUbicada(s);
    const Drel = ub ? ub.D : (s.relD && s.relD.vuelta === vueltaDe(s) ? s.relD.D : null);
    let tele = false;
    if (Drel != null && s.rep.sonando()) {
      const K = Date.now() / 1000 - ahora();
      AtrasoTele.guardar(s.clave, K + ahora() - s.rep.pos() + Drel);
      tele = true;
    }
    return { tele };
  }

  // Para el ajuste a mano: cuánto está retenido el relato ahora
  function estado() { const s = sesion; return s ? { retenido: s.retenido } : null; }

  /*
    Sugerencia para el ajuste a mano: con los retrasos que este dispositivo guardó antes (todo queda en el
    celu, no se manda a ningún lado). Primero el de este mismo relato con esta tele; si no, el promedio de
    los otros relatos con esta misma forma de ver el partido; si no, el promedio de todos.
  */
  function sugerencia() {
    const s = sesion; if (!s) return null;
    const tv = String(s.clave).split(".")[0], mismaTele = [], otras = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("rpt.mem.")) continue;
        const c = k.slice(8);
        if (/^(tele|relato)\./.test(c) || c.startsWith("prueba")) continue;
        const d = Memoria.leer(c);
        if (!d || !isFinite(d.adelanto) || d.adelanto < 0.5 || d.adelanto > 240) continue;
        if (c === s.clave) return { valor: d.adelanto, n: 1, base: "este" };
        (c.split(".")[0] === tv ? mismaTele : otras).push(d.adelanto);
      }
    } catch { return null; }
    const l = mismaTele.length ? mismaTele : otras;
    if (!l.length) return null;
    const prom = l.reduce((a, b) => a + b, 0) / l.length;
    return { valor: Math.round(prom * 2) / 2, n: l.length, base: mismaTele.length ? "tele" : "todas" };
  }

  // Torneos en los que ESPN no publica las jugadas al detalle (solo goles, tarjetas y cambios): ahí la app
  // casi nunca logra sincronizar sola, así que avisa antes de intentarlo
  const SIN_DETALLE = { "arg.copa": "Copa Argentina" };
  async function partidoSinDatos(s) {
    try {
      const N = await nombresDelPartido(s.relato), p = N && N.datos;
      if (!p || !SIN_DETALLE[p.torneo]) return null;
      const ini = Date.parse(p.inicio), ya = Date.now();
      return ya > ini - 30 * 60e3 && ya < ini + 4 * 3600e3 ? SIN_DETALLE[p.torneo] : null;
    } catch { return null; }
  }

  function desmontar() {
    if (sesion && sesion.cancelar) sesion.cancelar.cancelado = true;
    if (sesion && sesion.captura) sesion.captura.cerrar();   // se borra la memoria corta del relato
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
      // Si mientras tanto empieza una sincronización (que vuelve a poner play), la pausa se corta ahí y
      // se anota solo lo que de verdad duró (si no, la memoria de retrasos quedaría mal).
      const inicio = ahora();
      while (ahora() - inicio < -delta) {
        if (opciones.interrumpible && s.cancelar) break;
        await esperar(Math.min(0.1, -delta - (ahora() - inicio)));
      }
      s.retenido += Math.min(-delta, ahora() - inicio);
      if (!(opciones.interrumpible && s.cancelar)) await rep.play();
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

  // ======================= Planteles (para reconocer a los jugadores) =======================
  /*
    planteles.json lo arma GitHub cada media hora (herramientas/planteles.mjs) con los planteles y,
    los días de partido, las formaciones de los dos equipos. Viene de la propia página de la app.
    Si no está o no hay datos del club, se sincroniza igual, sin nombres.
  */
  let planteles = null, plantelesHora = 0;
  async function cargarPlanteles() {
    if (planteles && ahora() - plantelesHora < 600) return planteles;
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 4000);
      const r = await fetch("planteles.json", { cache: "no-cache", signal: c.signal });
      clearTimeout(t);
      if (r.ok) { planteles = await r.json(); plantelesHora = ahora(); }
    } catch {}
    return planteles;
  }
  // Lista de jugadores del partido de hoy de ese club (los dos equipos), o su plantel si no hay partido
  async function nombresDelPartido(relato) {
    const M = window.RPTMotor, p = await cargarPlanteles(), cod = relato.club;
    if (!p || !cod || !M.prepararNombres) return null;
    const ya = Date.now();
    const partido = (p.partidos || []).find(x => x.equipos && x.equipos.some(e => e.cod === cod) &&
      ya > Date.parse(x.inicio) - 3 * 3600e3 && ya < Date.parse(x.inicio) + 4 * 3600e3);
    const apellidos = [], ignorar = [relato.clubNombre || ""];
    if (partido) {
      for (const e of partido.equipos) {
        let lista = [...(e.titulares || []), ...(e.suplentes || [])];
        if (!lista.length && e.cod && p.clubes && p.clubes[e.cod]) lista = p.clubes[e.cod].jugadores || [];
        apellidos.push(...lista);
        ignorar.push(e.nombre || "", e.corto || "", e.sigla || "");
      }
    } else if (p.clubes && p.clubes[cod]) apellidos.push(...(p.clubes[cod].jugadores || []));
    if (!apellidos.length) return null;
    const N = M.prepararNombres(apellidos, ignorar);
    N.partido = partido ? partido.equipos.map(e => e.corto || e.nombre).join(" vs ") : null;
    N.datos = partido || null;
    return N;
  }

  // ======================= Jugadas en vivo (ESPN) =======================
  /*
    Para el método ESPN, el dispositivo consulta directamente las jugadas que ESPN publica en vivo
    (información pública). Solo pide las jugadas de ese partido: no manda ningún dato del usuario
    (sin cookies ni "referer"). ESPN publica cada jugada ~1 minuto después (casi siempre antes de 2,5 min).
    ESPN no es un servicio oficial para desarrolladores: si algún día cambia, se usa el método directo.
  */
  const ESPN_SITE = "https://site.api.espn.com/apis/site/v2/sports/soccer";
  const ESPN_CORE = "https://sports.core.api.espn.com/v2/sports/soccer/leagues";
  async function pedirJSON(url, seg) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), (seg || 8) * 1000);
    try {
      const r = await fetch(url, { signal: c.signal, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" });
      return r.ok ? await r.json() : null;
    } catch { return null; } finally { clearTimeout(t); }
  }

  class JugadasEnVivo {
    constructor(torneo, id) { this.base = `${ESPN_CORE}/${torneo}/events/${id}/competitions/${id}/plays`; this.paginas = new Map(); }
    // Trae las jugadas de los últimos ~10-15 minutos, de a páginas de 100 (las páginas llenas ya no cambian)
    async actualizar() {
      const cab = await pedirJSON(`${this.base}?limit=1`);
      if (!cab || !(cab.count > 0)) return false;
      const ultima = Math.ceil(cab.count / 100), resto = cab.count % 100;
      const primera = Math.max(1, ultima - (resto && resto < 50 ? 2 : 1));
      for (let p = primera; p <= ultima; p++) {
        const ya = this.paginas.get(p);
        if (ya && ya.length === 100) continue;
        const j = await pedirJSON(`${this.base}?limit=100&page=${p}`);
        if (j && Array.isArray(j.items)) this.paginas.set(p, j.items);
      }
      return this.paginas.size > 0;
    }
    items() { return [...this.paginas.keys()].sort((a, b) => a - b).flatMap(k => this.paginas.get(k)); }
    // Las jugadas con el jugador reconocido (se recalcula solo cuando llegan jugadas nuevas)
    jugadas(N) {
      const it = this.items();
      if (!this.cache || this.cache.n !== it.length || this.cache.N !== N) this.cache = { n: it.length, N, j: window.RPTMotor.marcarJugadas(it, N) };
      return this.cache.j;
    }
    // hora real (en segundos) de la última jugada publicada
    ultimaHora() {
      const it = this.items();
      for (let i = it.length - 1; i >= 0; i--) { const w = Date.parse(it[i].wallclock); if (isFinite(w)) return w / 1000; }
      return null;
    }
  }

  // Número del partido en ESPN (planteles.json lo trae; si no, se busca en el fixture de ese torneo)
  async function buscarEventoESPN(partido) {
    const M = window.RPTMotor, ini = Date.parse(partido.inicio);
    const nombres = (partido.equipos || []).map(e => M.normalizar(e.nombre)).filter(Boolean);
    const dias = [...new Set([-3, 0, -27, 21].map(h => new Date(ini + h * 3600e3).toISOString().slice(0, 10).replace(/-/g, "")))];
    for (const d of dias) {
      const t = await pedirJSON(`${ESPN_SITE}/${partido.torneo}/scoreboard?dates=${d}`, 6);
      for (const ev of (t && t.events) || []) {
        const comp = ev.competitions && ev.competitions[0];
        const eq = ((comp && comp.competitors) || []).map(c => M.normalizar(c.team && c.team.displayName));
        const todos = nombres.length && nombres.every(n => eq.includes(n));
        if (todos || (ev.date === partido.inicio && nombres.some(n => eq.includes(n)))) return ev.id;
      }
    }
    return null;
  }

  // ¿Se puede usar el método ESPN? Hace falta el partido de hoy (planteles.json) y jugadas recientes
  // publicadas (o sea, la pelota en juego: en el entretiempo o antes de empezar no hay).
  async function prepararESPN(s) {
    try {
      const N = await nombresDelPartido(s.relato);
      const partido = N && N.datos;
      if (!partido || !partido.torneo || !N.sonidos.length) return null;
      const ini = Date.parse(partido.inicio), ya = Date.now();
      if (!(ya > ini - 15 * 60e3 && ya < ini + 4 * 3600e3)) return null;
      const id = partido.id || await buscarEventoESPN(partido);
      if (!id) return null;
      const vivo = new JugadasEnVivo(partido.torneo, id);
      if (!await vivo.actualizar()) return null;
      const u = vivo.ultimaHora();
      if (!u || ya / 1000 - u > 6 * 60) return null;
      // Hace falta el detalle jugada por jugada (~13 por minuto). En algunos torneos ESPN publica solo goles,
      // tarjetas y cambios (por ejemplo, la Copa Argentina): ahí no sirve y se usa el método de siempre.
      const recientes = vivo.items().filter(p => { const w = Date.parse(p.wallclock) / 1000; return isFinite(w) && ya / 1000 - w < 15 * 60; }).length;
      if (recientes < 40) return null;
      return { N, vivo };
    } catch { return null; }
  }
  // Con planteles: cadenas de jugadores. Sin planteles: la comparación general de palabras.
  function comparar(tele, relato, N, opciones) {
    const M = window.RPTMotor;
    return N && N.sonidos.length && M.estimarCadenas ? M.estimarCadenas(tele, relato, opciones) : M.estimar(tele, relato, opciones);
  }
  // Texto que explica en qué se basó el resultado (o qué escuchó, si no encontró nada)
  function explicar(r, tele, relato) {
    if (r && r.ok && r.metodo === "nombres")
      return `<br><small>Jugadores en el mismo orden: ${esc(r.palabras.join(" → "))} · coincidencia ${r.porcentaje}%</small>`;
    if (r && r.ok) return `<br><small>Palabras que coincidieron: ${esc(r.palabras.slice(0, 6).join(", "))} · confianza ${r.confianza}</small>`;
    const j = l => [...new Set(l.filter(x => x.jugador).map(x => x.jugador))].slice(0, 8).join(", ") || "ninguno";
    const intento = r && r.metodo === "nombres" && r.palabras && r.palabras.length
      ? ` · mejor intento: ${esc(r.palabras.join(" → "))}${r.segundo >= r.apoyo ? " (había otra cadena igual en otro momento)" : ""}` : "";
    return `<br><small>Jugadores que reconocí · en la tele: ${esc(j(tele))} · en el relato: ${esc(j(relato))}${intento}</small>`;
  }

  // ======================= Método ESPN: lo que se recuerda =======================
  /*
    Lo que mide el método ESPN se guarda por separado (solo en este dispositivo):
      - el ATRASO DE LA TELE respecto de la hora real, por forma de ver el partido (cable/streaming/satelital
        y canal). Sirve para cualquier relato: si un relato ya está ubicado, se sincroniza sin volver a
        escuchar la tele.
      - el ATRASO DE UN RELATO DE YOUTUBE respecto de la hora real (cuánto tarda ese relator en ver la jugada
        y contarla), medido con la hora de emisión que informa YouTube. Sirve si se recarga la página o se
        vuelve a entrar durante el mismo partido.
  */
  const parteTele = clave => { const t = String(clave || "").split(".")[0]; return t && !t.includes("?") ? t : null; };
  const AtrasoTele = {
    leer(clave, horas) {
      const t = parteTele(clave); if (!t) return null;
      const d = Memoria.leer("tele." + t);
      return d && isFinite(d.D) && Date.now() - Date.parse(d.fecha) < horas * 3600e3 ? d : null;
    },
    guardar(clave, D) { const t = parteTele(clave); if (!t) return; try { localStorage.setItem("rpt.mem.tele." + t, JSON.stringify({ D, fecha: new Date().toISOString() })); } catch {} }
  };
  const parteRelato = clave => String(clave || "").split(".").slice(1).join(".");
  const AtrasoRelato = {
    leer(clave, horas) {
      const d = Memoria.leer("relato." + parteRelato(clave));
      return d && isFinite(d.S) && Date.now() - Date.parse(d.fecha) < horas * 3600e3 ? d : null;
    },
    guardar(clave, S) { try { localStorage.setItem("rpt.mem.relato." + parteRelato(clave), JSON.stringify({ S, fecha: new Date().toISOString() })); } catch {} }
  };

  // ¿La IA ya está descargada en este dispositivo? (en segundo plano no se descarga nada)
  async function iaGuardada() {
    if (ia.lista) return true;
    try {
      const c = await caches.open("rdp-ia-v2");
      return !!(await c.match(new URL("ia/modelos/onnx-community/whisper-small_timestamped/onnx/decoder_model_merged_quantized.onnx", location.href).href));
    } catch { return false; }
  }

  // ======================= Método ESPN: ubicar la radio =======================
  /*
    Lo que se lleva averiguado de la radio lo comparten el segundo plano y la sincronización. Vale mientras
    la radio no se reconecte (al reconectar, su posición vuelve a empezar de cero).
  */
  function estadoRadio(s) {
    const g = s.captura.generacion;
    if (!s.radio || s.radio.gen !== g) s.radio = { gen: g, tok: [], hechos: [], ventanas: 0, ancla: null, hora: 0 };
    return s.radio;
  }
  const radioUbicada = s => {
    const r = s.captura && s.radio && s.radio.gen === s.captura.generacion ? s.radio : null;
    return r && r.ancla && r.ancla.ok && ahora() - r.hora < 30 * 60 ? r.ancla : null;
  };
  // Con más pedazos revisados la ubicación se afina (más coincidencias = más precisa): se sigue hasta AFINADA.
  const AFINADA = 12;
  function intentarRadio(s, N, vivo, K) {
    const r = estadoRadio(s);
    if (!r.tok.length || (r.ancla && r.ancla.ok && r.ancla.n >= AFINADA)) return;
    const c = s.rep.pos() - (K + ahora());                // posición de la radio - hora real
    const nueva = window.RPTMotor.anclar(r.tok, vivo.jugadas(N), { rango: [c - 40, c + 180 + Math.max(0, s.retenido || 0)], minimo: 4 });
    if (nueva.ok) { if (!(r.ancla && r.ancla.ok)) r.hora = ahora(); r.ancla = nueva; }
    else if (!(r.ancla && r.ancla.ok)) r.ancla = nueva;   // si ya estaba ubicada, se mantiene lo de antes
  }
  // Transcribe el próximo pedazo de 30 s de la radio cuyas jugadas ESPN ya publicó (el más nuevo que falte)
  // y prueba ubicarla. Devuelve false si todavía no hay ningún pedazo para revisar.
  async function pasoRadio(s, N, vivo, K, chequear, alTexto, soloUbicar) {
    const r = estadoRadio(s), cap = s.captura;
    if (r.ancla && r.ancla.ok && (soloUbicar || r.ancla.n >= AFINADA)) return false;
    const rr = cap.rango(), u = vivo.ultimaHora();
    if (!rr || !u) return false;
    const limite = Math.min(rr[1], s.rep.pos() - (K + ahora() - u));   // lo que sonaba cuando pasó la última jugada publicada
    let v = null;
    for (let b = limite; b - 30 >= rr[0] - 0.01; b -= 5) {
      const a = b - 30;
      const pisa = r.hechos.reduce((acc, [x, y]) => acc + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0);
      if (pisa <= 5) { v = { a, b }; break; }
    }
    if (!v) return false;
    r.hechos.push([v.a, v.b]);
    const rec = cap.recorte(v.a, v.b);
    if (!rec || rec.audio.length < 20 * 16000) return true;
    r.ventanas++;
    const t = await ia.transcribir(rec.audio);
    if (chequear) chequear();
    if (r !== estadoRadio(s)) return true;               // la radio se reconectó mientras tanto
    if (alTexto) alTexto(t.texto);
    r.tok.push(...window.RPTMotor.tokenizar(t.chunks, rec.inicio, N));
    intentarRadio(s, N, vivo, K);
    return true;
  }

  /*
    EN SEGUNDO PLANO: mientras suena una radio durante un partido con jugadas de ESPN, la app la va ubicando
    sola, sin que el usuario haga nada (empieza apenas arranca el partido). Así, al tocar SINCRONIZAR solo
    hace falta escuchar la tele. Y si el atraso de la tele ya se midió antes (con cualquier relato), la radio
    se sincroniza sola, sin usar el micrófono.
    Solo si la IA ya está descargada (no la descarga en segundo plano) y la radio está sonando. Revisa como
    mucho unos pedazos por vez para no gastar batería de más.
  */
  async function ubicarRadioEnFondo(s) {
    let espn = null, buscado = 0, consultado = 0, limite = 10;
    // Registro corto de lo que hace (para revisar desde la consola; no se manda a ningún lado)
    const traza = m => { const t = s.fondoTraza || (s.fondoTraza = []); t.push(`${Math.round(ahora())} ${m}`); if (t.length > 40) t.shift(); };
    await esperar(15);
    while (sesion === s && s.captura && s.captura.activa) {
      try {
        if (s.cancelar || ajustando || !s.rep.sonando() || !s.captura.disponible()) { await esperar(5); continue; }
        if (s.confirmado === vueltaDe(s)) { await esperar(10); continue; }   // el usuario confirmó: no se toca más
        if (!espn) {
          if (buscado && ahora() - buscado < 120) { await esperar(5); continue; }
          buscado = ahora();
          if (!(await iaGuardada())) { traza("la IA no está descargada"); continue; }
          espn = await prepararESPN(s);                   // antes del partido o en el entretiempo no hay: se reintenta
          traza(espn ? "hay jugadas de ESPN" : "no hay jugadas de ESPN recientes");
          if (!espn) continue;
          consultado = ahora();
        }
        const K = Date.now() / 1000 - ahora();
        if (radioUbicada(s)) {
          await aplicarConTeleRecordada(s, K);
          // ya ubicada: se siguen revisando unos pedazos más para afinarla (si no llegó a AFINADA)
          if (radioUbicada(s).n >= AFINADA) { await esperar(10); continue; }
        }
        if (estadoRadio(s).ventanas >= limite) { await esperar(90); limite += 2; continue; }
        if (ahora() - consultado > 30) { consultado = ahora(); if (await espn.vivo.actualizar()) intentarRadio(s, espn.N, espn.vivo, K); continue; }
        await ia.asegurar();
        if (s.cancelar || sesion !== s) continue;
        const hizo = await pasoRadio(s, espn.N, espn.vivo, K);
        if (hizo) { const r = estadoRadio(s); traza(`pedazo ${r.ventanas}: ${r.ancla ? r.ancla.n + " vs " + r.ancla.segundo : "-"}`); }
        await esperar(hizo ? 2 : 10);
      } catch (e) { traza("error: " + (e && e.message)); await esperar(10); }
    }
  }

  // Radio ubicada + atraso de la tele medido hace poco: se sincroniza sola, sin escuchar la tele.
  // Si después, con más jugadas reconocidas, la ubicación de la radio se corre más de 1 s, se corrige
  // (salvo que el usuario ya haya ajustado a mano: ahí manda él).
  async function aplicarConTeleRecordada(s, K) {
    const tele = AtrasoTele.leer(s.clave, 6), a = radioUbicada(s);
    if (!tele || !a || s.cancelar || s.ajustadoAMano === vueltaDe(s) || s.confirmado === vueltaDe(s)) return;
    if (s.sincD != null && Math.abs(a.D - s.sincD) < 1) return;   // ya está aplicada esta ubicación (o una casi igual)
    const primera = s.sincD == null;
    s.sincD = a.D;
    const adelanto = s.rep.pos() - a.D - (K + ahora() - tele.D);
    if (Math.abs(adelanto) < 0.6) return;                // ya está sincronizada
    const deseado = s.retenido + adelanto;
    s.ui.aviso(primera ? `Ajustando la radio con el atraso de tu tele que medí antes (${fmt(adelanto)} s)…`
      : `Afinando la sincronización con más jugadas reconocidas (${fmt(adelanto)} s)…`);
    const faltante = await mover(s, -adelanto, { interrumpible: true });
    if (sesion !== s || s.cancelar) return;
    const mem = Memoria.leer(s.clave);
    s.ui.memoria(Memoria.guardar(s.clave, deseado, mem ? 0.4 : 1));
    if (faltante > 0.5) s.ui.aviso(`La radio va ${fmt(faltante)} s atrasada respecto de tu tele y no se puede adelantar. Tocá SINCRONIZAR.`);
    else if (primera && s.ui.recordado) s.ui.recordado(deseado, "ubicada");
    else s.ui.aviso(`Afiné la sincronización: la radio suena ${fmt(deseado)} s más tarde.`);
  }

  // ======================= Método ESPN: escuchar con el micrófono =======================
  /*
    Escucha con el micrófono de a 20 s (con menos, Whisper entiende peor) y ubica lo que oye en las jugadas
    de ESPN, hasta lograrlo o hasta "maxSeg". Como ESPN publica cada jugada ~1 minuto después, sigue
    escuchando mientras tanto y corta apenas lo ubica. Después de dejar de escuchar espera hasta "esperaFinal"
    segundos más a que lleguen las últimas jugadas.
      marca(t):   pasa el momento de cada pedazo (reloj interno) a la escala que se ancla: hora real para la
                  tele; posición del reproductor para un relato que suena por el parlante.
      mientras(): trabajo para cuando la IA está libre (ubicar la radio); devuelve true si hizo algo.
  */
  async function escucharYAnclar(o) {
    const M = window.RPTMotor, tok = [], trozos = [];
    let ancla = null, seg = 0, parar = false, grabando = false, nivelBajo = true, finEscucha = null, avisar = null;
    let limite = o.maxSeg, extendido = false;
    const señal = { get cancelado() { return o.cancelar.cancelado || parar; } };
    const grabarHasta = () => {
      grabando = true;
      (async () => {
        try {
          while (!parar && seg < limite) {
            const t = await grabador.grabar(20, p => { if (!parar && o.alAvanzar) o.alAvanzar(Math.min(1, (seg + 20 * p) / o.maxSeg)); }, señal);
            seg += 20; trozos.push(t);
            if (avisar) { avisar(); avisar = null; }
          }
        } catch {} finally { grabando = false; if (avisar) { avisar(); avisar = null; } }
      })();
    };
    grabarHasta();
    const terminar = () => {
      if (finEscucha != null) return;
      finEscucha = ahora(); parar = true; grabando = false;
      grabador.detener();                                 // el micrófono se cierra apenas termina de escuchar
      if (o.alTerminar) o.alTerminar(ancla);
    };
    // Con un atraso recordado se busca cerca de ese valor (rango chico, alcanzan menos nombres); por si cambió
    // mucho, también se busca en todo el rango (con la exigencia normal) y gana la que tenga más coincidencias.
    const intentar = () => {
      if (!tok.length) return;
      const j = o.vivo.jugadas(o.N);
      ancla = M.anclar(tok, j, { rango: o.rango, minimo: o.minimo });
      if (o.rangoAmplio) {
        const b = M.anclar(tok, j, { rango: o.rangoAmplio, minimo: 4 });
        if (b.ok && (!ancla.ok || b.n > ancla.n)) ancla = b;
      }
    };
    let consultado = ahora();
    try {
      for (;;) {
        o.chequear();
        if (ahora() - consultado >= 15) { consultado = ahora(); if (await o.vivo.actualizar()) intentar(); o.chequear(); }
        if (ancla && ancla.ok) break;
        if (trozos.length) {
          const t = trozos.shift();
          if (t.nivel > 0.004) nivelBajo = false;
          await o.iaLista; o.chequear();
          const r = await ia.transcribir(t.audio);
          o.chequear();
          if (o.alTexto) o.alTexto(r.texto);
          tok.push(...M.tokenizar(r.chunks, o.marca(t.inicio), o.N));
          intentar();
          continue;
        }
        if (!grabando && finEscucha == null) {
          // Casi (le falta 1 de diferencia con el mejor alternativo): se escucha un minuto más en vez de rendirse
          const casi = ancla && ancla.n >= o.minimo && ancla.n >= ancla.segundo + 1;
          if (casi && !extendido && o.extra) { extendido = true; limite += o.extra; grabarHasta(); if (o.alExtender) o.alExtender(); continue; }
          terminar();
        }
        if (finEscucha != null && ahora() - finEscucha > o.esperaFinal) break;
        if (o.mientras && await o.mientras()) continue;
        if (grabando) { await new Promise(res => { avisar = res; setTimeout(res, 1000); }); continue; }
        if (o.alEsperar) o.alEsperar(ahora() - finEscucha);
        await esperar(1);
      }
    } finally { terminar(); }
    return { ancla, tok, nivelBajo, seg };
  }

  // Registra la posición del relato a lo largo del tiempo, para saber qué parte del relato sonaba en cada
  // momento en que el micrófono lo escuchó por el parlante.
  function muestreador(rep) {
    const m = [];
    const id = setInterval(() => { try { if (rep.sonando()) { m.push([ahora(), rep.pos()]); if (m.length > 3000) m.shift(); } } catch {} }, 250);
    return {
      parar: () => clearInterval(id),
      posEn(a) {
        let mejor = null;
        for (const x of m) if (!mejor || Math.abs(x[0] - a) < Math.abs(mejor[0] - a)) mejor = x;
        return mejor ? mejor[1] + (a - mejor[0]) : null;
      }
    };
  }

  // Aplica el resultado. Dtele: cuánto atrasada viene la tele (hora real). Drel: posición del relato - hora
  // real de la jugada que cuenta. Devuelve { adelanto, deseado, faltante }.
  async function aplicarESPN(s, ui, Dtele, Drel, K, quien) {
    const rep = s.rep;
    const adelanto = rep.pos() - Drel - (K + ahora() - Dtele);   // cuánto más hay que retener el relato desde cómo suena ahora
    const mem = Memoria.leer(s.clave);
    let deseado = s.retenido + adelanto;                 // lo que se guarda en la memoria de retrasos
    if (adelanto > 0.5) ui.paso(2, `¡Lo encontré! Atrasando ${quien} ${fmt(adelanto)} s…`, [.97, .99]);
    let faltante = await mover(s, -adelanto, { reanudar: true });
    // Se verifica que haya quedado donde tiene que estar (un vivo de YouTube sin "volver atrás" puede saltar
    // de nuevo al vivo al retomar la pausa) y, si no, se corrige una vez más.
    let resto = null;
    if (!(faltante > 0.5) && sesion === s) {
      await esperar(1.5);
      resto = rep.pos() - Drel - (K + ahora() - Dtele);
      if (Math.abs(resto) > 1.5 && sesion === s) { faltante = await mover(s, -resto, { reanudar: true }); deseado += resto; }
    }
    ui.memoria(Memoria.guardar(s.clave, deseado, mem ? 0.4 : 1));
    return { adelanto, deseado, faltante, resto };
  }

  const jugadoresDe = l => [...new Set(l.filter(x => x.jugador).map(x => x.jugador))].slice(0, 8).join(", ") || "ninguno";
  const oidosDe = l => l.filter(x => x.jugador).map(x => ({ jugador: x.jugador, dicho: x.raw, t: +x.t.toFixed(1) }));
  const relojDe = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
  const MSG_TELE_BAJA = "La tele se escuchó muy bajo. <strong>Subí el volumen de la tele</strong>, acercá el celu y probá de nuevo.";
  const MSG_TELE_NO = "No pude ubicar lo que escuché de la tele en las jugadas del partido. Probá de nuevo en un momento con la pelota en juego (no en una pausa ni en una repetición).";

  // ======================= Sincronización =======================
  // Radios que dejan leer su audio: método ESPN si hay jugadas en vivo de ese partido; si no, el directo.
  // YouTube y radios que no dejan leer su audio: método ESPN "por el aire" si hay jugadas; si no, el clásico.
  async function sincronizar(ui) {
    const s = sesion;
    if (!s || s.cancelar) return;
    const cancelar = s.cancelar = { cancelado: false };
    const cancelado = () => {
      if (!cancelar.cancelado && sesion === s) return false;
      s.rep.silenciar(false); s.cancelar = null;
      if (sesion === s) ui.fin(false, "Sincronización cancelada.");
      return true;
    };
    ia.asegurar((p, total) => ui.descarga(p, total)).catch(() => {});   // la IA se va cargando mientras tanto
    if (s.captura && s.captura.activa) {
      if (ui.pasos) ui.pasos(["1 · Escuchar la tele", "2 · Buscar la jugada"], { 1: "OÍDO", 2: "UFFF" });
      ui.paso(0, "Preparando…");
      const espnListo = Promise.race([prepararESPN(s), esperar(10).then(() => null)]);
      if (!s.captura.disponible()) {
        // Todavía no sonó nunca: se pone a andar sin sonido para empezar a guardar su audio
        try {
          s.rep.silenciar(true);
          if (!s.rep.sonando()) await s.rep.play();
          for (let i = 0; i < 30 && s.captura.activa && !s.captura.disponible(); i++) await esperar(0.1);
        } catch {}
      }
      const espn = await espnListo;
      if (cancelado()) return;
      if (!espn && await avisarSinDatos(s, ui)) return;
      if (s.captura.disponible()) return espn ? sincronizarESPN(s, ui, espn.N, espn.vivo) : sincronizarDirecto(s, ui);
      s.rep.silenciar(false);
    } else {
      if (ui.pasos) ui.pasos(["1 · Escuchar la tele", "2 · Escuchar el relato"], { 1: "OÍDO", 2: "SHHH" });
      ui.paso(0, "Preparando…");
      try { await s.rep.listo; } catch {}
      const espn = await Promise.race([prepararESPN(s), esperar(10).then(() => null)]);
      if (cancelado()) return;
      if (espn) return sincronizarESPNaire(s, ui, espn.N, espn.vivo);
      if (await avisarSinDatos(s, ui)) return;
    }
    s.cancelar = null;
    return sincronizarClasico(ui);
  }

  // Partido sin jugadas al detalle (Copa Argentina): la primera vez se avisa y se ofrece ajustar a mano o
  // intentar igual; si el usuario elige intentar igual, ya no se vuelve a avisar en esta sesión
  async function avisarSinDatos(s, ui) {
    if (s.avisoSinDatos) return false;
    const torneo = await partidoSinDatos(s);
    if (!torneo || sesion !== s) return false;
    s.avisoSinDatos = true;
    s.rep.silenciar(false);
    s.cancelar = null;
    ui.fin(false, `En los partidos de <strong>${esc(torneo)}</strong> no se publican las jugadas al detalle, así que la app casi nunca logra sincronizar sola. Te conviene <strong>ajustarlo a mano</strong>: lo hacés una vez y la app lo recuerda para la próxima. Si querés, podés intentar igual.`, { sinDatos: true });
    return true;
  }

  /*
    Método ESPN para radios (un solo toque):
      - La radio: se transcriben pedazos de 30 s de su memoria corta (de los que ESPN ya publicó las jugadas)
        y se busca la cadena de jugadores nombrados en la lista de ESPN (motor.anclar). Eso dice cuánto
        atrasada viene la radio. Muchas veces ya está hecho en segundo plano (ubicarRadioEnFondo).
      - La tele: el micrófono la escucha con la radio callada hasta ubicarla (hasta 2 min). Si el atraso de
        esa tele se midió antes, se busca cerca de ese valor (alcanzan menos nombres: es más rápido).
      - Con los dos atrasos se ajusta la radio (aplicarESPN).
    Los relojes: la tele se mide con el reloj del dispositivo pasado a hora real (K); la radio, con la
    posición del reproductor. Si el reloj del dispositivo está corrido, el error se cancela.
  */
  async function sincronizarESPN(s, ui, N, vivo) {
    const cancelar = s.cancelar || (s.cancelar = { cancelado: false });
    const chequear = () => { if (cancelar.cancelado || sesion !== s) throw new Error("cancelado"); };
    const rep = s.rep, K = Date.now() / 1000 - ahora(), T0 = ahora();
    let mudo = false, tele = null;
    mantenerPantalla("sincronizar", true);
    try {
      const iaLista = ia.asegurar((p, total) => ui.descarga(p, total));
      ui.paso(0, "Pidiendo permiso para usar el micrófono…");
      await grabador.iniciar();
      chequear();
      rep.silenciar(true); mudo = true;                  // el celu se calla; la radio sigue entrando a la memoria
      if (!rep.sonando()) await rep.play();
      chequear();

      const radio = estadoRadio(s);
      const radioOk = () => !!radioUbicada(s);
      const paso = () => pasoRadio(s, N, vivo, K, chequear, t => ui.texto("relato", t, true), true);   // afinar queda para el segundo plano
      s.ajustadoAMano = s.confirmado = null;             // sincronización nueva: lo que se afine después vale
      // Si el atraso de esta tele se midió antes, se busca cerca (±20 s) y alcanzan 3 nombres en vez de 4
      const previa = AtrasoTele.leer(s.clave, 24 * 60);
      const rangoTele = previa ? [previa.D - 20, previa.D + 20] : [-40, 200];

      let avisado = "", avisadoHora = 0;
      const avisar = (t, avance, forzar) => {
        if (!forzar && (t === avisado || ahora() - avisadoHora < 3)) return;
        avisado = t; avisadoHora = ahora(); ui.paso(2, t, [avance, .97]);
      };
      ui.paso(1, radioOk()
        ? "Escuchando la tele… La radio ya la tenía ubicada: apenas reconozca unas jugadas en la tele, listo."
        : "Escuchando la tele… Dejala con volumen y el celu cerca. Puede tardar uno o dos minutos: espero a que el partido publique esas jugadas.", [0, .6]);
      const r = await escucharYAnclar({
        cancelar, chequear, N, vivo, iaLista, rango: rangoTele, minimo: previa ? 3 : 4, maxSeg: 120, extra: 60, esperaFinal: 150,
        rangoAmplio: previa ? [-40, 200] : null,
        marca: a => K + a,
        alExtender: () => ui.paso(1, "Casi la tengo: escucho la tele un minuto más…", [.5, .6]),
        alAvanzar: p => ui.progreso(p),
        alTexto: t => ui.texto("tele", t, true),
        alTerminar: () => { if (mudo) { rep.silenciar(false); mudo = false; } },   // la radio vuelve a sonar
        mientras: () => radioOk() ? false : paso(),
        alEsperar: x => avisar(`Ya escuché la tele. Espero que el partido publique esas jugadas (suele tardar 1 o 2 minutos)… ${relojDe(x)}`, .6 + .37 * Math.min(1, x / 150))
      });
      tele = r.ancla;
      const teleOk = !!(tele && tele.ok);
      // La tele ya está; si falta la radio, se sigue (ya suena) hasta 5 minutos
      const finTele = ahora();
      let consultado = ahora();
      while (teleOk && !radioOk() && ahora() - finTele < 300) {
        chequear();
        avisar(`Ya ubiqué la tele. Ahora ubico la radio (ya suena de nuevo): reviso el pedazo ${Math.max(1, radio.ventanas + 1)} de 30 segundos` +
          (radio.ancla && radio.ancla.n ? ` · ${radio.ancla.n} ${radio.ancla.n === 1 ? "jugada coincide" : "jugadas coinciden"}` : "") + "…", .6 + .37 * Math.min(1, radio.ventanas / 8));
        if (await paso()) continue;
        if (ahora() - consultado >= 15) { consultado = ahora(); if (await vivo.actualizar()) intentarRadio(s, N, vivo, K); }
        chequear();
        await esperar(3);
      }
      if (mudo) { rep.silenciar(false); mudo = false; }

      const ancla = radioUbicada(s) || radio.ancla;
      s.diagnostico = { metodo: "espn", segundos: ahora() - T0, teleSeg: r.seg, tele, radio: ancla, ventanasRadio: radio.ventanas, jugadas: vivo.jugadas(N).length, partido: N.partido, oidoTele: oidosDe(r.tok), oidoRadio: oidosDe(radio.tok), K, telePrevia: previa && previa.D };
      if (!teleOk || !radioOk()) {
        const msg = !teleOk ? (r.nivelBajo ? MSG_TELE_BAJA : MSG_TELE_NO)
          : "Ubiqué la tele, pero no la radio: puede que haya estado en una tanda de publicidad. Probá de nuevo en unos minutos.";
        if (teleOk) AtrasoTele.guardar(s.clave, tele.D);
        ui.fin(false, msg + `<br><small>Jugadores que reconocí · en la tele: ${esc(jugadoresDe(r.tok))} · en la radio: ${esc(jugadoresDe(radio.tok))}</small>`);
        return;
      }
      AtrasoTele.guardar(s.clave, tele.D);
      s.sincD = radioUbicada(s).D;                        // en segundo plano solo se corrige si esto se corre más de 1 s
      const res = await aplicarESPN(s, ui, tele.D, radioUbicada(s).D, K, "la radio");
      Object.assign(s.diagnostico, res);

      const nombres = tele.pares.map(p => p.jugador).filter((x, i, l) => l.indexOf(x) === i).slice(0, 5).join(" → ");
      const detalle = `<br><small>Jugadas del partido que reconocí en la tele: ${esc(nombres)} (${tele.n}) · en la radio: ${radio.ventanas ? radioUbicada(s).n : "ya la tenía ubicada"}</small>`;
      if (res.faltante > 0.5) {
        ui.fin(true, `La radio va <strong>${fmt(res.faltante)} s atrasada</strong> respecto de tu tele y no se puede adelantar. Si podés, <strong>pausá la tele ${Math.round(res.faltante)} segundos</strong> y después ajustá con los botones.` + detalle, true);
      } else {
        ui.fin(true, `¡Sincronizado! La radio iba <strong>${fmt(res.deseado)} s ${res.deseado >= 0 ? "adelantada" : "atrasada"}</strong> respecto de tu tele. Ya podés <strong>silenciar la tele</strong>.` + detalle);
      }
    } catch (e) {
      if (mudo) rep.silenciar(false);
      if (String(e.message) === "cancelado") { if (sesion === s) ui.fin(false, "Sincronización cancelada."); }
      else {
        console.error(e);
        ui.fin(false, e && e.name === "NotAllowedError" ? "No hay permiso para usar el micrófono. Habilitalo en el navegador y probá de nuevo." : "Algo falló: " + esc(e.message || e));
      }
    } finally {
      grabador.detener();
      mantenerPantalla("sincronizar", false);
      s.cancelar = null;
    }
  }

  /*
    Método ESPN "POR EL AIRE" (YouTube y radios que no dejan leer su audio):
    la app no puede leer el audio de YouTube directamente (el navegador no lo permite), así que lo escucha
    con el micrófono, por el parlante del celu. Como la tele y el relato se ubican cada uno por su lado
    contra las jugadas de ESPN, no hace falta oírlos al mismo tiempo:
      1. La tele: el relato se pone en silencio y el micrófono escucha la tele hasta ubicarla. Si el atraso
         de esa tele se midió hace poco (con cualquier relato), este paso se saltea.
      2. El relato: el usuario silencia la tele (lo iba a hacer igual para escuchar el relato) y el micrófono
         escucha el relato por el parlante del celu, mientras el usuario lo disfruta. Hace falta el parlante:
         con auriculares el micrófono no lo oye.
      3. Se ajusta el relato. Si el relato va más atrasado que la tele (el relator ve el partido con más
         demora, por ejemplo por streaming), no se puede adelantar más allá del vivo: se avisa.
  */
  async function sincronizarESPNaire(s, ui, N, vivo) {
    const cancelar = s.cancelar || (s.cancelar = { cancelado: false });
    const chequear = () => { if (cancelar.cancelado || sesion !== s) throw new Error("cancelado"); };
    const rep = s.rep, K = Date.now() / 1000 - ahora(), T0 = ahora();
    let mudo = false, mues = null;
    mantenerPantalla("sincronizar", true);
    if (ui.pasos) ui.pasos(["1 · Escuchar la tele", "2 · Escuchar el relato"], { 1: "OÍDO", 2: "SHHH" });
    try {
      const iaLista = ia.asegurar((p, total) => ui.descarga(p, total));
      ui.paso(0, "Pidiendo permiso para usar el micrófono…");
      await grabador.iniciar();
      chequear();
      const diag = s.diagnostico = { metodo: "espn-aire", partido: N.partido, K };

      // ---- 1. La tele ----
      let Dtele = null, rTele = null;
      const fresca = AtrasoTele.leer(s.clave, 6);
      if (fresca) Dtele = fresca.D;
      else {
        rep.silenciar(true); mudo = true;
        if (!rep.sonando()) { try { await rep.play(); } catch {} }
        const previa = AtrasoTele.leer(s.clave, 24 * 60);
        ui.paso(1, "Escuchando la tele (el relato queda en silencio)… Dejala con volumen y el celu cerca. Puede tardar uno o dos minutos: espero a que el partido publique esas jugadas.", [0, .45]);
        rTele = await escucharYAnclar({
          cancelar, chequear, N, vivo, iaLista, rango: previa ? [previa.D - 20, previa.D + 20] : [-40, 200], minimo: previa ? 3 : 4, maxSeg: 120, extra: 60, esperaFinal: 150,
          rangoAmplio: previa ? [-40, 200] : null,
          marca: a => K + a, alAvanzar: p => ui.progreso(p), alTexto: t => ui.texto("tele", t, true),
          alExtender: () => ui.paso(1, "Casi la tengo: escucho la tele un minuto más (el relato sigue en silencio)…", [.35, .45]),
          alEsperar: x => ui.aviso(`Espero que el partido publique esas jugadas (suele tardar 1 o 2 minutos)… ${relojDe(x)}`)
        });
        Object.assign(diag, { tele: rTele.ancla, oidoTele: oidosDe(rTele.tok) });
        if (!(rTele.ancla && rTele.ancla.ok)) {
          if (mudo) { rep.silenciar(false); mudo = false; }
          ui.fin(false, (rTele.nivelBajo ? MSG_TELE_BAJA : MSG_TELE_NO) + `<br><small>Jugadores que reconocí en la tele: ${esc(jugadoresDe(rTele.tok))}</small>`);
          return;
        }
        Dtele = rTele.ancla.D;
        AtrasoTele.guardar(s.clave, Dtele);
        await grabador.iniciar();                         // escucharYAnclar cerró el micrófono: se vuelve a abrir
        chequear();
      }

      // ---- 2. El relato, por el parlante del celu ----
      if (mudo) { rep.silenciar(false); mudo = false; }
      if (!rep.sonando()) { try { await rep.play(); } catch {} }
      ui.paso(2, (fresca ? "Ya conozco el atraso de tu tele. " : "¡Listo, ya ubiqué la tele! ") +
        "Ahora silenciá la tele y dejá el relato sonando por el parlante del celu (sin auriculares): lo escucho uno o dos minutos para ubicarlo. Mientras tanto, disfrutalo.", [.45, .6]);
      await esperar(6);                                   // tiempo para silenciar la tele
      chequear();
      mues = muestreador(rep);
      const c = rep.pos() - (K + ahora());               // posición del relato - hora real
      const rRel = await escucharYAnclar({
        cancelar, chequear, N, vivo, iaLista, rango: [c - 40, c + 300], minimo: 4, maxSeg: 150, extra: 60, esperaFinal: 120,
        marca: a => { const p = mues.posEn(a); return p == null ? a : p; },
        alAvanzar: p => ui.progreso(p), alTexto: t => ui.texto("relato", t, true),
        alExtender: () => ui.aviso("Casi lo tengo: escucho el relato un minuto más…"),
        alEsperar: x => ui.aviso(`Espero que el partido publique esas jugadas (suele tardar 1 o 2 minutos)… ${relojDe(x)}`)
      });
      mues.parar(); mues = null;
      Object.assign(diag, { relato: rRel.ancla, oidoRelato: oidosDe(rRel.tok), segundos: ahora() - T0 });
      if (!(rRel.ancla && rRel.ancla.ok)) {
        const nombres = rRel.tok.filter(x => x.jugador).length;
        const msg = rRel.nivelBajo
          ? "No escuché el relato. <strong>Subí el volumen del celu y sacate los auriculares</strong> (solo mientras sincroniza) y probá de nuevo."
          : nombres < 4
            ? "Casi no escuché nombres de jugadores en el relato: puede que el relator esté comentando, leyendo publicidad o en una pausa. Probá de nuevo con la pelota en juego."
            : "No pude ubicar el relato en las jugadas del partido. Probá de nuevo en un momento. Si sigue fallando, puede que el relator no esté siguiendo el partido en vivo.";
        ui.fin(false, msg + `<br><small>Jugadores que reconocí en el relato: ${esc(jugadoresDe(rRel.tok))}</small>`);
        return;
      }
      // Para la próxima vez (si se recarga la página): el atraso del relato en hora de emisión de YouTube
      s.relD = { D: rRel.ancla.D, vuelta: vueltaDe(s) };   // por si después el usuario confirma ("Está bien así")
      const off = rep.refOffset ? rep.refOffset() : null;
      if (off != null) AtrasoRelato.guardar(s.clave, rRel.ancla.D + off);

      // ---- 3. Ajustar ----
      const res = await aplicarESPN(s, ui, Dtele, rRel.ancla.D, K, "el relato");
      Object.assign(diag, res);
      const nombres = rRel.ancla.pares.map(p => p.jugador).filter((x, i, l) => l.indexOf(x) === i).slice(0, 5).join(" → ");
      const detalle = `<br><small>Jugadas del partido que reconocí en el relato: ${esc(nombres)} (${rRel.ancla.n})${rTele ? ` · en la tele: ${rTele.ancla.n}` : " · tu tele ya la tenía medida"}</small>`;
      if (res.faltante > 0.5) {
        ui.fin(true, `Este relato va <strong>${fmt(res.faltante)} s atrasado</strong> respecto de tu tele: seguramente el relator ve el partido con más demora que vos (por ejemplo, por streaming), y un vivo no se puede adelantar. <strong>Pausá la tele ${Math.round(res.faltante)} segundos</strong> o probá otra transmisión.` + detalle, true);
      } else {
        ui.fin(true, `¡Sincronizado! El relato iba <strong>${fmt(res.deseado)} s ${res.deseado >= 0 ? "adelantado" : "atrasado"}</strong> respecto de tu tele. Ya podés seguir con la tele en silencio.` + detalle);
      }
    } catch (e) {
      if (mudo) rep.silenciar(false);
      if (String(e.message) === "cancelado") { if (sesion === s) ui.fin(false, "Sincronización cancelada."); }
      else {
        console.error(e);
        ui.fin(false, e && e.name === "NotAllowedError" ? "No hay permiso para usar el micrófono. Habilitalo en el navegador y probá de nuevo." : "Algo falló: " + esc(e.message || e));
      }
    } finally {
      if (mues) mues.parar();
      grabador.detener();
      mantenerPantalla("sincronizar", false);
      s.cancelar = null;
    }
  }

  // YouTube, al volver a entrar durante el mismo partido: con el atraso del relato (en hora de emisión) y el
  // de la tele, se sincroniza solo apenas YouTube informa qué está mostrando.
  async function vigilarYouTube(s) {
    await s.rep.listo;
    const fin = ahora() + 120;
    let off = null;
    while (sesion === s && ahora() < fin) {
      if (s.rep.sonando()) { off = s.rep.refOffset(); if (off != null) break; }
      await esperar(0.5);
    }
    const rel = AtrasoRelato.leer(s.clave, 4), tele = AtrasoTele.leer(s.clave, 6);
    if (sesion !== s || off == null || !rel || !tele || s.cancelar) return false;
    s.memoriaAplicada = true;
    await esperar(1);
    const K = Date.now() / 1000 - ahora();
    const adelanto = s.rep.pos() - (rel.S - off) - (K + ahora() - tele.D);
    const deseado = s.retenido + adelanto;
    s.ui.aviso(`Ajustando el relato con lo que medí antes (${fmt(adelanto)} s)…`);
    const faltante = await mover(s, -adelanto, { interrumpible: true });
    if (sesion !== s || s.cancelar) return true;
    if (faltante > 0.5) s.ui.aviso(`Este relato va ${fmt(faltante)} s atrasado respecto de tu tele y no se puede adelantar. Pausá la tele ${Math.round(faltante)} segundos o probá otra transmisión.`);
    else if (s.ui.recordado) s.ui.recordado(deseado, "youtube");
    return true;
  }

  /*
    Método directo, sin pasos para el usuario:
      - La radio sigue andando pero SIN SONIDO (así el micrófono escucha solo la tele). Su audio sigue
        entrando limpio a la memoria corta.
      - El micrófono escucha la tele de a 20 s (hasta 40 s, o 60 s si la radio recién empezó a sonar).
      - La IA transcribe la tele y los pedazos de la radio donde puede estar esa misma jugada,
        empezando por los más probables, hasta encontrarla.
      - Como la radio casi siempre va adelantada, la jugada que se ve en la tele ya pasó por la radio:
        está en la memoria corta. Si la radio fuera atrasada, se espera a que llegue (hasta ~35 s).
    Igual que en el clásico: X = horaTele - posiciónRelato; después el relato va a la posición (ahora - X).
  */
  async function sincronizarDirecto(s, ui) {
    const cancelar = s.cancelar || { cancelado: false };
    s.cancelar = cancelar;
    const chequear = () => { if (cancelar.cancelado || sesion !== s) throw new Error("cancelado"); };
    const rep = s.rep, cap = s.captura, M = window.RPTMotor;
    let grabando = false, avisar = null;
    mantenerPantalla("sincronizar", true);
    if (ui.pasos) ui.pasos(["1 · Escuchar la tele", "2 · Buscar la jugada"], { 1: "OÍDO", 2: "UFFF" });
    try {
      ui.paso(0, "Preparando…");
      const iaLista = ia.asegurar((p, total) => ui.descarga(p, total));
      const nombresListos = nombresDelPartido(s.relato);   // planteles del partido (en paralelo)
      ui.paso(0, "Pidiendo permiso para usar el micrófono…");
      await grabador.iniciar();
      chequear();
      const N = await nombresListos;
      rep.silenciar(true);                               // el celu se calla; la radio sigue entrando a la memoria
      if (!rep.sonando()) await rep.play();
      chequear();

      const S = ahora(), X0 = S - rep.pos();             // X que correspondería a "la radio, tal como viene ahora"
      const r0 = cap.rango();
      const E0 = r0 ? r0[1] : rep.pos();                 // hasta dónde había audio guardado al empezar
      const maxTele = !r0 || r0[1] - r0[0] < 60 ? 60 : 40;
      const mem = Memoria.leer(s.clave);
      const dPrevio = mem && isFinite(mem.adelanto) ? mem.adelanto - s.retenido : null;   // cuánto adelantada la esperamos
      const opciones = { previo: dPrevio != null ? X0 + dPrevio : null, rango: [X0 - 35, X0 + 150] };

      // La tele se graba de a 10 s mientras la IA trabaja con lo que ya hay
      const trozos = [];
      let teleSeg = 0;
      grabando = true;
      ui.paso(1, "Escuchando la tele… Dejala con volumen y el celu cerca.", [0, .5]);
      (async () => {
        try {
          while (grabando && teleSeg < maxTele) {
            // de a 20 s: con pedazos más cortos Whisper entiende peor y ubica mal las palabras
            const t = await grabador.grabar(20, p => { if (grabando && !buscando) ui.progreso((teleSeg + 20 * p) / maxTele); }, cancelar);
            teleSeg += 20; trozos.push(t);
            if (avisar) { avisar(); avisar = null; }
          }
        } catch {} finally { grabando = false; if (avisar) { avisar(); avisar = null; } }
      })();

      const tele = [], relato = [], hecho = [];          // hecho: pedazos de la radio ya transcritos [desde, hasta]
      let teleFin = S, r = { ok: false, confianza: "baja" }, espera = 0, buscando = false, nivelBajo = true;
      const cubierto = (t) => hecho.some(([a, b]) => t >= a && t < b);
      // Pedazos de 30 s de la radio (se pisan 5 s). El primero termina 5 s después de tocar SINCRONIZAR:
      // así cubre el caso más común (radio unos segundos adelantada) y está listo enseguida.
      const ANCLA = E0 + 5;
      function proximoPedazo(final) {
        const rr = cap.rango(); if (!rr) return null;
        const desde = (S - X0) - 150, hasta = (Math.max(teleFin, S + 20) - X0) + 35;   // donde puede estar la jugada
        const medioTele = ((S + Math.max(teleFin, S + 20)) / 2) - X0;
        let mejor = null;
        for (let j = Math.floor((desde - ANCLA) / 25); ANCLA - 30 + 25 * j < hasta; j++) {
          const g = ANCLA - 30 + 25 * j;
          let a = Math.max(g, rr[0]), b = Math.min(g + 30, rr[1]);
          if (b - a < 20) continue;                       // con menos de 20 s Whisper no es confiable
          if (b < g + 30 - 0.5 && !final) continue;      // todavía está llegando: se espera a que esté completo
          if (hecho.some(([c, d]) => a >= c - 0.5 && b <= d + 0.5)) continue;
          const d = medioTele - (a + b) / 2;             // qué tan adelantada estaría la radio si la jugada está acá
          const puntos = dPrevio != null ? Math.abs(d - dPrevio) : (d >= -5 ? d : 200 - d);
          if (!mejor || puntos < mejor.puntos) mejor = { a, b, puntos };
        }
        return mejor;
      }

      for (;;) {
        chequear();
        if (ahora() - S > 90) break;                     // nunca más de un minuto y medio
        const ultimo = !grabando && espera >= 35;
        const p = proximoPedazo(ultimo);
        // Un pedazo nuevo de la tele se transcribe primero si todavía no hay ninguno; después, solo cuando
        // ya se revisó la radio donde es razonable que esté la jugada (hasta ~40 s de adelanto)
        if (trozos.length && (!tele.length || !p || p.puntos > 40)) {
          const t = trozos.shift();
          if (t.nivel > 0.004) nivelBajo = false;
          await iaLista; chequear();
          const rt = await ia.transcribir(t.audio);
          chequear();
          ui.texto("tele", rt.texto, true);
          tele.push(...M.tokenizar(rt.chunks, t.inicio, N));
          teleFin = t.inicio + 20;
        } else {
          // Mientras todavía no hay tele transcrita, solo se adelanta el pedazo de radio más probable
          // (si no, se espera unos segundos a que esté completo en vez de gastar tiempo en otro)
          if (p && (tele.length || p.puntos <= 25)) {
            const rec = cap.recorte(p.a, p.b);
            if (!rec) { hecho.push([p.a, p.b]); continue; }
            if (!buscando && tele.length) { buscando = true; ui.paso(2, "Buscando esa jugada en el relato…", [.5, .95, true]); }
            const fin = rec.inicio + rec.audio.length / 16000;   // antes de mandarlo: al pasarlo a la IA queda vacío acá
            await iaLista; chequear();
            const rr = await ia.transcribir(rec.audio);
            chequear();
            relato.push(...M.tokenizar(rr.chunks, rec.inicio, N).filter(w => !cubierto(w.t)));
            relato.sort((a, b) => a.t - b.t);
            hecho.push([rec.inicio, fin]);
            ui.texto("relato", rr.texto, true);
          } else if (grabando) {
            await new Promise(res => { avisar = res; setTimeout(res, 1000); });
            continue;
          } else if (!ultimo && (cap.rango() || [0, 0])[1] < (teleFin - X0) + 35) {
            // La radio podría venir atrasada: se espera a que llegue un poco más de audio
            if (!buscando) { buscando = true; ui.paso(2, "Buscando esa jugada en el relato…", [.5, .95, true]); }
            await esperar(2); espera += 2;
            continue;
          } else if (!ultimo) { espera = 35; continue; }
          else break;
        }
        if (tele.length && relato.length) {
          r = comparar(tele, relato, N, opciones);
          if (r.confianza === "alta") break;
        }
      }
      grabando = false;
      grabador.detener();                                 // el micrófono se cierra apenas termina de escuchar

      if (!r.ok) {
        rep.silenciar(false);
        ui.fin(false, (nivelBajo
          ? "La tele se escuchó muy bajo. <strong>Subí el volumen de la tele</strong>, acercá el celu y probá de nuevo."
          : "No encontré la misma jugada en la tele y en el relato. Probá de nuevo en un momento con acción (no en una pausa del partido).")
          + explicar(r, tele, relato));
        return;
      }

      // ---- Aplicar ----
      const adelanto = r.X - (ahora() - rep.pos());      // cuánto más hay que retener el relato desde cómo suena ahora
      s.diagnostico = { X: r.X, X0, adelantoAlEmpezar: r.X - X0, adelanto, segundos: ahora() - S, confianza: r.confianza, metodo: r.metodo || "palabras", palabras: r.palabras, partido: N && N.partido };
      const deseado = s.retenido + adelanto;            // lo que se guarda en la memoria de retrasos
      if (adelanto > 0.5) ui.paso(2, `¡La encontré! Atrasando el relato ${fmt(adelanto)} s…`, [.95, .99]);
      rep.silenciar(false);
      const faltante = await mover(s, -adelanto, { reanudar: true });
      const dato = Memoria.guardar(s.clave, deseado, mem ? 0.4 : 1);
      ui.memoria(dato);

      const detalle = explicar(r, tele, relato);
      if (faltante > 0.5) {
        ui.fin(true, `El relato va <strong>${fmt(faltante)} s atrasado</strong> respecto de tu tele y no se puede adelantar. Si podés, <strong>pausá la tele ${Math.round(faltante)} segundos</strong> y después ajustá con los botones.` + detalle, true);
      } else {
        ui.fin(true, `¡Sincronizado! El relato iba <strong>${fmt(deseado)} s ${deseado >= 0 ? "adelantado" : "atrasado"}</strong> respecto de tu tele. Ya podés <strong>silenciar la tele</strong>.` + detalle);
      }
    } catch (e) {
      rep.silenciar(false);
      if (String(e.message) === "cancelado") { if (sesion === s) ui.fin(false, "Sincronización cancelada."); }
      else {
        console.error(e);
        ui.fin(false, e && e.name === "NotAllowedError" ? "No hay permiso para usar el micrófono. Habilitalo en el navegador y probá de nuevo." : "Algo falló: " + esc(e.message || e));
      }
    } finally {
      grabando = false;
      grabador.detener();
      mantenerPantalla("sincronizar", false);
      s.cancelar = null;
    }
  }

  // ======================= Método clásico (YouTube y radios que no dejan leer su audio) =======================
  async function sincronizarClasico(ui) {
    const s = sesion;
    if (!s) return;
    if (ui.pasos) ui.pasos(null);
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
      const nombresListos = nombresDelPartido(s.relato);   // planteles del partido (en paralelo)

      ui.paso(0, "Pidiendo permiso para usar el micrófono…");
      await grabador.iniciar();
      chequear();
      const N = await nombresListos;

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
      const tele = M.tokenizar(ra.chunks, teleA.inicio, N);
      // P de cada palabra del relato = posición al empezar a grabar + segundos dentro de la grabación
      const relato = M.tokenizar(rr.chunks, Prel, N);
      const mem = Memoria.leer(s.clave);
      const previo = mem ? (W0 - P0 + mem.adelanto - retenido0) : null;

      let r = comparar(tele, relato, N, { previo });

      // ---- Paso 3 (si hace falta): la tele todavía no llegó a esas jugadas ----
      if (r.confianza !== "alta") {
        await ui.esperarContinuar(3, "Todavía no encontré la jugada. <strong>Volvé a subir el volumen de la tele</strong>: seguramente el relato va adelantado y la tele todavía no llegó.", "Ya subí la tele");
        chequear();
        // De a 20 s: con pedazos más cortos Whisper entiende peor y ubica mal las palabras
        for (let i = 0; i < 3 && r.confianza !== "alta"; i++) {
          ui.paso(3, `Escuchando la tele y comparando… (${(i + 1) * 20} s)`);
          const t = await grabador.grabar(20, p => ui.progreso((i + p) / 3), cancelar);
          const rt = await ia.transcribir(t.audio);
          chequear();
          ui.texto("tele", rt.texto, true);
          tele.push(...M.tokenizar(rt.chunks, t.inicio, N));
          r = comparar(tele, relato, N, { previo });
        }
      }

      if (!r.ok) {
        ui.fin(false, "No encontré coincidencias claras entre la tele y el relato. Puede que el relato vaya <strong>muy atrasado</strong>, que el audio se haya escuchado mal, o que estén en una pausa del partido. Probá de nuevo en una jugada con acción." + explicar(r, tele, relato));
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

      const detalle = explicar(r, tele, relato);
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
    s.ajustadoAMano = vueltaDe(s);                       // lo que afine la app en segundo plano ya no lo pisa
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

  // _diag: solo para revisar cosas desde la consola del navegador (no manda nada a ningún lado)
  window.RPTSync = { montar, desmontar, cambiarClave, sincronizar, ajusteManual, cancelar, confirmar, estado, sugerencia, Memoria, _diag: { sesion: () => sesion, ia, grabador, planteles: p => { planteles = p; plantelesHora = ahora() + 1e6; }, prepararESPN, JugadasEnVivo, AtrasoTele, AtrasoRelato, radioUbicada } };
})();
