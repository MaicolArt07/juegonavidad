// Piezas comunes para los niveles 3D: escena nocturna, operador animado,
// llave y regalos en 3D, interfaz (vidas, textos, llave) y presentación.
import * as THREE from 'three';
import { clone as clonarEsqueleto } from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const $ = (id) => document.getElementById(id);
export const azar = (a, b) => a + Math.random() * (b - a);
export const limitar = THREE.MathUtils.clamp;

export const COLORES = [
  { nombre: 'ROJO', hex: 0xe63946 },
  { nombre: 'VERDE', hex: 0x2fbf5a },
  { nombre: 'AZUL', hex: 0x3a86ff },
  { nombre: 'MORADO', hex: 0x9d4edd },
];

export function texturaCanvas(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const texBrillo = texturaCanvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

export function brillo(color, escala) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrillo, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(escala);
  return s;
}

// Texto flotante en 3D (cartel)
export function cartelTexto(texto, { color = '#ffffff', fondo = null, ancho = 3, tam = 80 } = {}) {
  const t = texturaCanvas(1024, 192, (c, w, h) => {
    if (fondo) {
      c.fillStyle = fondo;
      const r = 40; c.beginPath(); c.moveTo(r, 10); c.arcTo(w - 10, 10, w - 10, h - 10, r); c.arcTo(w - 10, h - 10, 10, h - 10, r); c.arcTo(10, h - 10, 10, 10, r); c.arcTo(10, 10, w - 10, 10, r); c.fill();
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!fondo) { c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 16; }
    c.fillStyle = color;
    // si no cabe en una línea, achica la letra y si hace falta lo parte en dos
    const util = w - 90;
    let t2 = tam;
    c.font = `800 ${t2}px Montserrat, sans-serif`;
    while (c.measureText(texto).width > util && t2 > tam * 0.75) { t2 -= 2; c.font = `800 ${t2}px Montserrat, sans-serif`; }
    if (c.measureText(texto).width <= util) { c.fillText(texto, w / 2, h / 2 + 4); return; }
    const palabras = texto.split(' ');
    let mejor = 1, dif = Infinity;
    for (let i = 1; i < palabras.length; i++) {
      const d = Math.abs(c.measureText(palabras.slice(0, i).join(' ')).width - c.measureText(palabras.slice(i).join(' ')).width);
      if (d < dif) { dif = d; mejor = i; }
    }
    const lineas = [palabras.slice(0, mejor).join(' '), palabras.slice(mejor).join(' ')];
    t2 = Math.min(tam, 76);
    c.font = `800 ${t2}px Montserrat, sans-serif`;
    while (Math.max(...lineas.map((l) => c.measureText(l).width)) > util && t2 > 24) { t2 -= 2; c.font = `800 ${t2}px Montserrat, sans-serif`; }
    c.fillText(lineas[0], w / 2, h / 2 - t2 * 0.55 + 4);
    c.fillText(lineas[1], w / 2, h / 2 + t2 * 0.55 + 4);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  if (fondo) s.material.color.setScalar(0.8);   // que el globo blanco no deslumbre
  s.scale.set(ancho, ancho * 0.1875, 1);
  return s;
}

// Fondo de cielo nocturno con estrellas
export function cieloNoche() {
  return texturaCanvas(512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#02050f'); g.addColorStop(0.6, '#14234d'); g.addColorStop(1, '#2c4178');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(255,255,255,${azar(0.3, 1)})`;
      const s = Math.random() > 0.93 ? 2 : 1;
      c.fillRect(Math.random() * w, Math.random() * h * 0.7, s, s);
    }
  });
}

export function ambienteNoche(escena, { niebla = 0x1b2a4e, densidad = 0.025, sombra = 15 } = {}) {
  escena.background = cieloNoche();
  escena.fog = new THREE.FogExp2(niebla, densidad);
  escena.add(new THREE.HemisphereLight(0x9fb8ff, 0x2a3350, 1.0));
  const luna = new THREE.DirectionalLight(0xc4d4ff, 1.6);
  luna.castShadow = true;
  luna.shadow.mapSize.set(1024, 1024);
  Object.assign(luna.shadow.camera, { left: -sombra, right: sombra, top: sombra, bottom: -sombra, near: 1, far: 90 });
  luna.shadow.bias = -0.0004;
  luna.shadow.normalBias = 0.03;
  luna.position.set(-12, 22, 10);
  escena.add(luna, luna.target);
  return luna;
}

