/*
  Relator del Pueblo — Planteles y formaciones.

  Lo ejecuta GitHub (ver .github/workflows/planteles.yml) cada media hora. Consulta la información
  pública de ESPN y arma el archivo planteles.json, que la app lee desde su propia página. (Las jugadas
  en vivo, en cambio, las pide cada dispositivo al sincronizar: tienen que llegar al momento; ver sync.js.)

  planteles.json tiene:
    clubes:   el plantel completo de cada club de la app (apellidos), por código (BOC, RIV, ...)
    partidos: los partidos de ayer, hoy y mañana de esos clubes, con las formaciones cuando ESPN
              ya las publicó (más o menos una hora antes del partido), incluidas las del rival.

  La sincronización usa esos nombres para reconocer a los jugadores aunque la IA los escriba un poco
  mal, y para buscar la misma secuencia de jugadores en la tele y en el relato.

  Se prueba en una computadora con:  node herramientas/planteles.mjs
  ESPN no es un servicio oficial para desarrolladores: si algún día cambia, este archivo deja de
  actualizarse y la app sigue funcionando como antes (sin nombres).
*/
import { readFile, writeFile } from "node:fs/promises";

const API = "https://site.api.espn.com/apis/site/v2/sports/soccer";
// Código de cada club en la app (relatos.js) -> número de ese club en ESPN
const CLUBES = {
  ALD: 9739, ARG: 3, ATU: 9785, BAN: 235, BAR: 10060, BEL: 4, BOC: 5, CCO: 11989, DYJ: 8950, RIE: 17702,
  EST: 8, ERC: 19685, GEL: 9, GIM: 11972, HUR: 10, IND: 11, IRM: 9744, INS: 2975, LAN: 12, NOB: 14,
  PLA: 7764, RAC: 15, RIV: 16, ROS: 17, SLO: 18, SAR: 10158, TAL: 19, TIG: 7767, UNI: 20, VEL: 21
};
// Torneos donde juegan los clubes argentinos
const TORNEOS = ["arg.1", "arg.copa", "arg.copa_lpf", "arg.supercopa", "conmebol.libertadores", "conmebol.sudamericana"];
const POR_ID = Object.fromEntries(Object.entries(CLUBES).map(([cod, id]) => [String(id), cod]));
const SALIDA = new URL("../planteles.json", import.meta.url);

async function pedir(url) {
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const r = await fetch(url, { headers: { "Accept": "application/json" } });
      if (r.ok) return await r.json();
      if (r.status === 400 || r.status === 404) return null;
    } catch {}
    await new Promise(res => setTimeout(res, 1500 * intento));
  }
  return null;
}

// Apellido como lo dicen los relatores ("Gustavo Gómez" -> "Gómez"; "Murilo" -> "Murilo")
function apellido(a) {
  const ap = (a && (a.lastName || "")).trim();
  if (ap) return ap;
  const n = (a && (a.displayName || a.fullName || "")).trim();
  return n.split(/\s+/).length === 1 ? n : n.split(/\s+/).slice(1).join(" ");
}
const unicos = lista => [...new Set(lista.filter(Boolean))];

function fecha(d) { return d.toISOString().slice(0, 10).replace(/-/g, ""); }

async function main() {
  const anterior = await readFile(SALIDA, "utf8").then(JSON.parse).catch(() => null);

  // 1) Plantel completo de cada club
  const clubes = {};
  for (const [cod, id] of Object.entries(CLUBES)) {
    const r = await pedir(`${API}/arg.1/teams/${id}/roster`);
    const jugadores = r && Array.isArray(r.athletes) ? unicos(r.athletes.map(apellido)) : null;
    if (jugadores && jugadores.length) clubes[cod] = { jugadores };
    else if (anterior && anterior.clubes && anterior.clubes[cod]) clubes[cod] = anterior.clubes[cod];   // si falla, se mantiene el de antes
  }

  // 2) Partidos de ayer, hoy y mañana de esos clubes, con formaciones si ya están
  const hoy = new Date();
  const dias = [-1, 0, 1].map(d => fecha(new Date(hoy.getTime() + d * 864e5)));
  const partidos = [];
  const vistos = new Set();
  for (const torneo of TORNEOS) {
    for (const dia of dias) {
      const tabla = await pedir(`${API}/${torneo}/scoreboard?dates=${dia}`);
      for (const ev of (tabla && tabla.events) || []) {
        if (vistos.has(ev.id)) continue;
        const comp = ev.competitions && ev.competitions[0];
        const equipos = ((comp && comp.competitors) || []).map(c => c.team || {});
        if (!equipos.some(t => POR_ID[String(t.id)])) continue;
        vistos.add(ev.id);
        const resumen = await pedir(`${API}/${torneo}/summary?event=${ev.id}`);
        const lados = [];
        for (const t of equipos) {
          const plantel = resumen && (resumen.rosters || []).find(x => x.team && String(x.team.id) === String(t.id));
          const lista = plantel && Array.isArray(plantel.roster) ? plantel.roster : [];
          const lado = {
            cod: POR_ID[String(t.id)] || null,
            nombre: (t.displayName || t.name || "").trim(),
            corto: (t.shortDisplayName || "").trim(),
            sigla: (t.abbreviation || "").trim(),
            titulares: unicos(lista.filter(j => j.starter).map(j => apellido(j.athlete))),
            suplentes: unicos(lista.filter(j => !j.starter).map(j => apellido(j.athlete)))
          };
          // Rival extranjero sin formación todavía: su plantel completo
          if (!lado.cod && !lado.titulares.length) {
            const r = await pedir(`${API}/${torneo}/teams/${t.id}/roster`);
            if (r && Array.isArray(r.athletes)) lado.suplentes = unicos(r.athletes.map(apellido));
          }
          lados.push(lado);
        }
        partidos.push({ id: ev.id, inicio: ev.date, torneo, equipos: lados });   // id: para pedir las jugadas en vivo
      }
    }
  }
  partidos.sort((a, b) => a.inicio.localeCompare(b.inicio));

  // 3) Se guarda solo si cambió algo (así no se publica la página cada media hora sin motivo)
  const contenido = { clubes, partidos };
  if (anterior && JSON.stringify({ clubes: anterior.clubes, partidos: anterior.partidos }) === JSON.stringify(contenido)) {
    console.log("Sin cambios.");
    return;
  }
  if (!Object.keys(clubes).length) { console.log("ESPN no respondió; no se toca el archivo."); return; }
  await writeFile(SALIDA, JSON.stringify({ actualizado: new Date().toISOString(), fuente: "ESPN (información pública)", ...contenido }) + "\n");
  console.log(`Listo: ${Object.keys(clubes).length} clubes, ${partidos.length} partidos.`);
}

main().catch(e => { console.error(e); process.exit(1); });
