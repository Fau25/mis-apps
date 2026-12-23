'use strict';
const VERSION = 'v34';
const MOVIL = matchMedia('(max-width:700px)'); // en el móvil cada app se abre a pantalla completa dentro del panel (sin salir al navegador)
const MAX_VIVAS = MOVIL.matches ? 3 : 5;   // en el móvil, menos apps vivas a la vez para no gastar memoria // apps que se mantienen cargadas para volver al instante
const PASTEL = ['#E4DDF4', '#DDEFE1', '#F7EFCF', '#DCEBFB', '#F8E1EA', '#FBE6D6'];

// ruta: dentro de fau25.github.io. ext: se abre siempre aparte.
const APPS = [
  { id: 'dia',     nombre: 'Mi Día',           desc: 'Tareas y agenda',          ruta: '/organizador/',      d: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
  { id: 'habitos', nombre: 'Hábitos',          desc: 'Seguimiento diario',       ruta: '/mis-habitos/',      d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6' },
  { id: 'compra',  nombre: 'Mi Compra',        desc: 'Lista de la compra',       ruta: '/lista-compra/web/', d: 'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01' },
  { id: 'mascota', nombre: 'Mi Mascota',       desc: 'Cuidados y citas',         ruta: '/mi-mascota/',       d: 'M12 13c-3 0-5 3-5 5s2 2 5 2 5 0 5-2-2-5-5-5zM6.5 10.5h.01M17.5 10.5h.01M9.5 6.5h.01M14.5 6.5h.01' },
  { id: 'viajes',  nombre: 'Mis viajes',       desc: 'Planes de viaje',          ruta: '/mis-viajes/',       d: 'M6 8h12v12H6zM9 8V5h6v3M6 13h12' },
  { id: 'tickets', nombre: 'Mis Tickets',      desc: 'Garantías y devoluciones', ruta: '/mis-tickets/',      d: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
  { id: 'pedidos', nombre: 'Mis pedidos',      desc: 'Envíos y entregas',        ruta: '/mis-pedidos/',      d: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8' },
  { id: 'pronos',  nombre: 'Pronósticos',      desc: 'Pronósticos deportivos',   ruta: '/pronosticos/',      d: 'M5 20V11M12 20V5M19 20v-6M3 20h18' }
];
const IC = {
  enlace: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  candado: 'M8 11V8a4 4 0 0 1 8 0v3M6 11h12v9H6z',
  flecha: 'M5 12h14M13 6l6 6-6 6',
  abajo: 'M6 9l6 6 6-6', arriba: 'M6 15l6-6 6 6', ok: 'M5 12l5 5 9-10'
};

const $ = (id) => document.getElementById(id);
const marco = $('marco'), cargando = $('cargando');
const vivas = new Map(); // id -> iframe (orden = uso reciente)
const botones = {};
let actual = null;

const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const leerJSON = (k, def) => { try { const v = JSON.parse(leer(k)); return v == null ? def : v; } catch (e) { return def; } };

function icono(d) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', d);
  s.appendChild(p);
  return s;
}
function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}

// ---- Globo con el nombre al pasar por la barra ----
const globo = el('div', 'globo');
globo.hidden = true;
document.body.appendChild(globo);
function conGlobo(b, texto) {
  const ver = () => { const r = b.getBoundingClientRect(); globo.textContent = texto; globo.hidden = false; globo.style.top = (r.top + r.height / 2 - 14) + 'px'; };
  const ocultar = () => { globo.hidden = true; };
  b.addEventListener('mouseenter', ver); b.addEventListener('focus', ver);
  b.addEventListener('mouseleave', ocultar); b.addEventListener('blur', ocultar);
}

// ---- Aviso inferior (con «Deshacer» opcional) ----
let avisoT = null;
function avisar(texto, deshacer) {
  $('avisoTexto').textContent = texto;
  $('deshacer').hidden = !deshacer;
  $('deshacer').onclick = deshacer ? () => { deshacer(); $('aviso').hidden = true; } : null;
  $('aviso').hidden = false;
  clearTimeout(avisoT);
  avisoT = setTimeout(() => { $('aviso').hidden = true; }, deshacer ? 7000 : 1800);
}

// ---- Barra lateral ----
APPS.forEach((a, i) => {
  const b = el('button', 'app');
  b.type = 'button';
  b.setAttribute('aria-label', a.nombre + (a.ext ? ' (se abre aparte)' : ''));
  b.appendChild(icono(a.d));
  b.addEventListener('click', () => abrir(a.id));
  conGlobo(b, a.nombre + (a.ext ? ' ↗' : '') + (i < 9 ? '  ·  Alt+' + (i + 1) : ''));
  $('lista').appendChild(b);
  botones[a.id] = b;
});
conGlobo($('logo'), 'Inicio  ·  Alt+0');
conGlobo($('btnScripts'), 'Scripts y contraseñas');
$('logo').addEventListener('click', mostrarInicio);
$('volverApp').addEventListener('click', () => { if (largo) { largo = false; return; } mostrarInicio(); });
addEventListener('popstate', () => { if (actual) { actualEnHistorial = false; mostrarInicio(); } });

// ---- Inicio ----
function saludo() {
  const ahora = new Date(), h = ahora.getHours();
  // «Índice suave» (v34): el número del día en grande y encima el día de la semana y el mes
  $('saludo').textContent = String(ahora.getDate());
  $('saludo').setAttribute('aria-label', (h >= 6 && h < 14 ? 'Buenos días' : h >= 14 && h < 21 ? 'Buenas tardes' : 'Buenas noches') + ', ' + ahora.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
  $('fecha').textContent = ahora.toLocaleDateString('es-ES', { weekday: 'long' }) + ' · ' + ahora.toLocaleDateString('es-ES', { month: 'long' });
}

function pintarInicio() {
  const r = $('rejilla');
  r.textContent = '';
  const q = $('buscar').value.trim().toLowerCase();
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const visibles = APPS.filter((a) => !q || norm(a.nombre).includes(norm(q)));
  visibles.forEach((a) => {
    const i = APPS.indexOf(a);
    const f = el('button', 'ficha');
    f.type = 'button';
    f.dataset.id = a.id;
    const arriba = el('span', 'arriba');
    const tile = el('span', 'tile');
    tile.appendChild(icono(a.d));
    const marca = el('span', 'marca');
    if (a.ext) marca.textContent = 'Aparte ↗';
    else if (vivas.has(a.id)) { marca.appendChild(el('i')); marca.append('Abierta'); marca.classList.add('viva'); }
    arriba.append(tile, marca);
    const txt = el('span');
    const sub = el('small', '', a.desc);
    sub.dataset.vivo = a.id;
    if (vivo[a.id]) { sub.textContent = vivo[a.id]; sub.classList.add('vivo'); }
    txt.append(el('b', '', a.nombre), sub);
    const flecha = el('span', 'flecha'); flecha.appendChild(icono(IC.flecha));
    f.append(arriba, txt, flecha);
    f.addEventListener('click', () => abrir(a.id));
    r.appendChild(f);
  });
  // Ficha oscura: seguir con la última app
  const ultima = APPS.find((a) => a.id === leer('mis-apps-ultima') && !a.ext) || APPS[0];
  if (!q) {
    const c = el('div', 'continuar');
    const ico = el('span', 'ico'); ico.appendChild(icono(ultima.d));
    const t = el('div', 'txt');
    t.append(el('b', '', 'Seguir con ' + ultima.nombre),
      el('small', '', 'La última app que abriste. Alt+1…9 salta entre apps y Alt+0 vuelve aquí.'));
    const b = el('button', 'pildora', 'Abrir');
    b.type = 'button';
    b.addEventListener('click', () => abrir(ultima.id));
    c.append(ico, t, b);
    r.appendChild(c);
  }
  $('sinResultados').hidden = visibles.length > 0;
  leerVivos();
  $('cuenta').textContent = APPS.length + ' apps' + (vivas.size ? ' · ' + vivas.size + ' abiertas' : '');
}
$('buscar').addEventListener('input', pintarInicio);
$('buscar').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const p = $('rejilla').querySelector('.ficha'); if (p) abrir(p.dataset.id); }
  if (e.key === 'Escape') { $('buscar').value = ''; pintarInicio(); $('buscar').blur(); }
});