// Nieve que cae alrededor de un punto
export class Nieve {
  constructor(escena, n = 1400, area = 26, alto = 18) {
    this.n = n; this.area = area; this.alto = alto;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.pos.set([azar(-area, area), azar(0, alto), azar(-area, area)], i * 3);
      this.vel[i] = azar(0.6, 1.6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.puntos = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.1, map: texBrillo, transparent: true, depthWrite: false, opacity: 0.9 }));
    escena.add(this.puntos);
    this.vientoX = 0;
  }
  actualizar(dt, centro) {
    const p = this.pos;
    for (let i = 0; i < this.n; i++) {
      let y = p[i * 3 + 1] - this.vel[i] * dt;
      if (y < 0) y += this.alto;
      p[i * 3 + 1] = y;
      let x = p[i * 3] + this.vientoX * dt;
      if (x > this.area) x -= this.area * 2; else if (x < -this.area) x += this.area * 2;
      p[i * 3] = x;
    }
    this.puntos.geometry.attributes.position.needsUpdate = true;
    this.puntos.position.set(centro.x, centro.y - 4, centro.z);
  }
}

// Chispas que salen disparadas
export class Chispas {
  constructor(escena) { this.escena = escena; this.lista = []; }
  lanzar(pos, color = 0xffd23f, n = 36, fuerza = 2.4) {
    const arr = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) {
      arr.set([pos.x, pos.y, pos.z], i * 3);
      vel.push(new THREE.Vector3(azar(-1, 1), azar(0.3, 2), azar(-1, 1)).multiplyScalar(fuerza));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2, map: texBrillo, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.escena.add(p);
    this.lista.push({ p, vel, vida: 1 });
  }
  actualizar(dt) {
    for (const e of this.lista.slice()) {
      e.vida -= dt * 1.3;
      const a = e.p.geometry.attributes.position;
      e.vel.forEach((v, i) => { v.y -= 5 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); });
      a.needsUpdate = true;
      e.p.material.opacity = Math.max(0, e.vida);
      if (e.vida <= 0) { this.escena.remove(e.p); e.p.geometry.dispose(); e.p.material.dispose(); this.lista.splice(this.lista.indexOf(e), 1); }
    }
  }
}

// Llave dorada 3D
export function crearLlave() {
  const g = new THREE.Group();
  const oro = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.85, roughness: 0.28, emissive: 0x8a5a00, emissiveIntensity: 0.45 });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 12, 28), oro);
  aro.position.x = -0.27;
  const vara = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 12), oro);
  vara.rotation.z = Math.PI / 2;
  vara.position.x = 0.07;
  const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.05), oro);
  d1.position.set(0.2, -0.08, 0);
  const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.05), oro);
  d2.position.set(0.29, -0.06, 0);
  g.add(aro, vara, d1, d2);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Regalo 3D con lazo dorado
export function crearRegalo(color, tam = 0.55) {
  const g = new THREE.Group();
  const caja = new THREE.Mesh(new RoundedBoxGeometry(tam, tam * 0.85, tam, 3, tam * 0.07), new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
  caja.position.y = tam * 0.425;
  const oro = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.35, metalness: 0.3 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(tam * 1.02, tam * 0.86, tam * 0.16), oro);
  c1.position.y = tam * 0.425;
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(tam * 0.16, tam * 0.86, tam * 1.02), oro);
  c2.position.y = tam * 0.425;
  const l1 = new THREE.Mesh(new THREE.TorusGeometry(tam * 0.15, tam * 0.05, 8, 18), oro);
  l1.position.set(-tam * 0.13, tam * 0.92, 0); l1.rotation.set(0, Math.PI / 2, 0.6);
  const l2 = l1.clone(); l2.position.x = tam * 0.13; l2.rotation.z = -0.6;
  g.add(caja, c1, c2, l1, l2);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Copia de un modelo GLB cargado (comparte geometría y material: no se borra al salir)
