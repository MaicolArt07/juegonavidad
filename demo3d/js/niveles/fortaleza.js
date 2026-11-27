// JEFE FINAL — Fortaleza del Gruñón (3D): esquiva el carbón y lánzale bolas de nieve.
// Al vencerlo suelta la llave de la jaula: recógela y libera a Papá Noel.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Nivel, Interfaz, ambienteNoche, Nieve, crearLlave, crearOperador, cartelTexto, brillo, texturaCanvas, azar, limitar } from './base.js';

const VIDA_JEFE = 14, Z_JUGADOR = 2.6, Z_BALCON = -4.2, Y_BALCON = 4.2, GRAV = 9;

// Villano original: abrigo morado, sombrero torcido, ojos amarillos
export function crearGrunon() {
  const g = new THREE.Group();
  const abrigo = new THREE.MeshStandardMaterial({ color: 0x5a189a, roughness: 0.7 });
  const piel = new THREE.MeshStandardMaterial({ color: 0x8e9aaf, roughness: 0.8 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1b1b2f, roughness: 0.6 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.42, 0.62, 1.3, 16), abrigo, 0, 0.75, 0);
  add(new THREE.TorusGeometry(0.6, 0.07, 8, 24), negro, 0, 0.12, 0, Math.PI / 2);
  add(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.6 }), 0, 1.0, 0.44);
  add(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.6 }), 0, 0.75, 0.5);
  add(new THREE.SphereGeometry(0.42, 18, 14), piel, 0, 1.72, 0).scale.set(1, 1.08, 0.95);
  const ojo = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  add(new THREE.SphereGeometry(0.075, 10, 8), ojo, -0.15, 1.8, 0.36);
  add(new THREE.SphereGeometry(0.075, 10, 8), ojo, 0.15, 1.8, 0.36);
  add(new THREE.BoxGeometry(0.22, 0.05, 0.05), negro, -0.15, 1.92, 0.37, 0, 0, -0.4);
  add(new THREE.BoxGeometry(0.22, 0.05, 0.05), negro, 0.15, 1.92, 0.37, 0, 0, 0.4);
  add(new THREE.TorusGeometry(0.12, 0.025, 6, 12, Math.PI), negro, 0, 1.56, 0.38, 0, 0, 0);
  add(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 20), negro, 0, 2.08, 0);
  const sombrero = add(new THREE.ConeGeometry(0.34, 0.95, 14), negro, 0.08, 2.52, 0, 0, 0, -0.3);
  sombrero.scale.set(1, 1, 1);
  add(new THREE.TorusGeometry(0.32, 0.05, 8, 20), new THREE.MeshStandardMaterial({ color: 0x9d4edd }), 0, 2.13, 0, Math.PI / 2);
  const brazoI = add(new THREE.CapsuleGeometry(0.11, 0.6, 4, 8), abrigo, -0.6, 1.05, 0, 0, 0, 0.5);
  const brazoD = add(new THREE.CapsuleGeometry(0.11, 0.6, 4, 8), abrigo, 0.6, 1.05, 0, 0, 0, -0.5);
  g.userData.brazoD = brazoD; g.userData.brazoI = brazoI;
  return g;
}

// Papá Noel
export function crearSanta() {
  const g = new THREE.Group();
  const rojo = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.6 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const piel = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.5 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  add(new THREE.SphereGeometry(0.55, 18, 14), rojo, 0, 0.75, 0).scale.set(1, 1.1, 0.9);
  add(new THREE.TorusGeometry(0.5, 0.07, 8, 24), negro, 0, 0.7, 0, Math.PI / 2);
  add(new RoundedBoxGeometry(0.2, 0.16, 0.05, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.7, roughness: 0.3 }), 0, 0.7, 0.5);
  add(new THREE.SphereGeometry(0.3, 16, 12), piel, 0, 1.45, 0);
  add(new THREE.SphereGeometry(0.33, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), blanco, 0, 1.42, 0.06);
  add(new THREE.SphereGeometry(0.05, 8, 6), negro, -0.1, 1.52, 0.27);
  add(new THREE.SphereGeometry(0.05, 8, 6), negro, 0.1, 1.52, 0.27);
  add(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8998d }), 0, 1.45, 0.3);
  add(new THREE.TorusGeometry(0.29, 0.07, 8, 20), blanco, 0, 1.66, 0, Math.PI / 2);
  add(new THREE.ConeGeometry(0.28, 0.55, 16), rojo, 0.05, 1.95, -0.03, -0.2, 0, -0.3);
  add(new THREE.SphereGeometry(0.08, 10, 8), blanco, 0.2, 2.18, -0.1);
  [-0.22, 0.22].forEach((x) => add(new THREE.CylinderGeometry(0.11, 0.12, 0.3, 10), negro, x, 0.15, 0));
  return g;
}