// ---- Dato vivo de cada ficha: lo que cada app guarda en este dispositivo (misma dirección, solo lectura) ----
const vivo = {};
const hoyISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const diasA = (iso) => Math.round((new Date(String(iso).slice(0, 10) + 'T12:00') - new Date(hoyISO() + 'T12:00')) / 864e5);
const enDias = (n) => (n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'en ' + n + ' días');
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
// Abre una base de IndexedDB de otra app SOLO si ya existe (si no, se cancela para no crearla vacía)
async function leerIDB(nombre, almacen, clave) {
  if (!window.indexedDB || !indexedDB.databases) return null;
  try {
    const hay = (await indexedDB.databases()).some((d) => d.name === nombre);
    if (!hay) return null;
    return await new Promise((ok) => {
      const r = indexedDB.open(nombre);
      r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (e) {} };
      r.onerror = () => ok(null);
      r.onsuccess = () => {
        const db = r.result;
        try {
          if (!db.objectStoreNames.contains(almacen)) { db.close(); return ok(null); }
          const st = db.transaction(almacen, 'readonly').objectStore(almacen);
          const q = clave == null ? st.getAll() : st.get(clave);
          q.onsuccess = () => { db.close(); ok(q.result); };
          q.onerror = () => { db.close(); ok(null); };
        } catch (e) { db.close(); ok(null); }
      };
    });
  } catch (e) { return null; }
}
const VIVO = {
  dia() {
    const d = leerJSON('midia-v1', null);
    if (!d || !Array.isArray(d.tasks)) return null;
    const h = hoyISO();
    const t = d.tasks.filter((x) => !x.done && x.d && x.d <= h).length;
    const ev = (d.events || []).filter((e) => e.d === h).length;
    if (!t && !ev) return 'Nada pendiente hoy';
    return [t && plural(t, 'tarea', 'tareas'), ev && plural(ev, 'evento', 'eventos')].filter(Boolean).join(' · ') + ' hoy';
  },
  habitos() {
    const d = leerJSON('habitos-v1', null);
    if (!d || !Array.isArray(d.habitos) || !d.habitos.length) return null;
    const h = hoyISO(), dia = new Date().getDay();
    const toca = d.habitos.filter((x) => (!x.creado || x.creado <= h) && (x.frecuencia === 'diario' || (x.dias || []).includes(dia)));
    if (!toca.length) return 'Hoy no toca ninguno';
    const n = toca.filter((x) => x.hechos && x.hechos[h]).length;
    return n === toca.length ? 'Todo hecho hoy' : n + ' de ' + toca.length + ' hechos hoy';
  },
  compra() {
    const d = leerJSON('mc-datos', null);
    if (!d || !d.items) return null;
    const n = Object.values(d.items).filter((i) => i && !i.x && !i.h).length;
    return n ? plural(n, 'cosa por comprar', 'cosas por comprar') : 'Lista vacía';
  },
  mascota() {
    const d = leerJSON('mm-datos', null);
    if (!d || !Array.isArray(d.salud)) return null;
    const L = d.salud, norm = (s) => String(s || '').toLowerCase().trim();
    const p = L.filter((s) => s.proxima && !L.some((o) => o.id !== s.id && norm(o.nombre) === norm(s.nombre) && (o.fecha || '') > (s.fecha || '')))
      .map((s) => ({ n: s.nombre || 'Revisión', d: diasA(s.proxima) })).filter((x) => x.d >= -60).sort((a, b) => a.d - b.d)[0];
    if (!p) return null;
    return p.d < 0 ? p.n + ': pendiente' : p.n + ' ' + enDias(p.d);
  },
  async viajes() {
    const L = await leerIDB('mis-viajes', 'viajes');
    if (!Array.isArray(L) || !L.length) return null;
    const h = hoyISO();
    const ya = L.find((v) => v.inicio && v.inicio <= h && (v.fin || v.inicio) >= h);
    if (ya) return 'De viaje: ' + (ya.titulo || ya.destino || 'hoy');
    const p = L.filter((v) => v.inicio && v.inicio > h).sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
    return p ? (p.titulo || p.destino || 'Viaje') + ' ' + enDias(diasA(p.inicio)) : plural(L.length, 'viaje guardado', 'viajes guardados');
  },
  async tickets() {
    let L = await leerIDB('mis-tickets', 'datos', 'tickets');
    if (!Array.isArray(L)) L = leerJSON('mt-tickets', null);
    if (!Array.isArray(L)) return null;
    L = L.filter((t) => t && !t.borrado);
    if (!L.length) return null;
    const p = L.filter((t) => t.devHasta && diasA(t.devHasta) >= 0).sort((a, b) => diasA(a.devHasta) - diasA(b.devHasta))[0];
    return p ? 'Devolución ' + enDias(diasA(p.devHasta)) + (p.tienda ? ' · ' + p.tienda : '') : plural(L.length, 'ticket guardado', 'tickets guardados');
  },
  pedidos() {
    const d = leerJSON('mp-datos', null);
    if (!d || !Array.isArray(d.pedidos)) return null;
    const n = d.pedidos.filter((p) => !p.archivado && p.estado !== 'delivered').length;
    return n ? plural(n, 'pedido en camino', 'pedidos en camino') : 'Sin envíos pendientes';
  }
};
// ---- «Pendiente hoy»: Mi Día (tareas, eventos, cumpleaños) y Hábitos. Se puede marcar desde aquí ----
// Marcar escribe en los datos de la app (mismo localStorage) igual que lo haría ella:
//  · Mi Día: la tarea sale de `tasks` y queda en `tomb` con la hora (así la sincronización la borra en todos lados);
//  · Hábitos: `hechos[hoy] = 1` (su sincronización detecta el cambio la próxima vez que se abra).
// Si esa app estaba cargada en el panel se descarta, para que al abrirla lea lo nuevo y no lo pise.
let pendTodo = false;
const hechasAqui = []; // tareas marcadas en esta visita: se ven tachadas y se pueden desmarcar
function pendientes() {
  const h = hoyISO();
  const m = new Date(); m.setDate(m.getDate() + 1);
  const man = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-' + String(m.getDate()).padStart(2, '0');
  const md = (d) => String(d || '').slice(-5);
  const filas = [], manana = [];
  let habitos = null, conectada = false;
  const dia = leerJSON('midia-v1', null);
  if (dia && Array.isArray(dia.tasks)) {
    conectada = true;
    dia.tasks.filter((x) => !x.done && !x.del && x.d && x.d < h).sort((a, b) => a.d.localeCompare(b.d))
      .forEach((x) => filas.push({ tipo: 'tarea', id: x.id, gid: x.gid, t: x.t, c: 'Atrasada', urg: true }));
    dia.tasks.filter((x) => !x.done && !x.del && x.d === h).forEach((x) => filas.push({ tipo: 'tarea', id: x.id, gid: x.gid, t: x.t, c: 'Hoy' }));
    hechasAqui.forEach((x) => filas.push({ tipo: 'tarea', id: x.id, t: x.t, c: 'Hecha', hecha: true }));
    (dia.events || []).filter((e) => e.d === h && !e.del).sort((a, b) => String(a.h || '').localeCompare(String(b.h || '')))
      .forEach((e) => filas.push({ tipo: 'evento', t: e.t, c: e.h || 'Hoy' }));
    (dia.bdays || []).forEach((b) => {
      if (md(b.d) === h.slice(5)) filas.push({ tipo: 'cumple', t: 'Cumple de ' + b.t, c: 'Hoy' });
      else if (md(b.d) === man.slice(5)) manana.push('Cumple de ' + b.t);
    });
  }
  const hab = leerJSON('habitos-v1', null);
  if (hab && Array.isArray(hab.habitos)) {
    conectada = true;
    const dow = new Date().getDay();
    habitos = hab.habitos.filter((x) => (!x.creado || x.creado <= h) && (x.frecuencia === 'diario' || (x.dias || []).includes(dow)))
      .map((x) => ({ id: x.id, nombre: x.nombre, hecho: !!(x.hechos && x.hechos[h]) }));
  }
  if (dia && Array.isArray(dia.tasks)) {
    (dia.events || []).filter((e) => e.d === man && !e.del).sort((a, b) => String(a.h || '').localeCompare(String(b.h || '')))
      .forEach((e) => manana.unshift(e.t + (e.h ? ' ' + e.h : '')));
    dia.tasks.filter((x) => !x.done && !x.del && x.d === man).forEach((x) => manana.push(x.t));
  }
  return conectada ? { filas, habitos, manana } : null;
}
function descartarApp(id) {
  const f = vivas.get(id);
  if (!f || (actual && actual.id === id)) return;
  f.remove(); vivas.delete(id); botones[id].classList.remove('abierta');
}
function marcarTarea(id) {
  const d = leerJSON('midia-v1', null);
  if (!d || !Array.isArray(d.tasks)) return;
  const i = d.tasks.findIndex((x) => x.id === id);
  if (i < 0) return;
  if (d.tasks[i].gid) { avisar('Esta tarea está en tu calendario: márcala en Mi Día'); abrir('dia'); return; }
  const it = d.tasks.splice(i, 1)[0];
  d.tomb = d.tomb || {};
  d.tomb[id] = Date.now();
  guardar('midia-v1', JSON.stringify(d));
  hechasAqui.push(it);
  descartarApp('dia');
  pintarPendiente(); leerVivos();
  avisar('Hecha en Mi Día', () => desmarcarTarea(id));
}
function desmarcarTarea(id) {
  const k = hechasAqui.findIndex((x) => x.id === id);
  if (k < 0) return;
  const it = hechasAqui.splice(k, 1)[0];
  const d = leerJSON('midia-v1', null);
  if (!d || !Array.isArray(d.tasks)) return;
  if (d.tomb) delete d.tomb[id];
  if (!d.tasks.some((x) => x.id === id)) d.tasks.push({ ...it, u: Date.now() });
  guardar('midia-v1', JSON.stringify(d));
  descartarApp('dia');
  pintarPendiente(); leerVivos();
}
function alternarHabito(id) {
  const d = leerJSON('habitos-v1', null);
  if (!d || !Array.isArray(d.habitos)) return;
  const x = d.habitos.find((y) => y.id === id);
  if (!x) return;
  const h = hoyISO();
  x.hechos = x.hechos || {};
  const ahora = !x.hechos[h];
  if (ahora) x.hechos[h] = 1; else delete x.hechos[h];
  guardar('habitos-v1', JSON.stringify(d));
  descartarApp('habitos');
  pintarPendiente(); leerVivos();
  if (ahora) avisar(x.nombre + ': hecho hoy', () => alternarHabito(id));
}
const SVG_CHECK = 'M20 6L9 17l-5-5';
function circulo(hecho) {
  const c = el('span', 'pendCirc' + (hecho ? ' on' : ''));
  if (hecho) c.appendChild(icono(SVG_CHECK));
  return c;
}
function pintarPendiente() {
  const P = pendientes();
  const sec = $('pendiente');
  if (!P) { sec.hidden = true; return; }
  sec.hidden = false;
  const H = P.habitos || [];
  const faltan = H.filter((x) => !x.hecho).length;
  const total = P.filas.filter((x) => !x.hecha && !x.manana).length + faltan;
  $('pendCuenta').textContent = total ? String(total) : '';
  const res = $('resumen');
  res.textContent = '';
  const nt = P.filas.filter((x) => x.tipo === 'tarea' && !x.hecha).length;
  if (nt) res.appendChild(el('span', 'pill', nt + ' por hacer'));
  if (H.length) res.appendChild(el('span', 'pill lav', (H.length - faltan) + ' de ' + H.length + ' hábitos'));
  const lista = $('pendLista');
  lista.textContent = '';
  const MAX = 4;
  const filas = pendTodo ? P.filas : P.filas.slice(0, MAX);
  filas.forEach((x) => {
    const fila = el('div', 'pendFila' + (x.hecha ? ' hecha' : ''));
    if (x.tipo === 'tarea') {
      const b = el('button', 'pendMarca');
      b.type = 'button';
      b.setAttribute('aria-label', (x.hecha ? 'Desmarcar: ' : 'Marcar como hecha: ') + x.t);
      b.appendChild(circulo(x.hecha));
      b.addEventListener('click', () => (x.hecha ? desmarcarTarea(x.id) : marcarTarea(x.id)));
      fila.appendChild(b);
    } else {
      const ic = el('span', 'pendIco');
      ic.appendChild(icono(x.tipo === 'cumple' ? 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3-2-5 1' : 'M7 3v4M17 3v4M3 9h18M5 5h14v16H5z'));
      fila.appendChild(ic);
    }
    const t = el('button', 'pendTxt');
    t.append(el('span', 'pendT', x.t), el('small', 'pendDe', x.tipo === 'tarea' ? 'Mi Día' : x.tipo === 'cumple' ? 'Mi Día · cumpleaños' : 'Mi Día · evento'));
    t.type = 'button';
    t.setAttribute('aria-label', x.t + ', ' + x.c + ' (abrir Mi Día)');
    t.addEventListener('click', () => abrir('dia'));
    fila.append(t, el('span', 'pendChip' + (x.urg ? ' urg' : ''), x.c));
    lista.appendChild(fila);
  });
  if (H.length) {
    const caja = el('div', 'pendHab');
    caja.appendChild(el('p', 'pendHabTit', 'Hábitos'));
    const chips = el('div', 'pendChips');
    H.forEach((x) => {
      const b = el('button', 'pendHabChip' + (x.hecho ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(x.hecho));
      b.append(circulo(x.hecho), el('span', '', x.nombre));
      b.addEventListener('click', () => alternarHabito(x.id));
      chips.appendChild(b);
    });
    caja.appendChild(chips);
    lista.appendChild(caja);
  }
  if (!P.filas.length && !faltan) lista.insertBefore(el('p', 'pendVacio', 'Todo hecho por hoy'), lista.firstChild);
  const lm = $('pendManana');
  lm.hidden = !P.manana.length;
  if (P.manana.length) {
    $('pendMananaTxt').textContent = P.manana.join(' · ');
    lm.setAttribute('aria-label', 'Mañana: ' + P.manana.join(', ') + ' (abrir Mi Día)');
  }
  const mas = $('pendMas');
  mas.hidden = P.filas.length <= MAX;
  mas.firstChild.textContent = pendTodo ? 'Ver menos' : 'Ver todo';
  mas.setAttribute('aria-expanded', String(pendTodo));
}
$('pendMas').addEventListener('click', () => { pendTodo = !pendTodo; pintarPendiente(); });
$('pendManana').addEventListener('click', () => abrir('dia'));

// ---- «Añadir»: apuntar en Mi Día, Mi Compra o Hábitos sin abrir la app ----
// Escribe en los datos de la app igual que lo haría ella; su sincronización lo sube la próxima vez que se abra.
const AN = { destino: 'dia', cuando: 'hoy', elegido: false };
const AN_TXT = { dia: 'Tarea o recordatorio…', compra: 'Qué hay que comprar…', habitos: 'Nuevo hábito…' };
function anPintar() {
  document.querySelectorAll('#anDestinos [data-d]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.d === AN.destino)));
  $('anTexto').placeholder = AN_TXT[AN.destino];
  $('anCuando').hidden = AN.destino !== 'dia';
  const fecha = /^\d{4}-/.test(AN.cuando) ? AN.cuando : '';
  document.querySelectorAll('#anCuando [data-c]').forEach((b) => b.setAttribute('aria-checked', String(fecha ? b.dataset.c === 'fecha' : b.dataset.c === AN.cuando)));
  const lf = document.querySelector('#anCuando [data-c="fecha"] span');
  lf.textContent = fecha ? new Date(fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Elegir día';
}
function abrirAnadir() {
  AN.destino = 'dia'; AN.cuando = 'hoy'; AN.elegido = false;
  $('anTexto').value = '';
  anPintar();
  $('veloAn').hidden = $('hojaAnadir').hidden = false;
  $('aviso').hidden = true;
  setTimeout(() => $('anTexto').focus(), 30);
}
function cerrarAnadir() {
  if ($('hojaAnadir').hidden) return;
  $('veloAn').hidden = $('hojaAnadir').hidden = true;
}
// Pistas en el texto: «comprar …» va a Mi Compra; «hoy» / «mañana» ponen la fecha (y se quitan del texto al guardar)
function anAdivinar() {
  const v = $('anTexto').value.toLowerCase();
  if (!AN.elegido) AN.destino = /^comprar\s/.test(v) ? 'compra' : AN.destino === 'compra' ? 'dia' : AN.destino;
  if (AN.destino === 'dia' && !/^\d{4}-/.test(AN.cuando)) {
    if (/\bpasado mañana\b/.test(v)) AN.cuando = 'pasado';
    else if (/\bmañana\b/.test(v)) AN.cuando = 'manana';
    else if (/\bhoy\b/.test(v)) AN.cuando = 'hoy';
  }
  anPintar();
}
function anLimpio(t) {
  t = t.replace(/\s+/g, ' ').trim();
  if (AN.destino === 'compra') t = t.replace(/^comprar\s+/i, '');
  if (AN.destino === 'dia') t = t.replace(/\b(pasado mañana|mañana|hoy)\b/i, '').replace(/\s+/g, ' ').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}
function anFecha() {
  const d = new Date();
  if (AN.cuando === 'sin') return null;
  if (/^\d{4}-/.test(AN.cuando)) return AN.cuando;
  if (AN.cuando === 'manana') d.setDate(d.getDate() + 1);
  if (AN.cuando === 'pasado') d.setDate(d.getDate() + 2);
  return isoDe(d);
}
function anGuardar() {
  const t = anLimpio($('anTexto').value);
  if (!t) { $('anTexto').focus(); return; }
  let deshacer = null, msg = '';
  if (AN.destino === 'dia') {
    const d = leerJSON('midia-v1', null);
    if (!d || !Array.isArray(d.tasks)) { avisar('Abre Mi Día una vez en este dispositivo para poder apuntar aquí'); return; }
    const f = anFecha();
    const nt = { id: Math.random().toString(36).slice(2, 10), t, u: Date.now() };
    if (f) nt.d = f;
    d.tasks.push(nt);
    guardar('midia-v1', JSON.stringify(d));
    descartarApp('dia');
    const h = hoyISO();
    msg = 'Apuntado en Mi Día' + (!f ? '' : f === h ? '' : ' · ' + (AN.cuando === 'manana' ? 'mañana' : new Date(f + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })));
    deshacer = () => { const d2 = leerJSON('midia-v1', null); if (!d2) return; d2.tasks = d2.tasks.filter((x) => x.id !== nt.id); guardar('midia-v1', JSON.stringify(d2)); descartarApp('dia'); pintarPendiente(); leerVivos(); };
  } else if (AN.destino === 'compra') {
    const d = leerJSON('mc-datos', null);
    if (!d || !d.items) { avisar('Abre Mi Compra una vez en este dispositivo para poder apuntar aquí'); return; }
    const n = t.toLowerCase();
    const ya = Object.entries(d.items).find(([, it]) => it && !it.x && !it.p && String(it.n || '').toLowerCase() === n);
    const id = ya ? ya[0] : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const antes = ya ? { ...ya[1] } : null;
    d.items[id] = ya ? { ...ya[1], q: (ya[1].q || 1) + 1, h: false, t: Date.now() } : { p: null, n: t, f: '', i: '', z: 12, q: 1, h: false, x: false, t: Date.now() };
    guardar('mc-datos', JSON.stringify(d));
    descartarApp('compra');
    msg = 'Apuntado en Mi Compra';
    deshacer = () => { const d2 = leerJSON('mc-datos', null); if (!d2) return; d2.items[id] = antes ? { ...antes, t: Date.now() } : { ...d2.items[id], x: true, t: Date.now() }; guardar('mc-datos', JSON.stringify(d2)); descartarApp('compra'); leerVivos(); };
  } else {
    const d = leerJSON('habitos-v1', null) || { v: 1, habitos: [] };
    if (!Array.isArray(d.habitos)) { avisar('No he podido leer tus hábitos'); return; }
    const nh = { id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), nombre: t, desc: '', icono: 'chispa', categoria: 'otros', frecuencia: 'diario', dias: [], momento: 'todo', creado: hoyISO(), hechos: {} };
    d.v = d.v || 1;
    d.habitos.push(nh);
    guardar('habitos-v1', JSON.stringify(d));
    descartarApp('habitos');
    msg = 'Hábito nuevo: ' + t;
    deshacer = () => { const d2 = leerJSON('habitos-v1', null); if (!d2) return; d2.habitos = d2.habitos.filter((x) => x.id !== nh.id); guardar('habitos-v1', JSON.stringify(d2)); descartarApp('habitos'); pintarPendiente(); leerVivos(); };
  }
  cerrarAnadir();
  pintarPendiente(); leerVivos();
  avisar(msg, deshacer);
}
document.querySelectorAll('#anDestinos [data-d]').forEach((b) => b.addEventListener('click', () => { AN.destino = b.dataset.d; AN.elegido = true; anPintar(); $('anTexto').focus(); }));
document.querySelectorAll('#anCuando [data-c]').forEach((b) => {
  if (b.dataset.c === 'fecha') return;
  b.addEventListener('click', () => { AN.cuando = b.dataset.c; anPintar(); $('anTexto').focus(); });
});
$('anFecha').addEventListener('change', (e) => { if (e.target.value) { AN.cuando = e.target.value; anPintar(); } });
$('anTexto').addEventListener('input', anAdivinar);
$('anForm').addEventListener('submit', (e) => { e.preventDefault(); anGuardar(); });
$('nAnadir').addEventListener('click', abrirAnadir);
// El «+» va 10 px a la derecha del menú y los dos juntos quedan centrados (el ancho del menú depende de la letra)
// Desde la v34 el menú va a la izquierda y el «+» a la derecha (lo coloca el CSS)
function colocarMas() {}
window.addEventListener('resize', colocarMas);
if (document.fonts) document.fonts.ready.then(colocarMas);
colocarMas();
$('pendAnadir').addEventListener('click', abrirAnadir);
$('veloAn').addEventListener('click', cerrarAnadir);
$('hojaAnadir').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrarAnadir(); } });

