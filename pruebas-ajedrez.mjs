import { Chess } from 'chess.js';

const API = process.env.API_URL ?? 'http://localhost:3000';
let ok = 0;
let mal = 0;

async function pedir(metodo, ruta, body) {
  const res = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const texto = await res.text();
  let datos = null;
  try { datos = texto ? JSON.parse(texto) : null; } catch { datos = texto; }
  return { status: res.status, datos };
}
function revisar(nombre, cond, detalle) {
  if (cond) { ok++; console.log(`  OK   ${nombre}`); }
  else { mal++; console.log(`  MAL  ${nombre}\n       ${JSON.stringify(detalle).slice(0, 400)}`); }
}
async function espera(nombre, promesa, status, extra = () => true) {
  const r = await promesa;
  revisar(`${nombre} -> ${status}`, r.status === status && extra(r.datos), r);
  return r.datos;
}
const mover = (partidaId, jugadorId, desde, hasta, extra = {}) =>
  pedir('POST', '/movimiento', { partidaId, jugadorId, desde, hasta, ...extra });

function juego(partidaId, blancas, negras) {
  const local = new Chess();
  return {
    async jugar(sans) {
      let ultima;
      for (const san of sans) {
        const m = local.move(san);
        const jugador = m.color === 'w' ? blancas : negras;
        const coronacion = m.promotion ? { q: 'dama', r: 'torre', b: 'alfil', n: 'caballo' }[m.promotion] : undefined;
        const r = await mover(partidaId, jugador, m.from, m.to, coronacion ? { coronacion } : {});
        if (r.status !== 201) { revisar(`jugada ${san}`, false, r); return null; }
        ultima = r.datos;
      }
      return ultima;
    },
  };
}

console.log('\nJugadores');
await espera('Crear Ana', pedir('POST', '/jugador', { nombre: 'Ana' }), 201, (d) => d.id === 1);
await espera('Crear Beto', pedir('POST', '/jugador', { nombre: 'Beto' }), 201, (d) => d.id === 2);
await espera('Crear Caro', pedir('POST', '/jugador', { nombre: 'Caro' }), 201, (d) => d.id === 3);
await espera('Crear "ana"', pedir('POST', '/jugador', { nombre: 'ana' }), 409);
await espera('Crear "ab"', pedir('POST', '/jugador', { nombre: 'ab' }), 400);
await espera('GET /', pedir('GET', '/'), 200);

console.log('\nPartida');
await espera('Ana contra Ana', pedir('POST', '/partida', { jugadorBlancasId: 1, jugadorNegrasId: 1 }), 400);
await espera('Ana contra 99', pedir('POST', '/partida', { jugadorBlancasId: 1, jugadorNegrasId: 99 }), 404);
const p1 = await espera('Ana (blancas) contra Beto (negras)', pedir('POST', '/partida', { jugadorBlancasId: 1, jugadorNegrasId: 2 }), 201,
  (d) => d.estado === 'en_curso' && d.turno === 'blancas' && d.turnoJugadorId === 1 && d.tablero.length === 8 &&
    d.tablero[0][0].casilla === 'a8' && d.tablero[0][0].pieza.tipo === 'torre' && d.tablero[0][0].pieza.color === 'negras' &&
    d.tablero[7][4].casilla === 'e1' && d.tablero[7][4].pieza.tipo === 'rey' &&
    Object.keys(d.jugadasLegales).length === 10 && d.jugadasLegales.e2.join() === 'e3,e4');
await espera('Ana contra Caro con la otra abierta', pedir('POST', '/partida', { jugadorBlancasId: 1, jugadorNegrasId: 3 }), 409);