export class NivelFortaleza extends Nivel {
  constructor(ctx, indice, alTerminar) {
    super(ctx, indice, alTerminar);
    this.vidaJefe = VIDA_JEFE;
    this.fase = 1;
    this.estado = 'pelea'; // pelea → llave → jaula → fin
    this.enfriamiento = 0;
    this.proxAtaque = 1.8;
    this.ataques = 0;
    this.bolas = [];
    this.carbones = [];
    this.x = -2;
    this.jefeDestino = 0;

    ambienteNoche(this.escena, { niebla: 0x1b1035, densidad: 0.02, sombra: 12 });
    this.nieve = new Nieve(this.escena, 900, 16, 14);
    this.construir();

    this.op = crearOperador(ctx);
    this.op.modelo.position.set(this.x, 0, Z_JUGADOR);
    this.op.modelo.rotation.y = Math.PI;
    this.escena.add(this.op.modelo);
    this.op.animar('idle');
    this.camara.position.set(0, 4.6, 10.5);
    this.camara.lookAt(0, 2.4, -2);

    this.teclas = {};
    this.escuchar(window, 'keydown', (e) => { this.teclas[e.code] = true; if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); this.lanzar(); } });
    this.escuchar(window, 'keyup', (e) => { this.teclas[e.code] = false; });
    this.escuchar(ctx.lienzo, 'pointerdown', () => { if (!ctx.esTactil) this.lanzar(); });
    this.quitarAccion = ctx.alAccion(() => this.lanzar());

    Interfaz.mostrar({ vidas: 3, llave: true, jefe: true });
    Interfaz.jefe(1);
    this.presentar('Fortaleza del Gruñón', [
      '¡Por fin encontraste al Gruñón y a Papá Noel!',
      '<b>Flechas o A / D</b> para moverte · <b>Espacio o click</b> para lanzar bolas de nieve. En el teléfono: joystick y botón de lanzar.',
      'Esquiva el carbón que te tira desde el balcón.',
      'Cuando lo venzas soltará la <b>llave de la jaula</b>: recógela y libera a Papá Noel.',
    ]);
  }

  construir() {
    const e = this.escena;
    const piedra = texturaCanvas(512, 512, (c, w, h) => {
      c.fillStyle = '#3c3f58'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? -32 : 0; x < w; x += 64) {
        c.fillStyle = `rgb(${55 + azar(0, 20)},${58 + azar(0, 20)},${80 + azar(0, 20)})`; c.fillRect(x + 3, y + 3, 58, 58);
      }
    });
    piedra.wrapS = piedra.wrapT = THREE.RepeatWrapping;
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), new THREE.MeshStandardMaterial({ map: piedra, roughness: 0.85 }));
    piso.material.map.repeat.set(5, 3.5);
    piso.rotation.x = -Math.PI / 2; piso.position.z = 1; piso.receiveShadow = true;
    e.add(piso);
    const piedraMuro = piedra.clone(); piedraMuro.needsUpdate = true; piedraMuro.repeat.set(5, 2.5);
    const muroMat = new THREE.MeshStandardMaterial({ map: piedraMuro, roughness: 0.9, color: 0x9a90c0 });
    const muro = new THREE.Mesh(new THREE.BoxGeometry(24, 11, 1), muroMat);
    muro.position.set(0, 5.5, -5.6); muro.receiveShadow = true;
    e.add(muro);
    // Balcón
    const oscuro = new THREE.MeshStandardMaterial({ color: 0x22223b, roughness: 0.7 });
    const balcon = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 2.4), oscuro);
    balcon.position.set(0, Y_BALCON - 0.25, Z_BALCON + 0.2); balcon.castShadow = true; balcon.receiveShadow = true;
    e.add(balcon);
    for (let x = -7.6; x <= 7.6; x += 0.8) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), oscuro);
      b.position.set(x, Y_BALCON + 0.4, Z_BALCON + 1.3); e.add(b);
    }
    const baranda = new THREE.Mesh(new THREE.BoxGeometry(16, 0.12, 0.16), oscuro);
    baranda.position.set(0, Y_BALCON + 0.82, Z_BALCON + 1.3); e.add(baranda);
    const nieveBal = new THREE.Mesh(new THREE.BoxGeometry(16, 0.06, 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    nieveBal.position.set(0, Y_BALCON + 0.9, Z_BALCON + 1.3); e.add(nieveBal);
    // Estandartes morados
    [-4.5, 4.5].forEach((x) => {
      const est = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), new THREE.MeshStandardMaterial({
        map: texturaCanvas(128, 256, (c, w, h) => {
          c.fillStyle = '#5a189a'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#3c096c'; c.beginPath(); c.moveTo(0, h); c.lineTo(w / 2, h - 40); c.lineTo(w, h); c.fill();
          c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(w / 2, 90, 30, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#3c096c'; c.fillRect(w / 2 - 16, 96, 32, 6);
        }), roughness: 0.8,
      }));
      est.position.set(x, 7.6, -5.05);
      e.add(est);
    });
    // Antorchas con fuego morado
    this.antorchas = [-7.5, 7.5].map((x) => {
      const l = new THREE.PointLight(0xc77dff, 16, 14, 2);
      l.position.set(x, 3, -4.6);
      e.add(l);
      const b = brillo(0xc77dff, 1.6); b.position.copy(l.position); e.add(b);
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x3d2b1f }));
      palo.position.set(x, 2.5, -4.8); e.add(palo);
      return l;
    });
    // Carámbanos del techo del muro
    const hielo = new THREE.MeshPhysicalMaterial({ color: 0xcaf0f8, roughness: 0.1 });
    for (let x = -11.5; x <= 11.5; x += 0.55) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, azar(0.4, 1.1), 6), hielo);
      c.rotation.x = Math.PI; c.position.set(x, 10.6, -5.0); e.add(c);
    }
    const luzFrente = new THREE.PointLight(0xffe2b8, 10, 20, 2);
    luzFrente.position.set(0, 5, 6);
    e.add(luzFrente);

    // Jaula con Papá Noel
    this.santa = crearSanta();
    this.santa.position.set(6.2, 0, -0.6);
    this.santa.rotation.y = -0.5;
    e.add(this.santa);
    this.jaula = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xadb5bd, metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), metal);
      barra.position.set(Math.cos(a) * 0.95, 1.3, Math.sin(a) * 0.95); barra.castShadow = true;
      this.jaula.add(barra);
    }
    [0.05, 2.6].forEach((y) => { const aro = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 28), metal); aro.rotation.x = Math.PI / 2; aro.position.y = y; this.jaula.add(aro); });
    const tapa = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6c757d, metalness: 0.7, roughness: 0.4, wireframe: true }));
    tapa.position.y = 2.6; this.jaula.add(tapa);
    const candado = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.3, 0.12, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.8, roughness: 0.3 }));
    candado.position.set(0, 1.1, 0.98); this.jaula.add(candado);
    this.jaula.position.copy(this.santa.position);
    e.add(this.jaula);

    // El Gruñón en el balcón
    this.jefe = crearGrunon();
    this.jefe.position.set(0, Y_BALCON, Z_BALCON);
    e.add(this.jefe);
    this.cuerpoJefe = [];
    this.jefe.traverse((o) => { if (o.isMesh && o.material.emissive) this.cuerpoJefe.push(o.material); });
    this.globo = cartelTexto('', { color: '#240046', fondo: '#ffffff', ancho: 4.2, tam: 56 });
    this.globo.visible = false;
    e.add(this.globo);

    this.carbonMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.9, emissive: 0xff4a00, emissiveIntensity: 0.35, flatShading: true });
    this.bolaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  }

  decir(texto, segundos = 2.2) {
    const nuevo = cartelTexto(texto, { color: '#240046', fondo: '#ffffff', ancho: 4.6, tam: 54 });
    this.escena.remove(this.globo);
    this.globo = nuevo;
    this.escena.add(nuevo);
    this.globoT = segundos;
  }

  alEmpezar() { this.decir('¡Nadie me quitará a Papá Noel!'); this.ctx.sonar('risa'); }

  lanzar() {
    if (!this.jugando || this.estado !== 'pelea' || this.enfriamiento > 0) return;
    this.enfriamiento = 0.35;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), this.bolaMat);
    m.position.set(this.x, 1.2, Z_JUGADOR - 0.4);
    m.castShadow = true;
    this.escena.add(m);
    this.bolas.push({ m, v: new THREE.Vector3(0, 8, -9) });
    this.op.animar('holding-right-shoot', 0.05, true);
    clearTimeout(this.tAnim); this.tAnim = setTimeout(() => this.op.animar('idle'), 300);
    this.ctx.sonar('lanzar');
  }

  soltarCarbon(x0, y0, z0, tx, tz, T = 1.15) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22), this.carbonMat);
    m.position.set(x0, y0, z0);
    m.castShadow = true;
    this.escena.add(m);
    const v = new THREE.Vector3((tx - x0) / T, (0.2 - y0 + 0.5 * GRAV * T * T) / T, (tz - z0) / T);
    this.carbones.push({ m, v });
  }

  atacar() {
    this.ataques++;
    this.ctx.sonar('jefe');
    this.brazo = 0.3;
    const p = this.jefe.position;
    if (this.fase === 2 && this.ataques % 4 === 0) {
      this.decir('¡LLUVIA DE CARBÓN!', 1.6);
      this.ctx.sonar('risa');
      for (let i = 0; i < 7; i++) setTimeout(() => { if (this.estado === 'pelea' && !this.terminado) this.soltarCarbon(-7 + i * 2.3 + azar(-0.5, 0.5), 9, Z_JUGADOR, -7 + i * 2.3, Z_JUGADOR, 0.9); }, i * 90);
      return;
    }
    if (this.ataques % 3 === 0) this.ctx.sonar('risa');
    const n = this.fase === 1 ? 1 : 3;
    for (let i = 0; i < n; i++) this.soltarCarbon(p.x + 0.5, p.y + 1.4, p.z + 0.6, this.x + (i - (n - 1) / 2) * 1.6, Z_JUGADOR);
  }

  golpeJefe(bola) {
    this.vidaJefe--;
    this.ctx.sonar('splat');
    if (Math.random() < 0.4) this.ctx.sonar('grunido');
    this.chispas.lanzar(bola.position, 0xffffff, 26, 1.6);
    this.flash = 0.15;
    Interfaz.jefe(this.vidaJefe / VIDA_JEFE);
    if (this.vidaJefe === Math.floor(VIDA_JEFE / 2)) {
      this.fase = 2;
      this.decir('¡GRRR! ¡Ahora sí me enojé!');
      this.ctx.sonar('risa');
      this.ctx.Radio.mostrar('¡El Gruñón está furioso! Ahora lanza más carbón. ¡No te detengas!');
      this.sacudida = 0.4;
    }
    if (this.vidaJefe <= 0) this.derrotar();
  }

  derrotar() {
    this.estado = 'llave';
    this.ctx.sonar('victoria');
    this.carbones.forEach((c) => this.escena.remove(c.m)); this.carbones = [];
    this.decir('¡Volveré la próxima Navidad!', 2.6);
    this.chispas.lanzar(this.jefe.position.clone().setY(Y_BALCON + 1.5), 0xc77dff, 50, 2.6);
    this.huida = 0;
    this.llave = crearLlave();
    this.llave.scale.setScalar(1.8);
    this.llave.position.set(this.jefe.position.x, Y_BALCON + 1.2, Z_BALCON + 1);
    this.llave.add(brillo(0xffd23f, 1.6));
    this.llaveVel = new THREE.Vector3(0, 3, 4.5);
    this.escena.add(this.llave);
    this.ctx.Radio.mostrar('¡Lo venciste! El Gruñón soltó la llave de la jaula. ¡Recógela!');
  }

  liberar() {
    this.estado = 'fin';
    this.jugando = false;
    this.ctx.sonar('llave');
    this.chispas.lanzar(this.jaula.position.clone().setY(1.5), 0xffd23f, 60, 2.6);
    this.abrir = 0;
    if (this.llave) { this.escena.remove(this.llave); this.llave = null; }
    this.op.animar('emote-yes', 0.2, true);
    setTimeout(() => {
      const globo = cartelTexto('¡JO, JO, JO! ¡Gracias, operador!', { color: '#9d0208', fondo: '#ffffff', ancho: 4.8, tam: 52 });
      globo.position.set(this.santa.position.x - 1, 3.4, this.santa.position.z);
      this.escena.add(globo);
      this.ctx.sonar('victoria');
    }, 600);
    this.vidasFinal = this.vidas;
    setTimeout(() => {
      this.terminado = true;
      this.alTerminar({ gano: true, estrellas: this.vidasFinal, mensaje: '¡Liberaste a Papá Noel!', llave: true, final: true });
    }, 3200);
  }

  actualizar(dt, t) {
    this.op.mezclador.update(dt);
    this.chispas.actualizar(dt);
    this.nieve.actualizar(dt, new THREE.Vector3(0, 0, 0));
    this.actualizarInvulnerable(dt, this.op.modelo);
    this.antorchas.forEach((l, i) => { l.intensity = 14 + Math.sin(t * 13 + i) * 2 + Math.sin(t * 29 + i) * 1.5; });
    this.camara.position.set(this.x * 0.25, 4.6, 10.5);
    this.camara.lookAt(this.x * 0.2, 2.4, -2);
    this.aplicarSacudida(dt);
    if (this.globoT > 0) {
      this.globoT -= dt;
      this.globo.visible = this.globoT > 0;
      this.globo.position.set(this.jefe.position.x, this.jefe.position.y + 3.4, this.jefe.position.z + 0.5);
    }
    // el Gruñón se pone blanco al recibir un golpe
    if (this.flash > 0) { this.flash -= dt; this.cuerpoJefe.forEach((m) => { m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.6; }); }
    else this.cuerpoJefe.forEach((m) => { m.emissive.setHex(0x000000); });
    if (this.brazo > 0) { this.brazo -= dt; this.jefe.userData.brazoD.rotation.z = -0.5 - Math.sin(this.brazo * 10) * 1.2; }

    // cajón de la jaula que se levanta
    if (this.abrir !== undefined && this.abrir < 1) {
      this.abrir = Math.min(1, this.abrir + dt * 0.8);
      this.jaula.position.y = this.abrir * 5;
      this.santa.position.y = Math.abs(Math.sin(this.abrir * 12)) * 0.4;
    }
    if (this.estado === 'fin' || !this.jugando) { this.op.modelo.position.x = this.x; return; }

    // movimiento del operador
    this.enfriamiento -= dt;
    const k = this.teclas;
    let dx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
    const joy = this.ctx.ejeX();
    if (Math.abs(joy) > 0.2) dx = joy;
    this.x = limitar(this.x + dx * 5.2 * dt, -8, 8);
    if (this.estado === 'pelea' || this.estado === 'llave' || this.estado === 'jaula') {
      this.op.modelo.position.set(this.x, 0, Z_JUGADOR);
      if (Math.abs(dx) > 0.1) { this.op.modelo.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2; this.op.animar('sprint', 0.12); }
      else if (this.enfriamiento < 0.1) { this.op.modelo.rotation.y = Math.PI; this.op.animar('idle', 0.15); }
    }

    // bolas de nieve
    for (const b of this.bolas.slice()) {
      b.v.y -= GRAV * dt;
      b.m.position.addScaledVector(b.v, dt);
      const p = b.m.position;
      if (this.estado === 'pelea' && p.z < Z_BALCON + 0.6 && Math.abs(p.x - this.jefe.position.x) < 0.8 && p.y > Y_BALCON && p.y < Y_BALCON + 2.6) {
        this.escena.remove(b.m); this.bolas.splice(this.bolas.indexOf(b), 1);
        this.golpeJefe(p);
      } else if (p.y < -1 || p.z < -6) {
        if (p.z < -5) this.chispas.lanzar(p, 0xffffff, 10, 0.8);
        this.escena.remove(b.m); this.bolas.splice(this.bolas.indexOf(b), 1);
      }
    }

    if (this.estado === 'pelea') {
      // el Gruñón camina por el balcón
      if (Math.abs(this.jefe.position.x - this.jefeDestino) < 0.2) this.jefeDestino = azar(-6.5, 6.5);
      const vJ = this.fase === 1 ? 2.6 : 4.2;
      this.jefe.position.x += Math.sign(this.jefeDestino - this.jefe.position.x) * vJ * dt;
      this.jefe.rotation.y = Math.sin(t * 2) * 0.2;
      this.jefe.position.y = Y_BALCON + Math.abs(Math.sin(t * 8)) * 0.05;
      this.proxAtaque -= dt;
      if (this.proxAtaque <= 0) { this.atacar(); this.proxAtaque = this.fase === 1 ? 1.15 : 0.8; }
    } else if (this.huida !== undefined) {
      this.huida += dt;
      if (this.huida > 0.4) { this.jefe.position.x += dt * 9; this.jefe.rotation.y = Math.PI / 2; }
    }

    // carbones
    const centro = new THREE.Vector3(this.x, 0.7, Z_JUGADOR);
    for (const c of this.carbones.slice()) {
      c.v.y -= GRAV * dt;
      c.m.position.addScaledVector(c.v, dt);
      c.m.rotation.x += dt * 5; c.m.rotation.z += dt * 4;
      if (c.m.position.distanceTo(centro) < 0.75 && this.estado === 'pelea') {
        this.chispas.lanzar(c.m.position, 0xff7b00, 20, 1.6);
        this.escena.remove(c.m); this.carbones.splice(this.carbones.indexOf(c), 1);
        this.golpe('El Gruñón ganó esta vez...');
      } else if (c.m.position.y < 0.15) {
        this.chispas.lanzar(c.m.position, 0x555555, 10, 1);
        this.ctx.sonar('carbon');
        this.escena.remove(c.m); this.carbones.splice(this.carbones.indexOf(c), 1);
      }
    }

    // la llave cae al piso y luego se lleva a la jaula
    if (this.estado === 'llave' && this.llave) {
      if (this.llave.position.y > 0.5) {
        this.llaveVel.y -= GRAV * dt;
        this.llave.position.addScaledVector(this.llaveVel, dt);
        if (this.llave.position.y < 0.5) this.llave.position.y = 0.5;
        if (this.llave.position.z > Z_JUGADOR) this.llave.position.z = Z_JUGADOR;
      }
      this.llave.rotation.y += dt * 3;
      if (Math.abs(this.llave.position.x - this.x) < 0.9 && this.llave.position.y < 1.5) {
        this.estado = 'jaula';
        this.obtenerLlave();
        this.ctx.Radio.mostrar('¡Tienes la llave! Corre a abrir la jaula de Papá Noel.');
      }
    } else if (this.estado === 'jaula') {
      this.llave.position.set(this.x, 2.3, Z_JUGADOR);
      this.llave.rotation.y += dt * 3;
      if (this.x > this.jaula.position.x - 1.8) this.liberar();
    }
  }

  destruir() {
    this.quitarAccion?.();
    super.destruir();
  }
}