// ---- Mes: al tocar la fecha se despliega el mes; los días con algo de Mi Día (eventos, cumples, tareas) van teñidos ----
let mesVista = null, mesSel = null;
const MES_ABIERTO = 'mis-apps-mes-abierto';
const isoDe = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function cosasDelDia(dia, iso) {
  if (!dia) return [];
  const r = [];
  (dia.events || []).filter((e) => e.d === iso && !e.del).sort((a, b) => String(a.h || '').localeCompare(String(b.h || '')))
    .forEach((e) => r.push({ tipo: 'evento', t: e.t + (e.h ? ' · ' + e.h : '') }));
  (dia.bdays || []).filter((b) => String(b.d || '').slice(-5) === iso.slice(5)).forEach((b) => r.push({ tipo: 'cumple', t: 'Cumple de ' + b.t }));
  (dia.tasks || []).filter((x) => !x.done && !x.del && x.d === iso).forEach((x) => r.push({ tipo: 'tarea', t: x.t }));
  return r;
}
function nombreDia(iso) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.split('-').map(Number);
  const f = new Date(y, m - 1, d);
  const dif = Math.round((f - hoy) / 864e5);
  if (dif === 0) return 'Hoy';
  if (dif === 1) return 'Mañana';
  const t = f.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function pintarMes() {
  const sec = $('mes');
  if (!sec || sec.hidden) return;
  const dia = leerJSON('midia-v1', null);
  const hoy = hoyISO();
  if (!mesVista) { const n = new Date(); mesVista = new Date(n.getFullYear(), n.getMonth(), 1); }
  const y = mesVista.getFullYear(), m = mesVista.getMonth();
  const tit = mesVista.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' ');
  $('mesTit').textContent = tit.charAt(0).toUpperCase() + tit.slice(1);
  const caja = $('mesDias');
  caja.textContent = '';
  const hueco = (new Date(y, m, 1).getDay() + 6) % 7;
  for (let i = 0; i < hueco; i++) caja.appendChild(el('span', 'mesHueco'));
  const n = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= n; d++) {
    const iso = isoDe(new Date(y, m, d));
    const cosas = cosasDelDia(dia, iso);
    const b = el('button', 'mesDia' + (cosas.length ? ' con' : '') + (iso === hoy ? ' hoy' : '') + (iso === mesSel ? ' sel' : ''), String(d));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(iso === mesSel));
    b.setAttribute('aria-label', d + ' de ' + new Date(y, m, d).toLocaleDateString('es-ES', { month: 'long' }) + (cosas.length ? ', ' + plural(cosas.length, 'cosa', 'cosas') : ''));
    b.addEventListener('click', () => { mesSel = mesSel === iso ? null : iso; pintarMes(); });
    caja.appendChild(b);
  }
  pintarDetalleMes(dia);
}
function pintarDetalleMes(dia) {
  const det = $('mesDet');
  det.textContent = '';
  if (!dia) { det.appendChild(el('p', 'mesNada', 'Abre Mi Día en este dispositivo para ver tus días')); return; }
  let iso = mesSel, cosas = iso ? cosasDelDia(dia, iso) : [];
  if (!iso) {   // sin día elegido: lo próximo a partir de mañana
    for (let i = 1; i <= 120 && !cosas.length; i++) {
      const f = new Date(); f.setDate(f.getDate() + i);
      iso = isoDe(f); cosas = cosasDelDia(dia, iso);
    }
    if (!cosas.length) { det.appendChild(el('p', 'mesNada', 'Nada en los próximos días')); return; }
  }
  if (!cosas.length) { det.appendChild(el('p', 'mesNada', nombreDia(iso) + ' · nada')); return; }
  const MAX = 3;
  cosas.slice(0, MAX).forEach((c) => {
    const f = el('p');
    f.append(el('span', 'mesPunto ' + c.tipo), el('span', '', ''));
    f.lastChild.append(el('b', '', nombreDia(iso)), document.createTextNode(' · ' + c.t));
    det.appendChild(f);
  });
  if (cosas.length > MAX) det.appendChild(el('p', 'mesNada', '+' + (cosas.length - MAX) + ' más en Mi Día'));
}
function abrirMes(si) {
  $('mes').hidden = !si;
  $('fechaBtn').setAttribute('aria-expanded', String(si));
  try { localStorage.setItem(MES_ABIERTO, si ? '1' : ''); } catch (e) {}
  if (si) { mesVista = null; mesSel = null; pintarMes(); }
}
$('fechaBtn').addEventListener('click', () => abrirMes($('mes').hidden));
$('mesAnt').addEventListener('click', () => { mesVista = new Date(mesVista.getFullYear(), mesVista.getMonth() - 1, 1); mesSel = null; pintarMes(); });
$('mesSig').addEventListener('click', () => { mesVista = new Date(mesVista.getFullYear(), mesVista.getMonth() + 1, 1); mesSel = null; pintarMes(); });
try { if (localStorage.getItem(MES_ABIERTO)) abrirMes(true); } catch (e) {}