export function clonarModelo(ctx, clave, escala = 1) {
  const o = ctx.recursos[clave].scene.clone(true);
  o.scale.setScalar(escala);
  o.traverse((m) => { m.userData.compartido = true; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return o;
}

// Copia animada del operador para cada nivel
export function crearOperador(ctx) {
  const modelo = clonarEsqueleto(ctx.recursos.operador.scene);
  modelo.position.set(0, 0, 0);
  modelo.rotation.set(0, 0, 0);
  modelo.scale.setScalar(1.2);
  modelo.traverse((m) => { m.userData.compartido = true; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const mezclador = new THREE.AnimationMixer(modelo);
  const acciones = {};
  ctx.recursos.operador.animations.forEach((c) => { acciones[c.name] = mezclador.clipAction(c); });
  let actual = null, nombreActual = '';
  const animar = (nombre, fundido = 0.2, unaVez = false) => {
    const a = acciones[nombre];
    if (!a || actual === a) return;
    nombreActual = nombre;
    a.reset();
    if (unaVez) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat);
    a.fadeIn(fundido).play();
    if (actual) actual.fadeOut(fundido);
    actual = a;
  };
  return { modelo, mezclador, acciones, animar, get actual() { return nombreActual; } };
}

// ----- Interfaz del nivel (HTML) -----
const CORAZON = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>';

export const Interfaz = {
  mostrar({ vidas = 3, llave = true, jefe = false } = {}) {
    $('hudNivel').classList.remove('oculto');
    $('nivelVidas').innerHTML = Array.from({ length: vidas }, () => `<span class="corazon">${CORAZON}</span>`).join('');
    $('nivelLlave').classList.toggle('oculto', !llave);
    $('nivelLlave').classList.remove('encontrada');
    $('contJefe').classList.toggle('oculto', !jefe);
    this.texto('', '');
  },
  vidas(n) { [...$('nivelVidas').children].forEach((c, i) => c.classList.toggle('apagado', i >= n)); },
  texto(centro, derecha = '') { $('nivelCentro').textContent = centro; $('nivelDerecha').textContent = derecha; },
  aviso(texto) { const a = $('nivelAviso'); a.textContent = texto; a.classList.toggle('oculto', !texto); },
  llave() { $('nivelLlave').classList.add('encontrada'); },
  jefe(fraccion) { $('barraJefe').style.width = `${Math.max(0, fraccion) * 100}%`; },
  ocultar() { $('hudNivel').classList.add('oculto'); this.aviso(''); },
};

// Presentación del nivel con instrucciones
export function presentar(titulo, lineas, alEmpezar) {
  $('introTitulo').textContent = titulo;
  $('introLineas').className = '';
  $('introLineas').innerHTML = lineas.map((l) => `<li>${l}</li>`).join('');
  $('introNivel').classList.remove('oculto');
  let listo = false;
  const empezar = () => {
    if (listo) return;
    listo = true;
    $('introNivel').classList.add('oculto');
    $('btnIntro').removeEventListener('click', empezar);
    removeEventListener('keydown', tecla);
    alEmpezar();
  };
  const tecla = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); empezar(); } };
  setTimeout(() => { $('btnIntro').addEventListener('click', empezar); addEventListener('keydown', tecla); }, 250);
  return () => { listo = true; $('introNivel').classList.add('oculto'); $('btnIntro').removeEventListener('click', empezar); removeEventListener('keydown', tecla); };
}

// Clase base de todos los niveles
export class Nivel {
  constructor(ctx, indice, alTerminar) {
    this.ctx = ctx;
    this.indice = indice;
    this.alTerminar = alTerminar;
    this.escena = new THREE.Scene();
    this.camara = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 500);
    this.jugando = false;
    this.terminado = false;
    this.vidas = 3;
    this.llaveObtenida = false;
    this.invulnerable = 0;
    this.sacudida = 0;
    this.oyentes = [];
    this.chispas = new Chispas(this.escena);
  }

  escuchar(obj, evento, fn, opciones) { obj.addEventListener(evento, fn, opciones); this.oyentes.push([obj, evento, fn, opciones]); }

  presentar(titulo, lineas) {
    this.cancelarIntro = presentar(titulo, lineas, () => { this.jugando = true; this.alEmpezar?.(); });
  }

  golpe(mensaje = '¡Auch!') {
    if (this.invulnerable > 0 || !this.jugando) return false;
    this.vidas--;
    Interfaz.vidas(this.vidas);
    this.ctx.sonar('golpe');
    this.sacudida = 0.35;
    this.ctx.destello('rgba(180,0,20,0.35)');
    if (this.vidas <= 0) { this.terminar(false, 0, mensaje); return true; }
    this.invulnerable = 1.4;
    return true;
  }

  obtenerLlave() {
    if (this.llaveObtenida) return;
    this.llaveObtenida = true;
    Interfaz.llave();
    this.ctx.sonar('llave');
  }

  terminar(gano, estrellas, mensaje) {
    if (this.terminado) return;
    this.terminado = true;
    this.jugando = false;
    this.ctx.sonar(gano ? 'victoria' : 'error');
    setTimeout(() => this.alTerminar({ gano, estrellas, mensaje, llave: this.llaveObtenida }), 1000);
  }

  // parpadeo del personaje mientras es invulnerable
  actualizarInvulnerable(dt, modelo) {
    if (this.invulnerable > 0) {
      this.invulnerable -= dt;
      modelo.visible = this.invulnerable <= 0 || Math.floor(this.invulnerable * 10) % 2 === 0;
    } else modelo.visible = true;
  }

  aplicarSacudida(dt) {
    if (this.sacudida > 0.001) {
      this.camara.position.x += azar(-1, 1) * this.sacudida * 0.4;
      this.camara.position.y += azar(-1, 1) * this.sacudida * 0.4;
      this.sacudida *= Math.max(0, 1 - dt * 7);
    }
  }

  redimensionar() {
    this.camara.aspect = innerWidth / innerHeight;
    this.camara.updateProjectionMatrix();
  }

  destruir() {
    this.cancelarIntro?.();
    this.oyentes.forEach(([o, e, f, op]) => o.removeEventListener(e, f, op));
    this.oyentes = [];
    Interfaz.ocultar();
    this.escena.traverse((o) => {
      if (o.geometry && !o.userData.compartido) o.geometry.dispose();
      if (o.material && !o.userData.compartido) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
  }
}
