// Mapa del mundo: islas nevadas en un mar helado, unidas por caminos y puentes.
// El operador camina de un lugar a otro (flechas, joystick o tocando el mapa)
// y entra con Enter. Siempre se ve dónde está y qué caminos siguen cerrados.
import * as THREE from 'three';
import { Cine } from '../cine.js';
import { Nivel, Interfaz, Nieve, crearOperador, clonarModelo, texturaCanvas, texBrillo, brillo, ambienteNoche, $, limitar } from './base.js';

const ALTO = 1.6;              // altura de la roca de las islas
const SUELO = ALTO + 0.15;     // donde se camina (encima de la capa de nieve)
const FONDO = 3.2;             // alto del acantilado (llega bajo el agua)
const VELOCIDAD = 5;
const CENTRO = new THREE.Vector3(1.5, 0, -1);

function semilla(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// ---------- Islas ----------
const ISLAS = [
  { x: 1, z: 10.5, r: 8.4, roca: '#b87d50', s: 3 },       // pueblo y tu cabaña
  { x: -15, z: 3, r: 5.8, roca: '#a96f47', s: 7 },        // taller
  { x: -12, z: -12, r: 6.8, roca: '#977058', s: 11 },     // bosque
  { x: 7, z: -14, r: 6.8, roca: '#b08257', s: 17 },       // árbol gigante
  { x: 18, z: 1.5, r: 6.2, roca: '#5f5672', s: 23 },      // fortaleza
  { x: -3, z: -2.5, r: 2.6, roca: '#a96f47', s: 29 },     // islotes
  { x: -24, z: -5, r: 2.2, roca: '#977058', s: 31 },
  { x: 27, z: -10, r: 2.4, roca: '#5f5672', s: 37 },
  { x: 13, z: 13.5, r: 2.2, roca: '#b87d50', s: 41 },
  { x: -10, z: 17.5, r: 2.4, roca: '#a96f47', s: 43 },
];
ISLAS.forEach((isla) => {
  const r = semilla(isla.s * 7919);
  const a = r() * 6.28, b = r() * 6.28, c = r() * 6.28;
  isla.radio = (th) => isla.r * (1 + 0.08 * Math.sin(3 * th + a) + 0.05 * Math.sin(5 * th + b) + 0.03 * Math.sin(8 * th + c));
});
function islaEn(x, z, margen = 0) {
  for (const isla of ISLAS) {
    const dx = x - isla.x, dz = z - isla.z;
    if (Math.hypot(dx, dz) < isla.radio(Math.atan2(dz, dx)) - margen) return isla;
  }
  return null;
}

// ---------- Lugares y caminos ----------
const NODOS = [
  { id: 'pueblo', ir: 'pueblo', nombre: 'Pueblo Nevado', detalle: 'Nivel 1 · Encuentra la llave escondida y corre a tu cabaña antes de que te alcancen los lobos y la tormenta', x: 0.5, z: 8.6, color: 0x3a86ff },
  { id: 'casa', ir: 'casa', nombre: 'Tu cabaña', detalle: 'Tu refugio: dormir, calentarte junto al fuego y ver tu progreso', x: 3.6, z: 12.0, color: 0xff9a2e },
  { id: 'n0', nivel: 0, x: -14.4, z: 3.8 },
  { id: 'n1', nivel: 1, x: -11.4, z: -10.6 },
  { id: 'n2', nivel: 2, x: 6.4, z: -12.4 },
  { id: 'n3', nivel: 3, x: 17.2, z: 2.4 },
];
const ARISTAS = [['pueblo', 'casa', 0.5], ['pueblo', 'n0', -1.6], ['n0', 'n1', 1.4], ['n1', 'n2', -2.0], ['n2', 'n3', 1.6]];

// ---------- Capítulos de la historia (al volver al mapa después de ganar) ----------
const CAPITULOS = [
  { id: 'pueblo', listo: () => Progreso.tieneLlave('pueblo'), desde: 'pueblo', hacia: 'n0', textos: [
    '¡Encontraste la llave del pueblo y llegaste a salvo a tu cabaña!',
    'El candado del Taller de Juguetes se abrió. Los duendes piden ayuda: el Gruñón pasó por ahí y desordenó todos los regalos.',
  ] },
  { id: 'taller', listo: () => Progreso.tieneLlave('taller'), desde: 'n0', hacia: 'n1', textos: [
    'El Taller vuelve a brillar. Entre los juguetes apareció una carta muy vieja que nunca se entregó... firmada por un niño duende: el Gruñón.',
    'Ponte los patines, operador. El camino al bosque ya está abierto.',
  ] },
  { id: 'bosque', listo: () => Progreso.tieneLlave('bosque'), desde: 'n1', hacia: 'n2', textos: [
    'Cruzaste el bosque a toda velocidad, al ritmo de la música. A lo lejos brilla el Árbol Gigante.',
    'Dicen que desde su copa se ve la fortaleza... y a Papá Noel encerrado en una jaula.',
  ] },
  { id: 'arbol', listo: () => Progreso.tieneLlave('arbol'), desde: 'n2', hacia: 'n3', textos: [
    'Desde lo alto del Árbol Gigante lo viste: Papá Noel sigue atrapado en la fortaleza.',
    'Ya tienes todas las llaves. El puente a la Fortaleza del Gruñón está abierto: ¡es hora del rescate!',
  ] },
];

// ---------- Texturas (se crean una vez) ----------
const cache = {};
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }

function texRoca(color) {
  if (cache[color]) return cache[color];
  const [R, G, B] = hexRGB(color);
  const t = texturaCanvas(512, 256, (c, w, h) => {
    const r = semilla(5);
    // capas de roca (de arriba hacia abajo: el borde nevado arriba)
    let y = 0;
    while (y < h) {
      const alto = 8 + r() * 22, f = 0.78 + r() * 0.4;
      c.fillStyle = `rgb(${Math.min(255, R * f) | 0},${Math.min(255, G * f) | 0},${Math.min(255, B * f) | 0})`;
      c.fillRect(0, y, w, alto);
      c.fillStyle = 'rgba(40,22,10,0.35)'; c.fillRect(0, y, w, 2);
      c.fillStyle = 'rgba(255,240,220,0.12)'; c.fillRect(0, y + 2, w, 2);
      y += alto;
    }
    c.strokeStyle = 'rgba(35,20,10,0.35)'; c.lineWidth = 2;
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y0 = r() * h;
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x + (r() - 0.5) * 8, y0 + 10 + r() * 26); c.stroke();
    }
    // nieve que cuelga del borde
    c.fillStyle = '#f2f7ff';
    c.fillRect(0, 0, w, 10);
    for (let x = 0; x < w; x += 8 + r() * 12) {
      c.beginPath(); c.ellipse(x, 8, 4 + r() * 6, 8 + r() * 22, 0, 0, Math.PI * 2); c.fill();
    }
    // la parte bajo el agua, más oscura
    const g = c.createLinearGradient(0, h * 0.45, 0, h);
    g.addColorStop(0, 'rgba(8,40,70,0)'); g.addColorStop(0.08, 'rgba(8,40,70,0.55)'); g.addColorStop(1, 'rgba(4,18,40,0.92)');
    c.fillStyle = g; c.fillRect(0, h * 0.45, w, h * 0.55);
  });
  // u: el contorno de la isla · v: la altura del acantilado (0 = borde nevado)
  t.flipY = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.18, 1 / FONDO);
  t.offset.set(0, (FONDO - 1) / FONDO);
  t.anisotropy = 4;
  cache[color] = t;
  return t;
}