let leyendoVivos = false;
async function leerVivos() {
  try { pintarPendiente(); } catch (e) {}
  try { pintarMes(); } catch (e) {}
  if (leyendoVivos) return;
  leyendoVivos = true;
  for (const a of APPS) {
    if (!VIVO[a.id]) continue;
    let t = null;
    try { t = await VIVO[a.id](); } catch (e) {}
    vivo[a.id] = t || '';
    const s = document.querySelector('small[data-vivo="' + a.id + '"]');
    if (s) { s.textContent = t || a.desc; s.classList.toggle('vivo', !!t); }
  }
  leyendoVivos = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('inicio').hidden) leerVivos(); });

let actualEnHistorial = false;
function mostrarInicio() {
  if (actualEnHistorial) { actualEnHistorial = false; history.back(); return; }   // popstate vuelve a llamar aquí
  actual = null;
  cerrarHoja();
  document.body.classList.remove('con-app');
  ponerTema(COLOR_PANEL);
  $('vistaApp').hidden = true;
  $('inicio').hidden = false;
  for (const b of Object.values(botones)) b.removeAttribute('aria-current');
  $('logo').setAttribute('aria-current', 'page');
  history.replaceState(null, '', location.pathname);
  document.title = 'Mis apps';
  saludo();
  pintarInicio();
}

