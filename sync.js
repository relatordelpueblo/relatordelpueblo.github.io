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