console.log('\nValidaciones de la jugada');
await espera('desde "e9"', mover(p1.id, 1, 'e9', 'e4'), 400);
await espera('hasta "z4"', mover(p1.id, 1, 'e2', 'z4'), 400);
await espera('desde = hasta', mover(p1.id, 1, 'e2', 'e2'), 400);
await espera('coronacion "rey"', mover(p1.id, 1, 'e2', 'e4', { coronacion: 'rey' }), 400);
await espera('Campo de más', mover(p1.id, 1, 'e2', 'e4', { pieza: 'peon' }), 400);
await espera('Partida 999', mover(999, 1, 'e2', 'e4'), 404);
await espera('Beto juega primero', mover(p1.id, 2, 'e7', 'e5'), 409);
await espera('Caro juega', mover(p1.id, 3, 'e2', 'e4'), 400);
await espera('Ana mueve de una casilla vacía (e3)', mover(p1.id, 1, 'e3', 'e4'), 409);
await espera('Ana mueve una pieza negra', mover(p1.id, 1, 'e7', 'e5'), 409);
await espera('Ana: peón e2 a e5 (ilegal)', mover(p1.id, 1, 'e2', 'e5'), 409);
await espera('Ana: coronacion sin llegar a la última fila', mover(p1.id, 1, 'e2', 'e4', { coronacion: 'dama' }), 400);
await espera('Ninguna jugada se guardó', pedir('GET', `/movimiento?partidaId=${p1.id}`), 200, (d) => d.length === 0);

console.log('\nMate del pastor (gana Beto)');
await espera('Ana f3', mover(p1.id, 1, 'f2', 'f3'), 201, (d) => d.turno === 'negras' && d.historial.join() === 'f3' && d.ultimaJugada.desde === 'f2');
await espera('Ana otra vez', mover(p1.id, 1, 'e2', 'e4'), 409);
await espera('Beto e5', mover(p1.id, 2, 'e7', 'e5'), 201);
await espera('Ana g4', mover(p1.id, 1, 'g2', 'g4'), 201);
await espera('Beto Dh4 jaque mate', mover(p1.id, 2, 'd8', 'h4'), 201,
  (d) => d.estado === 'terminada' && d.resultado === 'negras' && d.motivo === 'jaque_mate' && d.ganadorId === 2 &&
    d.jaque === true && d.turno === null && d.historial.join(' ') === 'f3 e5 g4 Qh4#' && Object.keys(d.jugadasLegales).length === 0);
await espera('Jugar después del mate', mover(p1.id, 1, 'a2', 'a3'), 409);
await espera('Abandonar una partida terminada', pedir('POST', `/partida/${p1.id}/abandonar`, { jugadorId: 1 }), 409);

console.log('\nAhogado (tablas)');
const p2 = (await pedir('POST', '/partida', { jugadorBlancasId: 1, jugadorNegrasId: 2 })).datos;
const ahogado = await juego(p2.id, 1, 2).jugar(['e3', 'a5', 'Qh5', 'Ra6', 'Qxa5', 'h5', 'h4', 'Rah6', 'Qxc7', 'f6', 'Qxd7+', 'Kf7', 'Qxb7', 'Qd3', 'Qxb8', 'Qh7', 'Qxc8', 'Kg6', 'Qe6']);
revisar('Partida en ahogado: tablas, sin ganador', ahogado && ahogado.estado === 'terminada' && ahogado.resultado === 'tablas' && ahogado.motivo === 'ahogado' && ahogado.ganadorId === null, ahogado);