// ---- Color de fondo de cada app (su theme-color): pinta el hueco de abajo en el móvil ----
const coloresApp = leerJSON('mis-apps-colores', {});
const COLOR_PANEL = '#F4F1EC';
function esOscuro(color) {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color) || [];
  if (!m.length) { const h = /^#?([0-9a-f]{6})$/i.exec(color); if (!h) return false; const n = parseInt(h[1], 16); m.push(0, n >> 16, (n >> 8) & 255, n & 255); }
  return (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) < 140;
}
function ponerTema(c) { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = c; }
function ponerFondoApp() {
  const c = (actual && coloresApp[actual.id]) || COLOR_PANEL;
  marco.style.setProperty('--fondoApp', c);
  // En el móvil la barra de arriba (y la del sistema) toma el color de la app: sin salto de claro a oscuro
  const v = $('vistaApp');
  v.style.setProperty('--barraApp', c);
  v.classList.toggle('appOscura', esOscuro(c));
  if (actual && MOVIL.matches) ponerTema(c);
}
function vigilarColor(f, id) {
  try {
    const doc = f.contentDocument, leerColor = () => {
      const m = doc.querySelector('meta[name="theme-color"]:not([media])') || doc.querySelector('meta[name="theme-color"]');
      coloresApp[id] = (m && m.content) || getComputedStyle(doc.body).backgroundColor || '';
      guardar('mis-apps-colores', JSON.stringify(coloresApp));
      if (actual && actual.id === id) ponerFondoApp();
    };
    leerColor();
    new MutationObserver(leerColor).observe(doc.head, { subtree: true, attributes: true, attributeFilter: ['content'] });   // Mi Día lo cambia según la pestaña
  } catch (e) {}
}

// ---- Abrir una app ----
function abrir(id) {
  const a = APPS.find((x) => x.id === id);
  if (!a) return;
  if (a.ext) { window.open(a.ext, '_blank', 'noopener'); return; }
  cerrarCajon(false);
  actual = a;
  guardar('mis-apps-ultima', id);
  // En el móvil se apunta en el historial: el gesto o botón «atrás» vuelve al Inicio
  if (MOVIL.matches && !actualEnHistorial) { history.pushState({ app: id }, '', '#' + id); actualEnHistorial = true; }
  else history.replaceState(history.state, '', '#' + id);
  document.body.classList.add('con-app');
  document.title = a.nombre + ' · Mis apps';
  $('inicio').hidden = true;
  $('vistaApp').hidden = false;
  $('logo').removeAttribute('aria-current');
  $('nombre').textContent = a.nombre;
  $('dir').textContent = 'fau25.github.io' + a.ruta;
  for (const [k, b] of Object.entries(botones)) {
    if (k === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }

  let f = vivas.get(id);
  if (f) {
    vivas.delete(id); // pasa a ser la más reciente
  } else {
    f = document.createElement('iframe');
    f.title = a.nombre;
    f.setAttribute('allow', 'clipboard-read; clipboard-write; camera; microphone; fullscreen; web-share; geolocation');
    f.src = a.ruta;
    verCargando(a);
    f.addEventListener('load', () => {
      f.dataset.cargada = '1';
      vigilarColor(f, id);
      if (actual && actual.id === id) cargando.hidden = true;
      try { f.contentWindow.document.addEventListener('keydown', atajosApps); } catch (e) {} // misma dirección: Alt+0…9 también dentro de la app
    });
    marco.appendChild(f);
  }
  vivas.set(id, f);
  vivas.forEach((fr, k) => { fr.hidden = k !== id; });
  ponerFondoApp();
  if (f.dataset.cargada) cargando.hidden = true;

  // Libera las que llevan más tiempo sin usarse
  while (vivas.size > MAX_VIVAS) {
    const [k, fr] = vivas.entries().next().value;
    fr.remove();
    vivas.delete(k);
    botones[k].classList.remove('abierta');
  }
  vivas.forEach((_, k) => botones[k].classList.add('abierta'));
  try { f.focus(); } catch (e) {}
}

function recargar() {
  if (!actual) return;
  const f = vivas.get(actual.id);
  if (!f) return;
  verCargando(actual);
  try { f.contentWindow.location.reload(); } catch (e) { f.src = actual.ruta; }
  f.addEventListener('load', () => { cargando.hidden = true; }, { once: true });
}
$('recargar').addEventListener('click', recargar);

// Pantalla de carga con el color, el icono y el nombre de la app (no un «Cargando…» suelto)
function verCargando(a) {
  const ico = $('cargandoIco');
  ico.textContent = '';
  ico.appendChild(icono(a.d));
  ico.style.background = ['var(--g1)', 'var(--g2)', 'var(--g3)'][APPS.indexOf(a) % 3];
  $('cargandoTxt').textContent = 'Abriendo ' + a.nombre + '…';
  cargando.classList.toggle('oscuro', esOscuro(coloresApp[a.id] || COLOR_PANEL));
  cargando.hidden = false;
}

// ---- Hoja para cambiar de app sin pasar por el Inicio (móvil): botón ▦ o mantener pulsado «‹ Mis apps» ----
function abrirHoja() {
  const l = $('hojaLista');
  l.textContent = '';
  APPS.forEach((a, i) => {
    const b = el('button', 'hojaApp');
    b.type = 'button';
    const t = el('span', 'tile'); t.appendChild(icono(a.d));
    b.append(t, el('span', 'hojaNom', a.nombre));
    if (vivo[a.id]) b.appendChild(el('span', 'pill', vivo[a.id]));
    const ch = el('span', 'hojaCh'); ch.appendChild(icono('M9 6l6 6-6 6')); b.appendChild(ch);
    if (actual && actual.id === a.id) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => { cerrarHoja(); if (!actual || actual.id !== a.id) abrir(a.id); });
    l.appendChild(b);
  });
  document.querySelector('#hojaApps .hojaPie').style.display = actual ? '' : 'none';
  $('aviso').hidden = true;
  $('velo').hidden = $('hojaApps').hidden = false;
  $('velo').classList.add('deHoja');
  const c = l.querySelector('[aria-current]') || l.firstChild;
  if (c) c.focus();
}
function cerrarHoja() {
  if ($('hojaApps').hidden) return;
  $('hojaApps').hidden = true;
  if ($('nApps').classList.contains('activo')) navActivo('nInicio');
  $('velo').classList.remove('deHoja');
  if ($('cajon').hidden) $('velo').hidden = true;
}
$('cambiarApp').addEventListener('click', abrirHoja);
$('hojaRecargar').addEventListener('click', () => { cerrarHoja(); recargar(); });
$('hojaInicio').addEventListener('click', () => { cerrarHoja(); mostrarInicio(); });
let pulsado = null, largo = false;
$('volverApp').addEventListener('pointerdown', () => { largo = false; pulsado = setTimeout(() => { largo = true; if (navigator.vibrate) navigator.vibrate(10); abrirHoja(); }, 500); });
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => $('volverApp').addEventListener(ev, () => clearTimeout(pulsado)));
$('volverApp').addEventListener('contextmenu', (e) => e.preventDefault());
$('aparte').addEventListener('click', () => { if (actual) window.open(actual.ruta, '_blank', 'noopener'); });

