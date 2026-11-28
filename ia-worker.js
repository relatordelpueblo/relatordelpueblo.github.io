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