console.log('\nEnroque, coronación y abandono (gana Ana)');
const p3 = (await pedir('POST', '/partida', { jugadorBlancasId: 1, jugadorNegrasId: 2 })).datos;
const j3 = juego(p3.id, 1, 2);
await j3.jugar(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);
const enroque = await j3.jugar(['O-O']);
revisar('Ana enroca corto (e1 a g1)', enroque && enroque.historial.at(-1) === 'O-O' && enroque.tablero[7][6].pieza?.tipo === 'rey' && enroque.tablero[7][5].pieza?.tipo === 'torre', enroque?.historial);
const antes = await j3.jugar(['a6', 'a4', 'b5', 'axb5', 'Nf6', 'bxa6', 'O-O', 'a7', 'Rb8']);
revisar('Peón blanco en a7 listo para coronar en b8', antes && antes.jugadasLegales.a7?.includes('b8'), antes?.jugadasLegales);
await espera('Coronar sin decir en qué', mover(p3.id, 1, 'a7', 'b8'), 400);
const corona = await j3.jugar(['axb8=Q']);
revisar('Coronar en dama (a7xb8)', corona && corona.historial.at(-1) === 'axb8=Q' && corona.tablero[0][1].pieza.tipo === 'dama' && corona.tablero[0][1].pieza.color === 'blancas', corona?.historial);
await espera('Caro intenta abandonar', pedir('POST', `/partida/${p3.id}/abandonar`, { jugadorId: 3 }), 400);
await espera('Beto abandona', pedir('POST', `/partida/${p3.id}/abandonar`, { jugadorId: 2 }), 200,
  (d) => d.estado === 'terminada' && d.resultado === 'blancas' && d.motivo === 'abandono' && d.ganadorId === 1);

console.log('\nEstadísticas y borrar');
const est = async (id) => (await pedir('GET', `/jugador/${id}/estadisticas`)).datos;
const [ea, eb, ec] = await Promise.all([est(1), est(2), est(3)]);
revisar('Ana: 3 jugadas, 1 ganada, 1 perdida, 1 tablas', ea.jugadas === 3 && ea.ganadas === 1 && ea.perdidas === 1 && ea.tablas === 1, ea);
revisar('Beto: 3 jugadas, 1 ganada, 1 perdida, 1 tablas', eb.jugadas === 3 && eb.ganadas === 1 && eb.perdidas === 1 && eb.tablas === 1, eb);
revisar('Caro en 0', ec.jugadas === 0, ec);
await espera('GET /partida?estado=en_curso vacía', pedir('GET', '/partida?estado=en_curso'), 200, (d) => d.length === 0);
await espera('?estado=jugando', pedir('GET', '/partida?estado=jugando'), 400);
await espera('Borrar a Ana (ya jugó)', pedir('DELETE', '/jugador/1'), 409);
await espera('Borrar a Caro', pedir('DELETE', '/jugador/3'), 200);

console.log('\nDoble clic y long polling');
await pedir('POST', '/jugador', { nombre: 'Dani' });
const q = (await pedir('POST', '/partida', { jugadorBlancasId: 2, jugadorNegrasId: 4 })).datos;
const [x, y] = await Promise.all([mover(q.id, 2, 'e2', 'e4'), mover(q.id, 2, 'd2', 'd4')]);
revisar('Dos jugadas a la vez del mismo jugador: un 201 y un 409', [x.status, y.status].sort().join() === '201,409', [x.status, y.status]);
const actual = (await pedir('GET', `/partida/${q.id}`)).datos;
const inicio = Date.now();
const esperando = pedir('GET', `/partida/${q.id}/cambios?version=${actual.version}`);
await new Promise((r) => setTimeout(r, 1200));
await mover(q.id, 4, 'e7', 'e5');
const desperto = await esperando;
const tardo = Date.now() - inicio;
revisar(`El que esperaba se enteró de la jugada (${tardo} ms)`,
  desperto.status === 200 && desperto.datos.cambio === true && desperto.datos.partida.historial.length === 2 && tardo >= 1100 && tardo < 5000, desperto);
await espera('version inválida', pedir('GET', `/partida/${q.id}/cambios?version=abc`), 400);
const esperando2 = pedir('GET', `/partida/${q.id}/cambios?version=${desperto.datos.partida.version}`);
await new Promise((r) => setTimeout(r, 400));
await espera('Borrar la partida', pedir('DELETE', `/partida/${q.id}`), 200, (d) => d.jugadasBorradas === 2);
revisar('Quien esperaba recibe 404', (await esperando2).status === 404);
await espera('Sus jugadas ya no existen', pedir('GET', `/movimiento?partidaId=${q.id}`), 200, (d) => d.length === 0);

console.log(`\n${ok} bien, ${mal} mal\n`);
process.exit(mal === 0 ? 0 : 1);