// ---- Scripts: lista editable; direcciones y contraseñas solo en este ordenador ----
const SCRIPTS_INICIALES = [
  { id: 'dia',     nombre: 'Mi Día',      tipo: 'Apps Script', exec: true },
  { id: 'mascota', nombre: 'Mi Mascota',  tipo: 'Apps Script', exec: true },
  { id: 'compra',  nombre: 'Mi Compra',   tipo: 'Apps Script', exec: true,
    def: 'https://script.google.com/macros/s/AKfycbxLGwL8uY56Q8Cl1CBQotiZIzz6NdHRpxFjn4kyqybkL5Or9g34nSiurC1aZ8VTjM6iaQ/exec' },
  { id: 'pedidos', nombre: 'Mis pedidos', tipo: 'Apps Script', exec: true },
  { id: 'tickets', nombre: 'Mis Tickets', tipo: 'Apps Script', exec: true },
  { id: 'habitos', nombre: 'Hábitos',     tipo: 'Apps Script', exec: true },
  { id: 'gym',     nombre: 'Mi Gym',      tipo: 'Apps Script', exec: true },
  { id: 'viajes',  nombre: 'Mis viajes',  tipo: 'Cloudflare', def: 'https://mis-viajes-ia.fgstrash.workers.dev' }
];
const CLAVE_LISTA = 'mis-apps-scripts';
const CLAVE_DIR = 'mis-apps-direcciones';
const CLAVE_PASS = 'mis-apps-claves';
let scripts = leerJSON(CLAVE_LISTA, null);
if (!Array.isArray(scripts)) scripts = SCRIPTS_INICIALES.map((s) => ({ ...s }));
const dirs = leerJSON(CLAVE_DIR, {}) || {};
const claves = leerJSON(CLAVE_PASS, {}) || {};
// La dirección por defecto cuenta como guardada (así se puede borrar o cambiar)
scripts.forEach((s) => { if (s.def && !(s.id in dirs)) dirs[s.id] = s.def; delete s.def; });
// Todas las apps viven en fau25.github.io y comparten el almacenamiento del navegador: si una app ya tiene
// su script conectado en este dispositivo, se toma de ahí la dirección (nunca la contraseña, que pone el usuario).
// Así no hace falta escribir ninguna dirección en el código público.
const DIR_EN_APP = {
  dia:     () => leerJSON('midia-v1', {})?.cfg?.url,
  mascota: () => leerJSON('mm-cfg', {})?.url,
  compra:  () => leerJSON('mc-ajustes', {})?.url,
  pedidos: () => leerJSON('mp-cfg', {})?.url,
  tickets: () => { try { return localStorage.getItem('mt-url'); } catch (e) { return ''; } },
  habitos: () => leerJSON('habitos-sync', {})?.url,
  gym:     () => leerJSON('migym-sync', {})?.url,
};
scripts.forEach((s) => {
  if (dirs[s.id] && !(s.id === 'compra' && /AKfycbxLGwL8/.test(dirs[s.id]))) return;   // ya tiene una (la de Mi Compra de serie se puede mejorar)
  let u = ''; try { u = (DIR_EN_APP[s.id] && DIR_EN_APP[s.id]()) || ''; } catch (e) {}
  if (typeof u === 'string' && /^https:\/\/script\.google(usercontent)?\.com\//.test(u.trim())) dirs[s.id] = u.trim();
});
const guardarTodo = () => {
  guardar(CLAVE_LISTA, JSON.stringify(scripts));
  guardar(CLAVE_DIR, JSON.stringify(dirs));
  guardar(CLAVE_PASS, JSON.stringify(claves));
};
guardarTodo();
let abierto = null;
let ultimoFoco = null;

function colorDe(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const i = APPS.findIndex((a) => a.id === id);
  return PASTEL[(i >= 0 ? i : h) % PASTEL.length];
}
function avisoDe(s, v) {
  if (!v) return '';
  if (!/^https:\/\//.test(v)) return 'Debe empezar por https://';
  if (s.exec && /script\.google\.com/.test(v) && !/\/exec$/.test(v)) return 'Las direcciones de Apps Script acaban en /exec';
  return '';
}
async function copiar(texto, boton, que) {
  try { await navigator.clipboard.writeText(texto); } catch (e) { avisar('No se pudo copiar'); return; }
  const svg = boton.querySelector('svg');
  const nuevo = icono(IC.ok);
  boton.replaceChild(nuevo, svg);
  boton.classList.add('hecho');
  setTimeout(() => { boton.replaceChild(svg, nuevo); boton.classList.remove('hecho'); }, 1400);
  avisar(que + ' copiada');
}
// Botón de texto «Copiar»: cambia a «Copiada» un momento
async function copiarTexto(texto, boton, que) {
  if (!texto) return;
  try { await navigator.clipboard.writeText(texto); } catch (e) { avisar('No se pudo copiar'); return; }
  const antes = boton.textContent; boton.textContent = 'Copiada'; boton.classList.add('hecho');
  setTimeout(() => { boton.textContent = antes; boton.classList.remove('hecho'); }, 1400);
  avisar(que + ' copiada');
}
function botonIcono(d, etiqueta, cls) {
  const b = el('button', 'icob' + (cls ? ' ' + cls : ''));
  b.type = 'button';
  b.setAttribute('aria-label', etiqueta);
  b.title = etiqueta.split(' de ')[0];
  b.appendChild(icono(d));
  return b;
}

function pintarScripts() {
  const cont = $('filas');
  cont.textContent = '';
  const q = $('buscarScript').value.trim().toLowerCase();
  $('cuentaScripts').textContent = scripts.length + ' guardados';
  scripts.filter((s) => !q || s.nombre.toLowerCase().includes(q)).forEach((s) => {
    const fila = el('div', 'script' + (abierto === s.id ? ' abierto' : ''));
    const linea = el('div', 'linea');
    const app = APPS.find((a) => a.id === s.id);
    const ini = el('span', 'ini', app ? null : (s.nombre.trim()[0] || '?').toUpperCase());
    if (app) ini.appendChild(icono(app.d));
    ini.style.background = colorDe(s.id);
    ini.setAttribute('aria-hidden', 'true');
    const nom = el('span', 'nom', s.nombre);
    const bUrl = botonIcono(IC.enlace, 'Copiar la dirección de ' + s.nombre);
    const bPass = botonIcono(IC.candado, 'Copiar la contraseña de ' + s.nombre);
    bUrl.disabled = !dirs[s.id];
    bPass.disabled = !claves[s.id];
    bUrl.addEventListener('click', () => copiar(dirs[s.id], bUrl, 'Dirección'));
    bPass.addEventListener('click', () => copiar(claves[s.id], bPass, 'Contraseña'));
    const bMas = botonIcono(abierto === s.id ? IC.arriba : IC.abajo, 'Detalles de ' + s.nombre, 'mas');
    bMas.setAttribute('aria-expanded', String(abierto === s.id));
    bMas.addEventListener('click', () => { abierto = abierto === s.id ? null : s.id; pintarScripts(); enfocar('[data-mas="' + s.id + '"]'); });
    bMas.dataset.mas = s.id;
    linea.append(ini, nom, bUrl, bPass, bMas);
    fila.appendChild(linea);
    if (abierto === s.id) fila.appendChild(detalle(s, { nom, ini, bUrl, bPass }));
    cont.appendChild(fila);
  });
  if (!cont.children.length) cont.appendChild(el('p', 'vacio', scripts.length ? 'Ningún script coincide.' : 'No hay scripts. Pulsa «+ Añadir script».'));
}
function enfocar(sel) { const e = $('filas').querySelector(sel); if (e) e.focus(); }

function detalle(s, refs) {
  const d = el('div', 'detalle');
  // Nombre
  const cN = el('label', 'campo', 'Nombre');
  const iN = el('input');
  iN.value = s.nombre; iN.spellcheck = false; iN.dataset.nombre = s.id;
  iN.addEventListener('input', () => {
    s.nombre = iN.value || 'Sin nombre';
    refs.nom.textContent = s.nombre;
    if (!refs.ini.querySelector('svg')) refs.ini.textContent = (s.nombre.trim()[0] || '?').toUpperCase();
    guardarTodo();
  });
  cN.appendChild(iN);
  // Dirección
  const cU = el('label', 'campo', 'Dirección');
  const f1 = el('span', 'fila2');
  const iU = el('input', 'url');
  iU.type = 'url'; iU.spellcheck = false; iU.value = dirs[s.id] || '';
  iU.placeholder = 'https://script.google.com/macros/s/…/exec';
  const bAbrir = el('button', 'mini', 'Abrir'); bAbrir.type = 'button';
  const bCopU = el('button', 'mini sec', 'Copiar'); bCopU.type = 'button'; bCopU.setAttribute('aria-label', 'Copiar la dirección de ' + s.nombre);
  bCopU.addEventListener('click', () => copiarTexto(dirs[s.id], bCopU, 'Dirección'));
  const aviso = el('span', 'avisoCampo'); aviso.setAttribute('role', 'status');
  const refrescarU = () => { const v = iU.value.trim(); aviso.textContent = avisoDe(s, v); bAbrir.disabled = bCopU.disabled = refs.bUrl.disabled = !v; };
  iU.addEventListener('input', () => { const v = iU.value.trim(); if (v) dirs[s.id] = v; else delete dirs[s.id]; guardarTodo(); refrescarU(); });
  bAbrir.addEventListener('click', () => { if (dirs[s.id]) window.open(dirs[s.id], '_blank', 'noopener'); });
  bAbrir.title = 'Abre el script en el navegador para comprobar que responde';
  if (MOVIL.matches) bAbrir.hidden = true;
  f1.append(iU, bCopU, bAbrir);
  cU.append(f1, aviso);
  refrescarU();
  // Contraseña (oculta salvo que pulses «Ver»; se vuelve a ocultar sola)
  const cP = el('label', 'campo', 'Contraseña');
  const f2 = el('span', 'fila2');
  const iP = el('input');
  iP.type = 'password'; iP.autocomplete = 'off'; iP.spellcheck = false; iP.value = claves[s.id] || ''; iP.placeholder = 'Contraseña';
  const bVer = el('button', 'mini', 'Ver'); bVer.type = 'button';
  const bCopP = el('button', 'mini sec', 'Copiar'); bCopP.type = 'button'; bCopP.setAttribute('aria-label', 'Copiar la contraseña de ' + s.nombre);
  bCopP.addEventListener('click', () => copiarTexto(claves[s.id], bCopP, 'Contraseña'));
  let t = null;
  const refrescarP = () => { bVer.disabled = bCopP.disabled = refs.bPass.disabled = !iP.value; };
  iP.addEventListener('input', () => { if (iP.value) claves[s.id] = iP.value; else delete claves[s.id]; guardarTodo(); refrescarP(); });
  bVer.addEventListener('click', () => {
    const oculta = iP.type === 'password';
    iP.type = oculta ? 'text' : 'password'; bVer.textContent = oculta ? 'Ocultar' : 'Ver';
    clearTimeout(t);
    if (oculta) t = setTimeout(() => { iP.type = 'password'; bVer.textContent = 'Ver'; }, 10000);
  });
  f2.append(iP, bCopP, bVer);
  cP.appendChild(f2);
  refrescarP();
  // Eliminar (con deshacer)
  const bBorrar = el('button', 'borrar', 'Eliminar script'); bBorrar.type = 'button';
  bBorrar.addEventListener('click', () => {
    const pos = scripts.indexOf(s);
    const copia = { s, pos, url: dirs[s.id], pass: claves[s.id] };
    scripts.splice(pos, 1);
    delete dirs[s.id]; delete claves[s.id];
    abierto = null;
    guardarTodo(); pintarScripts();
    $('anadir').focus();
    avisar('«' + s.nombre + '» eliminado', () => {
      scripts.splice(Math.min(copia.pos, scripts.length), 0, copia.s);
      if (copia.url) dirs[s.id] = copia.url;
      if (copia.pass) claves[s.id] = copia.pass;
      guardarTodo(); abierto = s.id; pintarScripts();
    });
  });
  d.append(cN, cU, cP, bBorrar);
  return d;
}

$('anadir').addEventListener('click', () => {
  const s = { id: 's' + Date.now().toString(36), nombre: 'Nuevo script', tipo: 'Apps Script', exec: true };
  scripts.push(s);
  guardarTodo();
  $('buscarScript').value = '';
  abierto = s.id;
  pintarScripts();
  const i = $('filas').querySelector('[data-nombre="' + s.id + '"]');
  if (i) { i.focus(); i.select(); i.scrollIntoView({ block: 'nearest' }); }
});
$('buscarScript').addEventListener('input', pintarScripts);

// ---- Exportar / importar los scripts: solo nombre y dirección (las contraseñas nunca salen del dispositivo) ----
// Sirve para pasar las direcciones del ordenador al móvil, que no se sincronizan; las contraseñas se ponen a mano.
$('exportar').addEventListener('click', async () => {
  const lista = scripts.filter((s) => dirs[s.id]).map((s) => ({ nombre: s.nombre, tipo: s.tipo || '', direccion: dirs[s.id], id: s.id }));
  if (!lista.length) { avisar('Aún no hay direcciones que exportar'); return; }
  const hoy = new Date().toISOString().slice(0, 10);
  const datos = { app: 'Mis apps', tipo: 'scripts', version: 2, fecha: new Date().toISOString(), scripts: lista };
  const nombre = 'mis-scripts-' + hoy + '.json';
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
  // En el móvil, el menú de compartir (guardar en Archivos, AirDrop…); en el ordenador, descarga normal
  try {
    const f = new File([blob], nombre, { type: 'application/json' });
    if (MOVIL.matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Mis scripts' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  avisar(lista.length + ' scripts exportados (sin contraseñas)');
});
$('importar').addEventListener('click', () => $('archivoImportar').click());
$('archivoImportar').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch (err) { avisar('Ese archivo no es una copia de scripts'); return; }
  const lista = d && Array.isArray(d.scripts) ? d.scripts : null;
  if (!lista) { avisar('Ese archivo no es una copia de scripts'); return; }
  let nuevos = 0, actualizados = 0;
  for (const x of lista) {
    if (!x || typeof x.nombre !== 'string') continue;
    // Se empareja por id y, si no, por nombre; si no existe, se añade
    let s = scripts.find((y) => y.id === x.id) || scripts.find((y) => y.nombre.trim().toLowerCase() === x.nombre.trim().toLowerCase());
    if (!s) { s = { id: typeof x.id === 'string' && /^[a-z0-9_-]{1,40}$/i.test(x.id) ? x.id : 's' + Date.now().toString(36) + nuevos, nombre: x.nombre.slice(0, 60), tipo: x.tipo || 'Apps Script' }; scripts.push(s); nuevos++; }
    else actualizados++;
    if (typeof x.direccion === 'string' && /^https:\/\//.test(x.direccion.trim())) dirs[s.id] = x.direccion.trim();
  }
  guardarTodo(); pintarScripts();
  avisar('Importados: ' + actualizados + ' actualizados' + (nuevos ? ', ' + nuevos + ' nuevos' : ''));
});

// ---- Copia de seguridad completa: la conexión de todas las apps, cifrada con una clave del usuario ----
// Distinta de «Exportar» (que nunca lleva contraseñas): aquí van, pero solo cifradas (AES-GCM con clave derivada por PBKDF2).
// No lleva los datos de las apps (tareas, compra…): esos vuelven solos desde Drive al conectar cada app.
const COPIA_CLAVES = ['mis-apps-scripts', 'mis-apps-direcciones', 'mis-apps-claves', 'mm-cfg', 'mc-ajustes', 'mp-cfg', 'mt-url', 'mt-clave', 'habitos-sync', 'migym-sync'];
const b64 = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8)));
const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function claveCifrado(pass, sal) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
function reunirCopia() {
  const datos = {};
  COPIA_CLAVES.forEach((k) => { const v = localStorage.getItem(k); if (v != null) datos[k] = v; });
  const dia = leerJSON('midia-v1', null);
  if (dia && (dia.cfg || dia.name)) datos['midia-v1:cfg'] = JSON.stringify({ cfg: dia.cfg || null, name: dia.name || '' });
  return datos;
}
function pedirClave(nueva, texto) {
  return new Promise((ok) => {
    const d = $('dlgCopia');
    $('dlgCopiaTit').textContent = nueva ? 'Elige una clave para la copia' : 'Clave de la copia';
    $('dlgCopiaTxt').textContent = texto;
    $('copiaRepiteCaja').hidden = !nueva;
    $('copiaClave').value = $('copiaClave2').value = '';
    $('copiaClave').autocomplete = nueva ? 'new-password' : 'current-password';
    $('copiaError').textContent = '';
    let hecho = false;
    const fin = (v) => { if (hecho) return; hecho = true; d.close(); ok(v); };
    $('copiaCancelar').onclick = () => fin(null);
    d.oncancel = () => fin(null);
    $('formCopia').onsubmit = (e) => {
      e.preventDefault();
      const c = $('copiaClave').value;
      if (c.length < 6) { $('copiaError').textContent = 'Usa al menos 6 caracteres.'; return; }
      if (nueva && c !== $('copiaClave2').value) { $('copiaError').textContent = 'Las dos claves no coinciden.'; return; }
      fin(c);
    };
    d.showModal();
    $('copiaClave').focus();
  });
}
async function bajarArchivo(texto, nombre, titulo) {
  const blob = new Blob([texto], { type: 'application/json' });
  try {
    const f = new File([blob], nombre, { type: 'application/json' });
    if (MOVIL.matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: titulo }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}
$('copiaGuardar').addEventListener('click', async () => {
  const datos = reunirCopia();
  const n = Object.keys(datos).length;
  if (!n) { avisar('Aún no hay nada conectado que copiar'); return; }
  const pass = await pedirClave(true, 'La necesitarás para restaurarla. Si la olvidas, la copia no se puede abrir: apúntala en un sitio seguro.');
  if (!pass) return;
  try {
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await claveCifrado(pass, sal);
    const cif = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(datos)));
    const hoy = new Date().toISOString().slice(0, 10);
    const archivo = JSON.stringify({ app: 'Mis apps', tipo: 'copia-completa', version: 1, fecha: new Date().toISOString(), cifrado: 'AES-GCM/PBKDF2-SHA256/250000', sal: b64(sal), iv: b64(iv), datos: b64(cif) }, null, 2);
    if (await bajarArchivo(archivo, 'mis-apps-copia-' + hoy + '.json', 'Copia de Mis apps')) avisar('Copia guardada y cifrada');
  } catch (e) { avisar('No se ha podido crear la copia'); }
});
$('copiaRestaurar').addEventListener('click', () => $('archivoCopia').click());
$('archivoCopia').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  let c; try { c = JSON.parse(await f.text()); } catch (err) { c = null; }
  if (!c || c.tipo !== 'copia-completa' || !c.datos) { avisar('Ese archivo no es una copia completa de Mis apps'); return; }
  const pass = await pedirClave(false, 'Escribe la clave con la que guardaste esta copia. Se sustituirá la conexión de las apps en este dispositivo.');
  if (!pass) return;
  let datos;
  try {
    const k = await claveCifrado(pass, deB64(c.sal));
    datos = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(c.iv) }, k, deB64(c.datos))));
  } catch (err) { avisar('Clave incorrecta o copia dañada'); return; }
  let n = 0;
  for (const [k, v] of Object.entries(datos)) {
    if (k === 'midia-v1:cfg') {
      const x = JSON.parse(v), dia = leerJSON('midia-v1', null) || { name: '', tasks: [], bdays: [], events: [], lists: [] };
      if (x.cfg) dia.cfg = x.cfg;
      if (x.name && !dia.name) dia.name = x.name;
      guardar('midia-v1', JSON.stringify(dia)); n++;
    } else if (COPIA_CLAVES.includes(k) && typeof v === 'string') { guardar(k, v); n++; }
  }
  try { sessionStorage.setItem('mis-apps-aviso', 'Copia restaurada: ' + n + ' conexiones recuperadas'); } catch (err) {}
  location.reload();
});
try { const m = sessionStorage.getItem('mis-apps-aviso'); if (m) { sessionStorage.removeItem('mis-apps-aviso'); setTimeout(() => avisar(m), 400); } } catch (e) {}

