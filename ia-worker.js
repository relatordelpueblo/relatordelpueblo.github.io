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

// Los dos archivos grandes del modelo están partidos en pedazos (para poder subirlos a GitHub desde la
// web, que acepta archivos de hasta 25 MB). La primera vez se bajan los pedazos, se unen y quedan
// guardados en el dispositivo; las siguientes veces se usa lo guardado.
const PARTIDOS = { "encoder_model_quantized.onnx": 4, "decoder_model_merged_quantized.onnx": 7 };
const CACHE = "rdp-ia-v2";
// La versión anterior usaba un modelo más chico (Whisper base): se borra para no ocupar lugar de más.
caches.delete("rdp-ia-v1").catch(() => {});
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

// Whisper "small": entiende mucho mejor que "base" el relato que llega por el micrófono (nombres de
// jugadores incluidos) y en un celu actual tarda parecido. Pesa ~240 MB y se descarga una sola vez.
const MODELO = "onnx-community/whisper-small_timestamped";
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
    // Versión cuantizada (más liviana): ~240 MB, se descarga de la app una sola vez y queda guardada.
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
      // Hasta 30 s se transcribe de una sola vez: si se lo trocea, Whisper devuelve mal el momento de
      // cada palabra en los audios cortos (por ejemplo, todas en el segundo 27,9).
      const trocear = m.audio.length > 30 * 16000 ? { chunk_length_s: 30, stride_length_s: 5 } : {};
      // Si no entiende el audio (música, ruido) Whisper puede quedarse repitiendo la misma frase y tardar
      // muchísimo: se limita cuánto puede escribir y se le prohíbe repetir grupos de 4 palabras.
      trocear.no_repeat_ngram_size = 4;
      if (m.audio.length <= 30 * 16000) trocear.max_new_tokens = Math.min(220, Math.ceil(m.audio.length / 16000 * 7) + 12);
      const dur = m.audio.length / 16000;
      try {
        salida = await t(m.audio, {
          language: "spanish", task: "transcribe",
          return_timestamps: "word", ...trocear
        });
        // En audios cortos Whisper a veces ubica las palabras fuera del audio o todas en el mismo
        // instante: si pasa eso, se descartan esos tiempos y se usan los de cada frase.
        const ini = (salida.chunks || []).map(c => c.timestamp && c.timestamp[0]).filter(x => x != null);
        const fuera = ini.some(x => x > dur + 0.5);
        const pegadas = ini.length >= 4 && new Set(ini.map(x => x.toFixed(1))).size <= Math.ceil(ini.length / 4);
        if (fuera || pegadas) throw new Error("tiempos por palabra inválidos");
      } catch (e) {
        // Si fallan los tiempos por palabra, usamos tiempos por frase (menos precisos).
        precision = "frase";
        salida = await t(m.audio, {
          language: "spanish", task: "transcribe",
          return_timestamps: true, ...trocear
        });
      }
      let chunks = salida.chunks || [];
      if (precision === "frase") chunks = repartirPalabras(chunks);
      // Con tiempos por palabra, Whisper a veces corta después de 2 o 3 palabras aunque haya relato todo
      // el pedazo (pasó en 1 de cada 4 pedazos de radio en pruebas reales). Pidiendo tiempos por frase sí
      // lo transcribe entero: si salió casi vacío, se repite así y se queda con lo que tenga más palabras.
      if (precision === "palabra" && chunks.length < Math.max(6, dur * 0.8)) {
        try {
          const otra = await t(m.audio, { language: "spanish", task: "transcribe", return_timestamps: true, ...trocear });
          const repartidas = repartirPalabras(otra.chunks || []);
          if (repartidas.length > chunks.length * 2) { salida = otra; chunks = repartidas; precision = "frase"; }
        } catch {}
      }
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