function texTroncos() {
  if (cache.troncos) return cache.troncos;
  cache.troncos = texturaCanvas(256, 256, (c, w, h) => {
    const n = 8, alto = h / n;
    for (let i = 0; i < n; i++) {
      const g = c.createLinearGradient(0, i * alto, 0, (i + 1) * alto);
      g.addColorStop(0, '#5a361d'); g.addColorStop(0.35, '#d9a36a'); g.addColorStop(0.7, '#b07842'); g.addColorStop(1, '#4a2a14');
      c.fillStyle = g; c.fillRect(0, i * alto, w, alto);
    }
  });
  return cache.troncos;
}

function texPiedra() {
  if (cache.piedra) return cache.piedra;
  const t = texturaCanvas(256, 256, (c, w, h) => {
    const r = semilla(77);
    c.fillStyle = '#3c3848'; c.fillRect(0, 0, w, h);
    const fila = 32;
    for (let y = 0; y < h; y += fila) {
      const desf = (y / fila) % 2 ? 24 : 0;
      for (let x = -desf; x < w; x += 48) {
        const v = 120 + r() * 50;
        c.fillStyle = `rgb(${v},${v - 6},${v + 14})`;
        c.fillRect(x + 2, y + 2, 44, fila - 4);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.piedra = t;
  return t;
}

function estrellaCanvas(c, cx, cy, R) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? R * 0.45 : R, a = -Math.PI / 2 + (i * Math.PI) / 5;
    c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  c.closePath();
}

// Cartel flotante con el nombre del lugar y sus estrellas
function etiqueta(nombre, { estrellas = null, sub = '', borde = '#f5c66b', apagado = false } = {}) {
  const t = texturaCanvas(512, 170, (c, w, h) => {
    const r = 34;
    c.beginPath(); c.moveTo(r + 8, 8); c.arcTo(w - 8, 8, w - 8, h - 8, r); c.arcTo(w - 8, h - 8, 8, h - 8, r); c.arcTo(8, h - 8, 8, 8, r); c.arcTo(8, 8, w - 8, 8, r); c.closePath();
    c.fillStyle = 'rgba(9,17,40,0.84)'; c.fill();
    c.lineWidth = 5; c.strokeStyle = borde; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 44px Montserrat, sans-serif';
    c.fillStyle = apagado ? '#9aa3b8' : '#ffffff';
    c.fillText(nombre, w / 2, 60, w - 50);
    if (estrellas !== null) {
      for (let i = 0; i < 3; i++) {
        estrellaCanvas(c, w / 2 + (i - 1) * 58, 120, 23);
        c.fillStyle = i < estrellas ? '#ffd23f' : 'rgba(255,255,255,0.2)'; c.fill();
      }
    } else {
      c.font = '600 28px Montserrat, sans-serif';
      c.fillStyle = apagado ? '#8d96aa' : '#ffe3a3';
      c.fillText(sub, w / 2, 118, w - 50);
    }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  s.scale.set(3.4, 3.4 * (170 / 512), 1);
  s.renderOrder = 10;
  s.userData.texPropia = true;
  return s;
}

const ESTRELLA_SVG = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor"/></svg>';

export class MapaMundo extends Nivel {
  constructor(ctx, indice, alTerminar) {
    super(ctx, indice, alTerminar);
    this.esMundo = true;
    this.jugando = true;
    this.teclas = {};
    this.animados = [];
    this.tocables = [];
    this.carteles = [];
    this.arboles = [];
    this.ocupados = [];
    this.ruta = [];
    this.tramo = null;
    this.pasoT = 0;
    this.avisoT = 0;
    this.camara.far = 400;
    this.camara.updateProjectionMatrix();

    this.nodos = NODOS.map((n) => {
      const nodo = { ...n, vecinos: [] };
      if (n.nivel !== undefined) { nodo.nombre = NIVELES[n.nivel].nombre; nodo.detalle = n.nivel === 1 ? 'Patina al ritmo: esquiva, salta y agáchate' : NIVELES[n.nivel].mecanica; nodo.ir = n.nivel; }
      nodo.estado = this.estadoDe(nodo);
      return nodo;
    });
    this.porId = Object.fromEntries(this.nodos.map((n) => [n.id, n]));

    // ambiente
    this.luna = ambienteNoche(this.escena, { niebla: 0x1b2a4e, densidad: 0.0065, sombra: 34 });
    this.luna.shadow.mapSize.set(ctx.esTactil ? 1024 : 2048, ctx.esTactil ? 1024 : 2048);
    this.luna.position.set(-16, 34, 14);
    this.luna.target.position.copy(CENTRO);
    this.luna.intensity = 2.0;

    this.construirMar();
    this.construirIslas();
    this.construirCaminos();
    this.construirLugares();
    this.decorar();
    this.nieve = new Nieve(this.escena, 900, 28, 22);

    // el operador
    const primera = !Progreso.datos.nodoMundo;
    const guardado = this.porId[Progreso.datos.nodoMundo];
    this.actual = guardado && guardado.estado !== 'cerrado' ? guardado : this.porId.pueblo;
    this.op = crearOperador(ctx);
    this.op.modelo.scale.setScalar(1.3);
    this.op.modelo.position.set(this.actual.x, SUELO, this.actual.z);
    this.rotMeta = 0;
    this.escena.add(this.op.modelo);
    this.op.animar('idle');
    const oro = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa500, emissiveIntensity: 1.1 });
    this.flecha = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 4), oro);
    this.flecha.rotation.x = Math.PI;
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 36), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.anillo.rotation.x = -Math.PI / 2;
    this.escena.add(this.flecha, this.anillo);

    // cámara: empieza viendo todo el mapa y baja hasta el operador
    this.zoom = 2.7; this.zoomMeta = 2.7; this.intro = 1.4;
    this.camMira = CENTRO.clone();
    this.camara.position.set(CENTRO.x, 15 * 2.7, CENTRO.z + 12 * 2.7);
    this.camara.lookAt(this.camMira);

    // controles
    this.escuchar(window, 'keydown', (e) => {
      this.teclas[e.code] = true;
      if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); this.entrar(); }
      if (e.code === 'KeyZ') this.zoomMeta = this.zoomMeta > 1.6 ? 1 : 2.7;
    });
    this.escuchar(window, 'keyup', (e) => { this.teclas[e.code] = false; });
    this.escuchar(window, 'wheel', (e) => { this.zoomMeta = limitar(this.zoomMeta * (e.deltaY > 0 ? 1.12 : 0.89), 0.6, 2.9); }, { passive: true });
    this.escuchar(ctx.lienzo, 'pointerdown', (e) => this.tocar(e));
    this.escuchar($('btnMundoEntrar'), 'click', () => this.entrar());
    this.quitarAccion = ctx.alAccion(() => this.entrar());

    Interfaz.mostrar({ vidas: 0, llave: false });
    Interfaz.texto('Mapa del Polo Norte', `Estrellas ${Progreso.totalEstrellas() + Progreso.estrellas('pueblo')} / ${(NIVELES.length + 1) * 3}`);
    Interfaz.aviso(ctx.esTactil ? 'Joystick o toca un lugar para caminar' : 'Flechas para caminar · Enter para entrar · Z: ver todo el mapa');
    $('btnSalirNivel').classList.add('oculto');
    this.llegar(this.actual, true);
    const vistosCap = Progreso.datos.capitulos || (Progreso.datos.capitulos = []);
    const pendientes = CAPITULOS.filter((cap) => cap.listo() && !vistosCap.includes(cap.id));
    pendientes.forEach((cap) => vistosCap.push(cap.id));
    Progreso.guardar();
    if (pendientes.length) { this.contarCapitulo(pendientes[pendientes.length - 1]); return; }
    if (primera) ctx.Radio.mostrar('Este es el mapa del Polo Norte. Empieza por el Pueblo Nevado: camina con las flechas y presiona Enter para entrar. Los candados se abren con las llaves que encuentres en cada juego.', 7500);
  }

  // La cámara viaja del lugar ganado al siguiente mientras se cuenta la historia
  contarCapitulo(cap) {
    const desde = this.porId[cap.desde], hacia = this.porId[cap.hacia];
    if (hacia.candado && hacia.candado.userData.abrir !== undefined) hacia.candado.userData.abrir = Infinity;
    this.jugando = false;
    this.enCine = true;
    this.intro = 0; this.zoom = this.zoomMeta = 1;
    this.panel(null);
    $('hudNivel').classList.add('oculto');
    const foco = new THREE.Vector3();
    Cine.reproducir([
      {
        texto: cap.textos[0],
        actualizar: (dt, k) => {
          const a = -0.5 + k * 0.7;
          this.camara.position.set(desde.x + Math.sin(a) * 9, SUELO + 6 - k, desde.z + Math.cos(a) * 9);
          this.camara.lookAt(desde.x, SUELO + 1, desde.z);
        },
      },
      {
        texto: cap.textos[1],
        inicio: () => { if (hacia.candado && hacia.candado.userData.abrir !== undefined) hacia.candado.userData.abrir = 1.4; },
        actualizar: (dt, k) => {
          const e = Cine.facil(Math.min(1, k * 1.6));
          foco.set(desde.x + (hacia.x - desde.x) * e, SUELO, desde.z + (hacia.z - desde.z) * e);
          this.camara.position.set(foco.x + Math.sin(k) * 2, foco.y + 9 - 3 * e, foco.z + 10 - 3 * e);
          this.camara.lookAt(foco.x, foco.y + 1, foco.z);
          this.camMira.set(foco.x, foco.y, foco.z);
        },
      },
    ], () => {
      this.enCine = false;
      this.jugando = true;
      $('hudNivel').classList.remove('oculto');
      this.panel(this.actual);
    });
  }

  estrellasDe(n) {
    if (n.id === 'pueblo') return Progreso.estrellas('pueblo');
    return n.nivel !== undefined ? Progreso.estrellas(NIVELES[n.nivel].id) : null;
  }

  estadoDe(n) {
    if (n.id === 'pueblo') return Progreso.estrellas('pueblo') > 0 ? 'hecho' : 'abierto';
    if (n.nivel === undefined) return 'libre';
    if (!Progreso.desbloqueado(n.nivel)) return 'cerrado';
    return Progreso.estrellas(NIVELES[n.nivel].id) > 0 ? 'hecho' : 'abierto';
  }

  // ---------- Construcción ----------
  construirMar() {
    const tex = texturaCanvas(256, 256, (c, w, h) => {
      c.fillStyle = '#2a7fb0'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1); }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(24, 24);
    const agua = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: tex, color: 0xa8d8ff, roughness: 0.2, metalness: 0.15, emissive: 0x0b3a5e, emissiveIntensity: 0.7 }));
    agua.rotation.x = -Math.PI / 2;
    agua.receiveShadow = true;
    const texOlas = texturaCanvas(256, 256, (c, w, h) => {
      c.strokeStyle = 'rgba(220,245,255,0.6)'; c.lineWidth = 2.5; c.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const x = 10 + Math.random() * (w - 60), y = 10 + Math.random() * (h - 20), l = 14 + Math.random() * 22;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 5, x + l, y); c.stroke();
      }
    });
    texOlas.wrapS = texOlas.wrapT = THREE.RepeatWrapping; texOlas.repeat.set(20, 20);
    const olas = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshBasicMaterial({ map: texOlas, transparent: true, opacity: 0.45, depthWrite: false }));
    olas.rotation.x = -Math.PI / 2;
    olas.position.y = 0.03;
    this.escena.add(agua, olas);
    this.animados.push((dt) => {
      tex.offset.x += dt * 0.004; tex.offset.y += dt * 0.002;
      texOlas.offset.x -= dt * 0.012; texOlas.offset.y += dt * 0.007;
    });
  }

  construirIslas() {
    const nieve = new THREE.MeshStandardMaterial({ color: 0xf2f7ff, roughness: 0.85 });
    ISLAS.forEach((isla) => {
      const forma = (extra) => {
        const s = new THREE.Shape();
        for (let k = 0; k < 80; k++) {
          const th = (k / 80) * Math.PI * 2, R = isla.radio(th) + extra;
          const px = isla.x + Math.cos(th) * R, pz = isla.z + Math.sin(th) * R;
          if (k === 0) s.moveTo(px, -pz); else s.lineTo(px, -pz);
        }
        s.closePath();
        return s;
      };
      // acantilado de roca
      const roca = new THREE.Mesh(new THREE.ExtrudeGeometry(forma(0), { depth: FONDO, bevelEnabled: false }),
        [nieve, new THREE.MeshStandardMaterial({ map: texRoca(isla.roca), roughness: 0.95 })]);
      roca.rotation.x = -Math.PI / 2;
      roca.position.y = ALTO - FONDO;
      roca.castShadow = true; roca.receiveShadow = true;
      // capa de nieve redondeada encima
      const capa = new THREE.Mesh(new THREE.ExtrudeGeometry(forma(0.02), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.18, bevelSegments: 3, curveSegments: 4 }), nieve);
      capa.rotation.x = -Math.PI / 2;
      capa.position.y = ALTO - 0.15;
      capa.receiveShadow = true; capa.castShadow = true;
      // espuma alrededor
      const espuma = new THREE.Mesh(new THREE.ShapeGeometry(forma(0.75)), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.3, depthWrite: false }));
      espuma.rotation.x = -Math.PI / 2;
      espuma.position.y = 0.06;
      this.escena.add(roca, capa, espuma);
      this.animados.push((dt, t) => { espuma.material.opacity = 0.24 + Math.sin(t * 1.4 + isla.s) * 0.1; });
    });
  }

  construirCaminos() {
    this.aristas = ARISTAS.map(([a, b, curva]) => {
      const A = this.porId[a], B = this.porId[b];
      const pa = new THREE.Vector3(A.x, SUELO, A.z), pb = new THREE.Vector3(B.x, SUELO, B.z);
      const d = pb.clone().sub(pa);
      const perp = new THREE.Vector3(-d.z, 0, d.x).normalize();
      const m = pa.clone().add(pb).multiplyScalar(0.5).addScaledVector(perp, curva);
      const c = new THREE.CatmullRomCurve3([pa, m, pb]);
      const ar = { a: A, b: B, curva: c, largo: c.getLength(), abierta: A.estado !== 'cerrado' && B.estado !== 'cerrado' };
      A.vecinos.push({ nodo: B, arista: ar, inv: false });
      B.vecinos.push({ nodo: A, arista: ar, inv: true });
      return ar;
    });

    this.muestras = [];
    const dorados = [], grises = [], tablas = [];
    const cerca = (p, n) => Math.hypot(p.x - n.x, p.z - n.z) < 1.05;
    for (const ar of this.aristas) {
      const n = Math.ceil(ar.largo / 0.34);
      for (let i = 0; i <= n; i++) {
        const u = i / n, p = ar.curva.getPointAt(u), tg = ar.curva.getTangentAt(u);
        this.muestras.push(p);
        if (cerca(p, ar.a) || cerca(p, ar.b)) continue;
        if (islaEn(p.x, p.z, 0.15)) { if (i % 2 === 0) (ar.abierta ? dorados : grises).push(p); } else tablas.push({ p, ang: Math.atan2(tg.x, tg.z), i });
      }
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), uno = new THREE.Vector3(1, 1, 1);
    const instancias = (geo, mat, lista, fn) => {
      if (!lista.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, lista.length);
      lista.forEach((it, k) => { fn(it, k); im.setMatrixAt(k, m4); });
      im.castShadow = true; im.receiveShadow = true;
      this.escena.add(im);
      return im;
    };
    // piedritas del camino
    const geoPiedra = new THREE.CylinderGeometry(0.14, 0.16, 0.05, 10);
    const ponerPiedra = (p) => { m4.compose(new THREE.Vector3(p.x, SUELO + 0.01, p.z), q.identity(), uno); };
    instancias(geoPiedra, new THREE.MeshStandardMaterial({ color: 0xe8b84d, emissive: 0x7a4a00, emissiveIntensity: 0.55, roughness: 0.5 }), dorados, ponerPiedra);
    instancias(geoPiedra, new THREE.MeshStandardMaterial({ color: 0x7d8597, roughness: 0.8 }), grises, ponerPiedra);
    // puentes de madera
    const madera = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.85 });
    const tabla = instancias(new THREE.BoxGeometry(1.3, 0.1, 0.28), madera, tablas, (t) => {
      q.setFromEuler(e.set(0, t.ang, (t.i % 3 - 1) * 0.02));
      m4.compose(new THREE.Vector3(t.p.x, SUELO - 0.05, t.p.z), q, uno);
    });
    if (tabla) {
      const col = new THREE.Color();
      tablas.forEach((t, k) => tabla.setColorAt(k, col.setHSL(0.07, 0.45, 0.28 + ((t.i * 37) % 10) / 70)));
    }
    const postes = [], pilares = [];
    tablas.forEach((t) => {
      if (t.i % 4) return;
      const px = Math.cos(t.ang), pz = -Math.sin(t.ang);
      [-1, 1].forEach((s) => {
        postes.push({ x: t.p.x + px * 0.68 * s, z: t.p.z + pz * 0.68 * s, luz: t.i % 8 === 0 && s === 1 });
        pilares.push({ x: t.p.x + px * 0.5 * s, z: t.p.z + pz * 0.5 * s });
      });
    });
    instancias(new THREE.CylinderGeometry(0.05, 0.06, 0.75, 6), madera, postes, (p) => m4.compose(new THREE.Vector3(p.x, SUELO + 0.27, p.z), q.identity(), uno));
    instancias(new THREE.CylinderGeometry(0.1, 0.12, SUELO + 0.6, 6), new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.9 }), pilares, (p) => m4.compose(new THREE.Vector3(p.x, (SUELO - 0.6) / 2, p.z), q.identity(), uno));
    postes.filter((p) => p.luz).forEach((p) => {
      const b = brillo(0xffc870, 0.9);
      b.position.set(p.x, SUELO + 0.72, p.z);
      this.escena.add(b);
    });
  }

  // Casita de troncos con techo nevado. Mira hacia el punto (mx, mz).
  casita(x, z, { ancho = 2, fondo = 1.8, alto = 1.3, pared = 0xd0a070, techo = 0x8b1e2d } = {}, mx, mz) {
    const g = new THREE.Group();
    const matPared = new THREE.MeshStandardMaterial({ map: texTroncos(), color: pared, roughness: 0.85 });
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), matPared);
    cuerpo.position.y = alto / 2;
    g.add(cuerpo);
    // frontones (triángulos) y techo a dos aguas
    const h = fondo * 0.42;
    const tri = new THREE.Shape([new THREE.Vector2(-fondo / 2, 0), new THREE.Vector2(fondo / 2, 0), new THREE.Vector2(0, h)]);
    const fronton = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: ancho, bevelEnabled: false }), matPared);
    fronton.rotation.y = Math.PI / 2;
    fronton.position.set(-ancho / 2, alto, 0);
    g.add(fronton);
    const ang = Math.atan2(h, fondo / 2), largo = Math.hypot(fondo / 2, h) + 0.3;
    const matTecho = new THREE.MeshStandardMaterial({ color: techo, roughness: 0.7 });
    const matNieve = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.8 });
    [-1, 1].forEach((s) => {
      const placa = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.36, 0.12, largo), matTecho);
      placa.rotation.x = ang * s;
      const cz = s * (fondo / 4 + 0.15 * Math.cos(ang)), cy = alto + h / 2 + 0.06 - 0.15 * Math.sin(ang);
      placa.position.set(0, cy, cz);
      const capa = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.3, 0.1, largo - 0.12), matNieve);
      capa.rotation.x = ang * s;
      capa.position.set(0, cy + Math.cos(ang) * 0.1, cz + s * Math.sin(ang) * 0.1);
      g.add(placa, capa);
    });
    const chimenea = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.75, 0.3), new THREE.MeshStandardMaterial({ color: 0x7c3b2a, roughness: 0.9 }));
    chimenea.position.set(ancho * 0.28, alto + h * 0.75, -fondo * 0.22);
    g.add(chimenea);
    const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.74, 0.06), new THREE.MeshStandardMaterial({ color: 0x3d2414, roughness: 0.8 }));
    puerta.position.set(0, 0.37, fondo / 2 + 0.02);
    g.add(puerta);
    const luz = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb347, emissiveIntensity: 1.8 });
    [-1, 1].forEach((s) => {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.05), luz);
      v.position.set(s * ancho * 0.3, alto * 0.58, fondo / 2 + 0.02);
      const v2 = v.clone();
      v2.rotation.y = Math.PI / 2;
      v2.position.set(s * (ancho / 2 + 0.02), alto * 0.58, 0);
      g.add(v, v2);
    });
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.position.set(x, SUELO - 0.02, z);
    g.rotation.y = Math.atan2(mx - x, mz - z);
    this.escena.add(g);
    this.ocupados.push({ x, z, r: Math.max(ancho, fondo) * 0.75 + 0.5 });
    g.userData.chimenea = new THREE.Vector3(ancho * 0.28, alto + h * 0.75 + 0.4, -fondo * 0.22);
    return g;
  }

  modelo(clave, x, z, escala, rot = 0) {
    const o = clonarModelo(this.ctx, clave, escala);
    o.position.set(x, SUELO - 0.02, z);
    o.rotation.y = rot;
    this.escena.add(o);
    return o;
  }

  castillo(x, z, mx, mz) {
    const g = new THREE.Group();
    const tp = texPiedra();
    const piedra = new THREE.MeshStandardMaterial({ map: tp, color: 0xb0a8c4, roughness: 0.9 });
    const techo = new THREE.MeshStandardMaterial({ color: 0x4a2a66, roughness: 0.55 });
    const luz = new THREE.MeshStandardMaterial({ color: 0xe0a8ff, emissive: 0xb15cff, emissiveIntensity: 2.4 });
    // muralla con puerta
    const muro = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.6), piedra);
    muro.position.y = 0.75;
    g.add(muro);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), piedra);
      b.position.set(-1.2 + i * 0.4, 1.63, 0.7);
      g.add(b);
    }
    const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 0.08), new THREE.MeshStandardMaterial({ color: 0x1a1024, roughness: 0.8 }));
    puerta.position.set(0, 0.47, 0.81);
    g.add(puerta);
    // torre central alta
    const central = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 4.2, 14), piedra);
    central.position.set(0, 2.1, -0.3);
    const cono = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.5, 14), techo);
    cono.position.set(0, 4.95, -0.3);
    g.add(central, cono);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.06), luz);
    v.position.set(0, 3.2, 0.52);
    g.add(v);
    // torres de los lados
    [-1, 1].forEach((s) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 2.7, 12), piedra);
      t.position.set(s * 1.35, 1.35, 0.55);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.1, 12), techo);
      c.position.set(s * 1.35, 3.25, 0.55);
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.06), luz);
      w.position.set(s * 1.35, 1.9, 1.07);
      g.add(t, c, w);
    });
    [[0, 3.2, 0.62], [-1.35, 1.9, 1.15], [1.35, 1.9, 1.15]].forEach(([px, py, pz]) => {
      const b = brillo(0xb15cff, 1.1);
      b.position.set(px, py, pz);
      g.add(b);
    });
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.position.set(x, SUELO - 0.02, z);
    g.rotation.y = Math.atan2(mx - x, mz - z);
    this.escena.add(g);
    this.ocupados.push({ x, z, r: 2.3 });
    // nube de tormenta del Gruñón
    const nube = new THREE.Group();
    const matNube = new THREE.MeshStandardMaterial({ color: 0x2c2440, roughness: 1, transparent: true, opacity: 0.88 });
    [[0, 0, 0, 1.1], [1.0, -0.1, 0.2, 0.8], [-1.0, -0.05, -0.1, 0.85], [0.4, 0.35, -0.4, 0.75], [-0.4, 0.3, 0.45, 0.7]].forEach(([a, b, c, r]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), matNube);
      s.position.set(a, b, c);
      nube.add(s);
    });
    nube.position.set(x, SUELO + 6.6, z - 0.3);
    const rayo = brillo(0xc58bff, 5);
    rayo.position.set(x, SUELO + 6.2, z);
    rayo.material.opacity = 0;
    this.escena.add(nube, rayo);
    let proximo = 2;
    this.animados.push((dt, t) => {
      nube.rotation.y += dt * 0.15;
      nube.position.y = SUELO + 6.6 + Math.sin(t * 0.8) * 0.15;
      proximo -= dt;
      if (proximo <= 0) { proximo = 2.5 + Math.random() * 3.5; rayo.material.opacity = 1; }
      rayo.material.opacity = Math.max(0, rayo.material.opacity - dt * 3.2);
    });
  }

  construirLugares() {
    const geoDisco = new THREE.CylinderGeometry(0.8, 0.9, 0.14, 36);
    const vistos = Progreso.datos.mundoVistos || (Progreso.datos.mundoVistos = []);
    for (const n of this.nodos) {
      const col = n.estado === 'cerrado' ? 0x6c7383 : n.estado === 'hecho' ? 0xffc83d : (n.color ?? 0xe63946);
      const disco = new THREE.Mesh(geoDisco, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: n.estado === 'cerrado' ? 0.05 : 0.4, roughness: 0.4, metalness: 0.2 }));
      disco.position.set(n.x, SUELO + 0.04, n.z);
      disco.receiveShadow = true;
      this.escena.add(disco);
      if (n.estado !== 'cerrado') {
        const aro = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.14, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        aro.rotation.x = -Math.PI / 2;
        aro.position.set(n.x, SUELO + 0.08, n.z);
        this.escena.add(aro);
        const fase = n.x;
        this.animados.push((dt, t) => { const k = 1 + ((t * 0.7 + fase) % 1) * 0.35; aro.scale.set(k, k, 1); aro.material.opacity = 0.6 * (1 - ((t * 0.7 + fase) % 1)); });
      }
      const toque = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      toque.position.set(n.x, SUELO + 1, n.z);
      toque.userData.nodo = n;
      this.escena.add(toque);
      this.tocables.push(toque);

      // edificio de cada lugar y altura del cartel
      let lx = n.x, lz = n.z, ly = 3.4;
      if (n.id === 'pueblo') {
        this.casita(n.x + 1.6, n.z - 3.0, { ancho: 2.2, fondo: 1.8, alto: 1.3, pared: 0xd89a68, techo: 0x8b1e2d }, n.x, n.z);
        this.casita(n.x + 4.3, n.z - 0.9, { ancho: 1.8, fondo: 1.6, alto: 1.15, pared: 0xc08050, techo: 0x1f5a3a }, n.x, n.z);
        const arbol = this.modelo('arbolDecorado', n.x - 1.6, n.z - 2.7, 1.7);
        this.ocupados.push({ x: n.x - 1.6, z: n.z - 2.7, r: 1.3 });
        this.estrellaArriba(arbol, 0.9);
        this.modelo('muneco', n.x - 2.6, n.z + 2.0, 1.4, 0.4);
        this.ocupados.push({ x: n.x - 2.6, z: n.z + 2.0, r: 0.8 });
        this.modelo('farol', n.x + 1.1, n.z - 0.9, 1.3);
        lx = n.x + 1.6; lz = n.z - 3.0; ly = 3.6;
      } else if (n.id === 'casa') {
        const c = this.casita(n.x + 1.6, n.z + 1.9, { ancho: 2.0, fondo: 1.8, alto: 1.3, pared: 0xe0a46c, techo: 0xb02a30 }, n.x, n.z);
        this.humo(c);
        this.modelo('farol', n.x - 0.9, n.z + 0.9, 1.2);
        lx = n.x + 1.6; lz = n.z + 1.9; ly = 3.5;
      } else if (n.nivel === 0) {
        const c = this.casita(n.x - 2.6, n.z + 0.4, { ancho: 3.0, fondo: 2.4, alto: 1.7, pared: 0xe07a6a, techo: 0x235c3c }, n.x, n.z);
        [-1, 1].forEach((s) => {
          const b = clonarModelo(this.ctx, 'baston', 1.8);
          b.position.set(s * 1.75, 0, 1.4);
          c.add(b);
        });
        const r1 = clonarModelo(this.ctx, 'regaloA', 1.3); r1.position.set(1.0, 0, 1.7); c.add(r1);
        const r2 = clonarModelo(this.ctx, 'regaloB', 1.2); r2.position.set(-1.1, 0, 1.8); c.add(r2);
        this.humo(c);
        lx = n.x - 2.6; lz = n.z + 0.4; ly = 4.3;
      } else if (n.nivel === 1) {
        this.casita(n.x - 2.0, n.z - 2.0, { ancho: 1.9, fondo: 1.6, alto: 1.15, pared: 0x9a6640, techo: 0x2b4a2f }, n.x, n.z);
        lx = n.x - 2.0; lz = n.z - 2.0; ly = 3.6;
      } else if (n.nivel === 2) {
        const arbol = this.modelo('arbolDecorado', n.x + 0.4, n.z - 2.8, 3.6);
        this.ocupados.push({ x: n.x + 0.4, z: n.z - 2.8, r: 2.4 });
        const alto = this.estrellaArriba(arbol, 1.8);
        lx = n.x + 0.4; lz = n.z - 2.8; ly = alto - SUELO + 1.3;
      } else if (n.nivel === 3) {
        this.castillo(n.x + 2.4, n.z + 0.8, n.x, n.z);
        lx = n.x + 2.4; lz = n.z + 0.8; ly = 8.2;
      }

      // cartel con el nombre
      const est = this.estrellasDe(n);
      const cartel = etiqueta(n.nombre, n.estado === 'cerrado'
        ? { sub: 'Cerrado: falta una llave', borde: '#6c7383', apagado: true }
        : est !== null ? { estrellas: est, borde: n.estado === 'hecho' ? '#ffd23f' : '#e63946' } : { sub: 'Tu refugio', borde: '#ff9a2e' });
      cartel.position.set(lx, SUELO + ly, lz);
      this.carteles.push(cartel);
      this.escena.add(cartel);

      // bandera dorada en los niveles superados
      if (n.estado === 'hecho') {
        const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0xdedede, metalness: 0.6, roughness: 0.3 }));
        asta.position.set(n.x + 0.72, SUELO + 0.75, n.z - 0.5);
        const tela = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.62, -0.18), new THREE.Vector2(0, -0.36)])),
          new THREE.MeshStandardMaterial({ color: 0xffc83d, emissive: 0x8a5a00, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
        tela.position.set(n.x + 0.72, SUELO + 1.48, n.z - 0.5);
        this.escena.add(asta, tela);
        this.animados.push((dt, t) => { tela.rotation.y = Math.sin(t * 3 + n.x) * 0.35; });
      }

      // candado en los lugares cerrados (y en los recién abiertos, que se abre)
      const nuevo = n.estado !== 'cerrado' && n.nivel >= 0 && !vistos.includes(n.nivel);
      if (n.estado === 'cerrado' || nuevo) {
        n.candado = this.crearCandado();
        n.candado.position.set(n.x, SUELO + 1.3, n.z);
        this.escena.add(n.candado);
        if (nuevo) { n.candado.userData.abrir = 1.6; vistos.push(n.nivel); }
      }
    }
    Progreso.guardar();
  }

  crearCandado() {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced8, metalness: 0.85, roughness: 0.3 });
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.24), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.8, roughness: 0.3, emissive: 0x3a2800 }));
    const arco = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 10, 20, Math.PI), metal);
    arco.position.y = 0.23;
    const ojo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
    ojo.rotation.x = Math.PI / 2;
    ojo.position.set(0, -0.02, 0.13);
    g.add(cuerpo, arco, ojo);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.userData.arco = arco;
    return g;
  }

  estrellaArriba(obj, escala) {
    obj.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(obj);
    const b = brillo(0xffd23f, escala);
    b.position.set((caja.min.x + caja.max.x) / 2, caja.max.y, (caja.min.z + caja.max.z) / 2);
    this.escena.add(b);
    const fase = obj.position.x;
    this.animados.push((dt, t) => { b.scale.setScalar(escala * (1 + Math.sin(t * 2.4 + fase) * 0.15)); });
    return caja.max.y;
  }

  humo(casa) {
    casa.updateMatrixWorld(true);
    const base = casa.localToWorld(casa.userData.chimenea.clone());
    const bocanadas = [0, 1, 2, 3].map((i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrillo, color: 0xb8c2d6, transparent: true, depthWrite: false, opacity: 0.4 }));
      s.userData.fase = i / 4;
      this.escena.add(s);
      return s;
    });
    this.animados.push((dt, t) => {
      bocanadas.forEach((s) => {
        const k = (t * 0.35 + s.userData.fase) % 1;
        s.position.set(base.x + k * 0.6, base.y + k * 1.8, base.z + Math.sin(k * 5) * 0.15);
        s.scale.setScalar(0.4 + k * 0.9);
        s.material.opacity = 0.45 * (1 - k);
      });
    });
  }

  decorar() {
    const r = semilla(2024);
    const ocupado = (x, z) => this.muestras.some((p) => Math.hypot(p.x - x, p.z - z) < 1.0)
      || this.nodos.some((n) => Math.hypot(n.x - x, n.z - z) < 1.7)
      || this.ocupados.some((o) => Math.hypot(o.x - x, o.z - z) < o.r);
    const plantar = (isla, n, claves = ['arbolA', 'arbolB', 'arbolC'], esc = [1.0, 1.6]) => {
      for (let i = 0, k = 0; i < n * 15 && k < n; i++) {
        const th = r() * Math.PI * 2, d = Math.sqrt(r()) * isla.r;
        const x = isla.x + Math.cos(th) * d, z = isla.z + Math.sin(th) * d;
        if (!islaEn(x, z, 0.7) || ocupado(x, z)) continue;
        const o = this.modelo(claves[Math.floor(r() * claves.length)], x, z, esc[0] + r() * (esc[1] - esc[0]), r() * 6.28);
        if (!claves[0].startsWith('roca')) this.arboles.push(o);
        this.ocupados.push({ x, z, r: 0.75 });
        k++;
      }
    };
    plantar(ISLAS[0], 9);
    plantar(ISLAS[1], 6);
    plantar(ISLAS[2], 26, ['arbolA', 'arbolB', 'arbolC', 'arbol'], [1.1, 1.8]);
    plantar(ISLAS[3], 11);
    plantar(ISLAS[4], 7, ['rocaG', 'rocaM'], [1.0, 1.8]);
    plantar(ISLAS[4], 3, ['arbol'], [1.2, 1.6]);
    // islotes
    this.modelo('muneco', -3, -2.4, 1.6, 0.5);
    this.ocupados.push({ x: -3, z: -2.4, r: 0.9 });
    plantar(ISLAS[5], 3);
    plantar(ISLAS[6], 3);
    plantar(ISLAS[7], 3, ['rocaG', 'rocaM'], [0.9, 1.5]);
    this.modelo('trineo', 12.6, 13.6, 1.5, 0.6);
    this.modelo('reno', 13.7, 12.9, 1.5, 0.7);
    plantar(ISLAS[9], 3);
    this.modelo('regaloC', -9.4, 17.8, 1.4, 0.3);

    // hielo flotante
    const geo = new THREE.CylinderGeometry(1, 1.08, 0.2, 7);
    const mat = new THREE.MeshStandardMaterial({ color: 0xe2f2ff, roughness: 0.5 });
    const hielos = [];
    for (let i = 0; i < 400 && hielos.length < 42; i++) {
      const x = (r() - 0.5) * 76, z = (r() - 0.5) * 60;
      if (islaEn(x, z, -2.4) || this.muestras.some((p) => Math.hypot(p.x - x, p.z - z) < 2.2)) continue;
      const m = new THREE.Mesh(geo, mat);
      const tam = 0.3 + r() * 0.9;
      m.scale.set(tam, 1, tam * (0.6 + r() * 0.5));
      m.rotation.y = r() * 6.28;
      m.position.set(x, 0.04, z);
      m.receiveShadow = true;
      m.userData.fase = r() * 6.28;
      this.escena.add(m);
      hielos.push(m);
    }
    this.animados.push((dt, t) => this.arboles.forEach((a) => {
      a.rotation.z = Math.sin(t * 1.4 + a.position.x * 0.7) * 0.035;
      a.rotation.x = Math.sin(t * 1.1 + a.position.z * 0.6) * 0.025;
    }));
    this.animados.push((dt, t) => hielos.forEach((m) => { m.position.y = 0.04 + Math.sin(t * 1.3 + m.userData.fase) * 0.035; m.rotation.y += dt * 0.02; }));
  }

  // ---------- Movimiento ----------
  leerDireccion() {
    const k = this.teclas;
    let dx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    let dz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    const j = this.ctx.eje();
    if (Math.hypot(j.x, j.z) > 0.35) { dx = j.x; dz = j.z; }
    const l = Math.hypot(dx, dz);
    return l > 0.01 ? { x: dx / l, z: dz / l } : null;
  }

  salidaDe(v) {
    const tg = v.arista.curva.getTangentAt(v.inv ? 1 : 0);
    const s = v.inv ? -1 : 1, l = Math.hypot(tg.x, tg.z);
    return { x: (tg.x * s) / l, z: (tg.z * s) / l };
  }

  intentarMover(dir) {
    let mejor = null, pm = 0.45;
    for (const v of this.actual.vecinos) {
      const s = this.salidaDe(v);
      const p = s.x * dir.x + s.z * dir.z;
      if (p > pm) { pm = p; mejor = v; }
    }
    if (!mejor) return;
    if (mejor.nodo.estado === 'cerrado') { this.avisarCerrado(mejor.nodo); return; }
    this.ruta = [mejor];
    this.siguienteTramo();
  }

  avisarCerrado(n) {
    if (this.avisoT > 0) return;
    this.avisoT = 1.5;
    this.ctx.sonar('error');
    if (n.candado) n.candado.userData.sacudir = 0.5;
    this.ctx.Radio.mostrar(`${n.nombre} está cerrado. Encuentra la llave escondida en ${n.nivel === 0 ? 'el Pueblo Nevado' : NIVELES[n.nivel - 1].nombre} para abrir el camino.`, 4200);
  }

  buscarRuta(meta) {
    const previo = new Map([[this.actual, null]]);
    const cola = [this.actual];
    while (cola.length) {
      const n = cola.shift();
      if (n === meta) break;
      for (const v of n.vecinos) {
        if (previo.has(v.nodo) || v.nodo.estado === 'cerrado') continue;
        previo.set(v.nodo, { desde: n, v });
        cola.push(v.nodo);
      }
    }
    if (!previo.has(meta)) return null;
    const ruta = [];
    for (let n = meta; previo.get(n); n = previo.get(n).desde) ruta.unshift(previo.get(n).v);
    return ruta;
  }

  tocar(e) {
    if (!this.jugando || this.tramo) return;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), this.camara);
    const hit = ray.intersectObjects(this.tocables)[0];
    if (!hit) return;
    const n = hit.object.userData.nodo;
    if (n === this.actual) { this.entrar(); return; }
    if (n.estado === 'cerrado') { this.avisarCerrado(n); return; }
    const ruta = this.buscarRuta(n);
    if (!ruta) return;
    this.ruta = ruta;
    this.siguienteTramo();
  }

  siguienteTramo() {
    const v = this.ruta.shift();
    this.tramo = { ...v, s: 0 };
    this.panel(null);
    this.op.animar('sprint', 0.15);
  }

  llegar(n, inicio = false) {
    this.actual = n;
    this.op.animar('idle', 0.2);
    this.rotMeta = 0;
    this.esperarSoltar = !inicio;
    Progreso.datos.nodoMundo = n.id;
    Progreso.guardar();
    if (!inicio) this.ctx.sonar('toc');
    this.panel(n);
  }

  panel(n) {
    const p = $('panelMundo');
    if (!n) { p.classList.add('oculto'); return; }
    $('pmNombre').textContent = n.nombre;
    $('pmDetalle').textContent = n.detalle;
    const est = this.estrellasDe(n) ?? -1;
    $('pmEstrellas').innerHTML = est < 0 ? '' : [0, 1, 2].map((i) => `<span class="${i < est ? 'llena' : ''}">${ESTRELLA_SVG}</span>`).join('');
    $('btnMundoEntrar').textContent = n.ir === 'casa' ? 'Entrar' : est > 0 ? 'Jugar otra vez' : 'Jugar';
    p.classList.remove('oculto');
  }

  entrar() {
    if (!this.jugando || this.tramo) return;
    this.jugando = false;
    this.ctx.sonar('puerta');
    this.panel(null);
    this.op.animar('interact-right', 0.15, true);
    this.alTerminar({ ir: this.actual.ir });
  }

  // ---------- Ciclo ----------
  actualizar(dt, t) {
    this.op.mezclador.update(dt);
    this.chispas.actualizar(dt);
    this.animados.forEach((f) => f(dt, t));
    this.avisoT -= dt;
    const op = this.op.modelo;

    if (this.jugando) {
      if (this.tramo) {
        const tr = this.tramo;
        tr.s += VELOCIDAD * dt;
        const u = Math.min(1, tr.s / tr.arista.largo), uu = tr.inv ? 1 - u : u;
        op.position.copy(tr.arista.curva.getPointAt(uu));
        const tg = tr.arista.curva.getTangentAt(uu), sg = tr.inv ? -1 : 1;
        this.rotMeta = Math.atan2(tg.x * sg, tg.z * sg);
        this.pasoT -= dt;
        if (this.pasoT <= 0) { this.pasoT = 0.26; this.ctx.sonar('pisada'); }
        if (u >= 1) {
          this.actual = tr.nodo;
          this.tramo = null;
          if (this.ruta.length) this.siguienteTramo(); else this.llegar(this.actual);
        }
      } else {
        const dir = this.leerDireccion();
        if (!dir) this.esperarSoltar = false;
        else if (!this.esperarSoltar) this.intentarMover(dir);
      }
    }
    // girar suave
    let d = this.rotMeta - op.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    op.rotation.y += d * Math.min(1, dt * 12);

    // marcador "estás aquí"
    this.flecha.position.set(op.position.x, op.position.y + 2.7 + Math.sin(t * 4) * 0.12, op.position.z);
    this.flecha.rotation.y += dt * 2.5;
    this.anillo.position.set(op.position.x, SUELO + 0.1, op.position.z);
    this.anillo.material.opacity = 0.45 + Math.sin(t * 5) * 0.25;

    // candados: giran, se sacuden o se abren
    this.nodos.forEach((n) => {
      const c = n.candado;
      if (!c || !c.visible) return;
      c.rotation.y = Math.sin(t * 1.2 + n.x) * 0.5;
      c.position.y = SUELO + 1.3 + Math.sin(t * 2 + n.z) * 0.08;
      if (c.userData.sacudir > 0) { c.userData.sacudir -= dt; c.rotation.z = Math.sin(t * 40) * 0.25 * c.userData.sacudir * 2; } else c.rotation.z = 0;
      if (c.userData.abrir !== undefined) {
        c.userData.abrir -= dt;
        const k = -c.userData.abrir;
        if (k > 0) {
          if (!c.userData.sono) {
            c.userData.sono = true;
            this.ctx.sonar('llave');
            this.chispas.lanzar(c.position.clone(), 0xffd23f, 40, 2.6);
            if (!this.enCine) this.ctx.Radio.mostrar(`¡Tu llave abrió el camino a ${n.nombre}!`, 4000);
          }
          c.userData.arco.position.y = 0.23 + Math.min(k, 0.3);
          if (k > 0.5) { const e = Math.max(0, 1 - (k - 0.5) * 2.5); c.scale.setScalar(e); if (e <= 0) c.visible = false; }
        }
      }
    });

    // cámara
    if (this.enCine) Cine.actualizar(dt);
    else {
      if (this.intro > 0) { this.intro -= dt; if (this.intro <= 0) this.zoomMeta = 1; }
      this.zoom += (this.zoomMeta - this.zoom) * Math.min(1, dt * 2.2);
      const k = limitar((this.zoom - 1) / 1.5, 0, 1);
      const fx = op.position.x + (CENTRO.x - op.position.x) * k, fz = op.position.z + (CENTRO.z - op.position.z) * k;
      const meta = new THREE.Vector3(fx, 15 * this.zoom, fz + 12 * this.zoom);
      this.camara.position.lerp(meta, Math.min(1, dt * 3));
      this.camMira.lerp(new THREE.Vector3(fx, SUELO * (1 - k), fz), Math.min(1, dt * 4));
      this.camara.lookAt(this.camMira);
    }
    const ec = 1 + (this.zoom - 1) * 0.6;   // carteles más grandes al alejar la cámara
    this.carteles.forEach((s) => s.scale.set(3.4 * ec, 3.4 * (170 / 512) * ec, 1));
    this.nieve.actualizar(dt, this.camMira);
  }

  destruir() {
    if (this.enCine) Cine.fin();
    this.quitarAccion?.();
    this.panel(null);
    $('btnSalirNivel').classList.remove('oculto');
    this.escena.traverse((o) => { if (o.isSprite && o.userData.texPropia) o.material.map.dispose(); });
    super.destruir();
  }
}
