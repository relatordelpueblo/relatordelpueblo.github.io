# Licencias de la IA incluida en la app

La carpeta `ia/` contiene software y un modelo de terceros, sin modificar, para que la app no
tenga que descargarlos de otros sitios. Todos permiten redistribuirse:

| Qué | Archivos | Autor | Licencia |
|---|---|---|---|
| Transformers.js 3.8.1 | `transformers.min.js` | Hugging Face | [Apache-2.0](https://github.com/huggingface/transformers.js/blob/main/LICENSE) |
| ONNX Runtime Web (incluido en Transformers.js) | `ort-wasm-simd-threaded.jsep.mjs`, `ort-wasm-simd-threaded.jsep.wasm` | Microsoft | [MIT](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) |
| Whisper small (versión ONNX con tiempos por palabra) | `modelos/onnx-community/whisper-small_timestamped/` | OpenAI (modelo original); conversión de onnx-community | [MIT](https://github.com/openai/whisper/blob/main/LICENSE) |

Fuentes originales:
- https://www.npmjs.com/package/@huggingface/transformers (versión 3.8.1, carpeta `dist/`)
- https://huggingface.co/onnx-community/whisper-small_timestamped

Los archivos grandes del modelo están partidos en pedazos solo para poder subirlos a GitHub desde
la web, que acepta archivos de hasta 25 MB:
- `onnx/encoder_model_quantized.onnx` → `.parte1` a `.parte4`
- `onnx/decoder_model_merged_quantized.onnx` → `.parte1` a `.parte7`

La app los une al descargarlos; unidos son idénticos a los originales (SHA-256 verificado contra
el publicado por Hugging Face).