function abrirCajon() {
  ultimoFoco = document.activeElement;
  pintarScripts();
  $('velo').hidden = $('cajon').hidden = false;
  $('btnScripts').setAttribute('aria-expanded', 'true');
  if (!MOVIL.matches) $('buscarScript').focus(); else $('cerrarCajon').focus();
}
function cerrarCajon(devolverFoco = true) {
  if ($('cajon').hidden) return;
  $('velo').hidden = $('cajon').hidden = true;
  $('btnScripts').setAttribute('aria-expanded', 'false');
  navActivo('nInicio');
  if (devolverFoco && ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
}
$('btnScripts').addEventListener('click', () => ($('cajon').hidden ? abrirCajon() : cerrarCajon()));
$('abrirScripts').addEventListener('click', abrirCajon);
$('cerrarCajon').addEventListener('click', () => cerrarCajon());
$('velo').addEventListener('click', () => { if (!$('hojaApps').hidden) cerrarHoja(); else cerrarCajon(); });

// ---- Menú inferior (móvil) ----
function navActivo(id) {
  ['nInicio', 'nApps', 'nScripts'].forEach((k) => $(k).classList.toggle('activo', k === id));
}
$('nInicio').addEventListener('click', () => { cerrarCajon(false); $('buscar').closest('.buscar').classList.remove('ver'); $('buscar').value = ''; pintarInicio(); navActivo('nInicio'); $('inicio').scrollTo({ top: 0, behavior: 'smooth' }); });
$('nApps').addEventListener('click', () => { cerrarCajon(false); navActivo('nApps'); abrirHoja(); });
$('nScripts').addEventListener('click', () => { abrirCajon(); navActivo('nScripts'); });

// ---- Teclado ----
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('hojaApps').hidden) { e.preventDefault(); cerrarHoja(); $('cambiarApp').focus(); return; }
  if (e.key === 'Escape' && !$('cajon').hidden) { e.preventDefault(); cerrarCajon(); return; }
  if (e.key === 'Tab' && !$('cajon').hidden) { // el foco no sale del panel lateral
    const f = [...$('cajon').querySelectorAll('button:not(:disabled),input')];
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    return;
  }
  const escribiendo = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (e.key === '/' && !escribiendo && !$('inicio').hidden && $('cajon').hidden) { e.preventDefault(); $('buscar').focus(); return; }
  atajosApps(e);
});
function atajosApps(e) {
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  const n = parseInt(e.code && e.code.startsWith('Digit') ? e.code.slice(5) : e.key, 10);
  if (n === 0) { e.preventDefault(); cerrarCajon(false); mostrarInicio(); }
  else if (n >= 1 && n <= 9 && APPS[n - 1]) { e.preventDefault(); abrir(APPS[n - 1].id); }
}

// ---- Arranque: #mi-app abre esa app; si no, el Inicio ----
const inicial = location.hash.slice(1);
if (APPS.some((a) => a.id === inicial && !a.ext)) abrir(inicial);
else {
  mostrarInicio();
  if (inicial === 'scripts' || inicial === 'direcciones') abrirCajon();
}
// Si cambia #… con el panel ya abierto (un enlace o un acceso directo), también se obedece
addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (APPS.some((a) => a.id === h && !a.ext)) { if (!actual || actual.id !== h) abrir(h); }
  else if (h === 'scripts' || h === 'direcciones') abrirCajon();
});
$('logo').title = '';
$('logo').dataset.version = VERSION;

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
