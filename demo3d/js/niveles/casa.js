// Interior de tu cabaña: refugio de la tormenta. Se puede dormir, calentarse
// junto a la chimenea, tomar chocolate caliente y ver el progreso en el baúl.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Nivel, Interfaz, crearOperador, crearRegalo, clonarModelo, texturaCanvas, brillo, azar, limitar } from './base.js';

function madera(tonos, repetirX = 1, repetirY = 1) {
  const t = texturaCanvas(256, 256, (c, w, h) => {
    const alto = h / tonos.length;
    tonos.forEach((col, i) => {
      c.fillStyle = col; c.fillRect(0, i * alto, w, alto);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, i * alto, w, 3);
      for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(0,0,0,0.07)'; c.fillRect(0, i * alto + azar(5, alto - 5), w, 1.5); }
    });
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repetirX, repetirY);
  return t;
}

export class CasaInterior extends Nivel {
  constructor(ctx, indice, alTerminar) {
    super(ctx, indice, alTerminar);
    this.esCasa = true;
    this.jugando = true;
    this.teclas = {};
    this.obstaculos = [];
    this.puntos = [];
    this.vel = new THREE.Vector3();

    this.escena.background = new THREE.Color(0x120a06);
    this.escena.fog = new THREE.Fog(0x120a06, 14, 26);
    this.escena.add(new THREE.HemisphereLight(0xffe2c0, 0x2a1a10, 0.55));
    this.construir();

    this.op = crearOperador(ctx);
    this.op.modelo.position.set(3.4, 0, 2.6);
    this.op.modelo.rotation.y = -Math.PI * 0.75;
    this.escena.add(this.op.modelo);
    this.op.animar('idle');

    this.camara.position.set(0, 8.2, 8.6);
    this.camara.lookAt(0, 0.4, -0.4);

    this.escuchar(window, 'keydown', (e) => {
      this.teclas[e.code] = true;
      if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); this.interactuar(); }
    });
    this.escuchar(window, 'keyup', (e) => { this.teclas[e.code] = false; });
    this.quitarAccion = ctx.alAccion(() => this.interactuar());

    Interfaz.mostrar({ vidas: 0, llave: false });
    this.ctx.Radio.mostrar('Estás en tu cabaña: aquí la tormenta no te alcanza. Acércate a la cama, la chimenea, la mesa o el baúl y presiona E.', 5500);
  }

  construir() {
    const e = this.escena;
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(11, 9), new THREE.MeshStandardMaterial({ map: madera(['#7a4a26', '#8b5a2b', '#6f4518', '#80522a', '#73461f', '#8a5830'], 2, 2), roughness: 0.8 }));
    piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true;
    e.add(piso);
    const troncos = new THREE.MeshStandardMaterial({ map: madera(['#6b4423', '#5e3a1f', '#704828', '#5a3719', '#66401f', '#5e3a1f', '#6f4626', '#583618'], 3, 1), roughness: 0.9 });
    const fondo = new THREE.Mesh(new THREE.BoxGeometry(11, 4.2, 0.4), troncos);
    fondo.position.set(0, 2.1, -4.5); fondo.receiveShadow = true;
    e.add(fondo);
    [-5.5, 5.5].forEach((x) => {
      const lado = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 9), troncos);
      lado.position.set(x, 2.1, 0); lado.receiveShadow = true;
      e.add(lado);
    });

    // Ventana con la tormenta afuera
    const ventana = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshBasicMaterial({
      map: texturaCanvas(256, 160, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1530'); g.addColorStop(1, '#3a5189');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 140; i++) { c.fillStyle = `rgba(255,255,255,${azar(0.4, 0.9)})`; c.fillRect(azar(0, w), azar(0, h), 2, 2); }
        c.fillStyle = '#e9f0fb'; c.beginPath(); c.moveTo(0, h); c.quadraticCurveTo(w / 2, h - 40, w, h - 10); c.lineTo(w, h); c.fill();
      }),
    }));
    ventana.position.set(2.2, 2.4, -4.29);
    e.add(ventana);
    const marco = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.7 });
    [[0, 0.75, 2.4, 0.14], [0, -0.75, 2.4, 0.14], [-1.15, 0, 0.14, 1.6], [1.15, 0, 0.14, 1.6], [0, 0, 0.08, 1.4], [0, 0, 2.2, 0.08]].forEach(([x, y, w, h]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), marco); m.position.set(2.2 + x, 2.4 + y, -4.25); e.add(m);
    });
    this.copos = new Array(40).fill(0).map(() => ({ x: azar(-1, 1), y: azar(-0.6, 0.6) }));

    // Alfombra
    const alfombra = new THREE.Mesh(new THREE.CircleGeometry(1.8, 40), new THREE.MeshStandardMaterial({
      map: texturaCanvas(256, 256, (c) => {
        ['#9d0208', '#e9c46a', '#9d0208', '#2d6a4f', '#9d0208'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, 128 - i * 24, 0, Math.PI * 2); c.fill(); });
      }), roughness: 1,
    }));
    alfombra.rotation.x = -Math.PI / 2; alfombra.position.set(0, 0.01, 0.4); alfombra.receiveShadow = true;
    e.add(alfombra);

    // Chimenea con fuego
    const piedra = new THREE.MeshStandardMaterial({ color: 0x7a7f8c, roughness: 0.9, flatShading: true });
    const chimenea = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 1.0), piedra);
    chimenea.position.set(-2.6, 1.1, -3.9); chimenea.castShadow = true; chimenea.receiveShadow = true;
    e.add(chimenea);
    const tiro = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.7), piedra);
    tiro.position.set(-2.6, 3.2, -4.05); e.add(tiro);
    const boca = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.3), new THREE.MeshBasicMaterial({ color: 0x120804 }));
    boca.position.set(-2.6, 0.65, -3.42); e.add(boca);
    const repisa = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.16, 1.2, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0x4a2c1a }));
    repisa.position.set(-2.6, 2.25, -3.8); repisa.castShadow = true; e.add(repisa);
    const llama = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    this.fuego1 = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 10), llama(0xff7a1a));
    this.fuego2 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 10), llama(0xffd54a));
    this.fuego1.position.set(-2.6, 0.5, -3.35); this.fuego2.position.set(-2.6, 0.42, -3.3);
    e.add(this.fuego1, this.fuego2);
    this.luzFuego = new THREE.PointLight(0xff8a3d, 20, 12, 2);
    this.luzFuego.position.set(-2.6, 1.0, -2.6);
    this.luzFuego.castShadow = true;
    this.luzFuego.shadow.mapSize.set(512, 512);
    e.add(this.luzFuego);
    const b = brillo(0xff9a40, 2.4); b.position.set(-2.6, 0.7, -3.2); e.add(b);
    // calcetines colgados en la repisa
    ['calcetin', 'calcetin'].forEach((k, i) => {
      const s = clonarModelo(this.ctx, k, 1.1);
      s.position.set(-3.3 + i * 1.4, 1.55, -3.25);
      e.add(s);
    });

    // Lámpara cálida del techo
    const lampara = new THREE.PointLight(0xffd6a0, 14, 14, 2);
    lampara.position.set(1.5, 3.6, 0.5);
    lampara.castShadow = true;
    lampara.shadow.mapSize.set(512, 512);
    e.add(lampara);
    const farol = clonarModelo(this.ctx, 'farolColgante', 1.3);
    farol.position.set(1.5, 3.0, 0.5); e.add(farol);
    const cadena = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x2b2d42, metalness: 0.6 }));
    cadena.position.set(1.5, 5.0, 0.5); e.add(cadena); // cuelga del techo

    // Cama
    const cama = new THREE.Group();
    cama.position.set(3.6, 0, -2.7);
    const marcoCama = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
    const add = (padre, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; padre.add(m); return m; };
    add(cama, new RoundedBoxGeometry(1.8, 0.4, 2.8, 2, 0.06), marcoCama, 0, 0.3, 0);
    add(cama, new RoundedBoxGeometry(1.9, 1.2, 0.2, 2, 0.06), marcoCama, 0, 0.6, -1.4);
    add(cama, new RoundedBoxGeometry(1.7, 0.25, 2.6, 2, 0.1), new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.9 }), 0, 0.6, 0.05);
    add(cama, new RoundedBoxGeometry(1.74, 0.12, 1.7, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.85 }), 0, 0.76, 0.5);
    add(cama, new RoundedBoxGeometry(1.1, 0.22, 0.5, 2, 0.1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 0, 0.82, -0.95);
    e.add(cama);
    this.cama = cama;

    // Mesa con chocolate caliente
    const mesa = new THREE.Group();
    mesa.position.set(0.6, 0, -0.2);
    add(mesa, new THREE.CylinderGeometry(0.75, 0.75, 0.1, 28), marcoCama, 0, 0.85, 0);
    add(mesa, new THREE.CylinderGeometry(0.08, 0.12, 0.85, 12), marcoCama, 0, 0.42, 0);
    add(mesa, new THREE.CylinderGeometry(0.1, 0.09, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 0.2, 1.0, 0.1);
    add(mesa, new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x4a2412 }), 0.2, 1.1, 0.1);
    add(mesa, new THREE.TorusGeometry(0.06, 0.015, 8, 14), new THREE.MeshStandardMaterial({ color: 0xffffff }), 0.32, 1.0, 0.1);
    add(mesa, new THREE.CylinderGeometry(0.1, 0.09, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.4 }), -0.25, 1.0, -0.15);
    e.add(mesa);
    this.vapor = brillo(0xffffff, 0.35);
    this.vapor.position.set(0.8, 1.35, -0.1);
    e.add(this.vapor);

    // Árbol de Navidad con regalos
    const arbol = clonarModelo(this.ctx, 'arbolDecorado', 1.35);
    arbol.position.set(-4.3, 0, 1.2);
    e.add(arbol);
    [[0xe63946, -3.6, 1.9], [0x3a86ff, -4.4, 2.4], [0x2fbf5a, -3.8, 0.4]].forEach(([c, x, z]) => { const r = crearRegalo(c, 0.42); r.position.set(x, 0, z); e.add(r); });
    const luzArbol = new THREE.PointLight(0xffd27a, 5, 6, 2);
    luzArbol.position.set(-4.3, 2.2, 1.6); e.add(luzArbol);

    // Baúl del progreso
    const baul = new THREE.Group();
    baul.position.set(3.9, 0, 0.9);
    baul.rotation.y = -Math.PI / 2;
    add(baul, new RoundedBoxGeometry(1.3, 0.7, 0.8, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0x7f5539, roughness: 0.8 }), 0, 0.35, 0);
    add(baul, new RoundedBoxGeometry(1.34, 0.18, 0.84, 2, 0.08), new THREE.MeshStandardMaterial({ color: 0x6f4518, roughness: 0.8 }), 0, 0.79, 0);
    const oro = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.8, roughness: 0.3 });
    [-0.5, 0.5].forEach((x) => add(baul, new THREE.BoxGeometry(0.08, 0.92, 0.86), oro, x, 0.44, 0));
    add(baul, new THREE.BoxGeometry(0.18, 0.18, 0.06), oro, 0, 0.62, 0.43);
    e.add(baul);

    // Puerta
    const puerta = new THREE.Mesh(new RoundedBoxGeometry(1.3, 2.4, 0.12, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x5e3a1f, roughness: 0.8 }));
    puerta.position.set(5.28, 1.2, 2.6); puerta.rotation.y = Math.PI / 2;
    e.add(puerta);
    const anillo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 40), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.6, depthWrite: false }));
    anillo.rotation.x = -Math.PI / 2; anillo.position.set(4.5, 0.02, 2.6);
    e.add(anillo);
    this.anilloPuerta = anillo;

    // Lugares con los que se puede interactuar
    this.puntos = [
      { nombre: 'Dormir en la cama', x: 3.6, z: -1.0, accion: 'dormir' },
      { nombre: 'Calentarte junto a la chimenea', x: -2.6, z: -2.4, accion: 'calentar' },
      { nombre: 'Tomar chocolate caliente', x: 0.6, z: 0.85, accion: 'chocolate' },
      { nombre: 'Abrir el baúl (tu progreso)', x: 3.0, z: 0.9, accion: 'baul' },
      { nombre: 'Salir al pueblo', x: 4.5, z: 2.6, accion: 'salir' },
    ];
    this.obstaculos = [
      { x: 3.6, z: -2.7, rx: 1.0, rz: 1.5 }, { x: -2.6, z: -3.8, rx: 1.3, rz: 0.7 },
      { x: 0.6, z: -0.2, rx: 0.8, rz: 0.8 }, { x: -4.3, z: 1.2, rx: 0.8, rz: 0.8 }, { x: 3.9, z: 0.9, rx: 0.5, rz: 0.75 },
    ];
  }

  interactuar() {
    if (!this.jugando || this.durmiendo) return;
    const p = this.cerca;
    if (!p) return;
    const ctx = this.ctx;
    if (p.accion === 'salir') { ctx.sonar('portazo'); this.jugando = false; this.alTerminar({ salir: true }); return; }
    if (p.accion === 'dormir') {
      this.durmiendo = true;
      this.op.animar('sit', 0.3, true);
      ctx.sonar('click');
      ctx.dormir(() => {
        this.durmiendo = false;
        this.op.animar('idle');
      });
      return;
    }
    if (p.accion === 'calentar') {
      ctx.calentar();
      ctx.sonar('chasquido'); setTimeout(() => ctx.sonar('chasquido'), 160);
      this.op.animar('interact-left', 0.15, true);
      setTimeout(() => this.op.animar('idle'), 700);
      this.chispas.lanzar(new THREE.Vector3(-2.6, 0.9, -3.2), 0xff9a40, 30, 1.4);
      ctx.Radio.mostrar('¡Qué rico el calor de la chimenea! Recuperaste todo tu calor.', 2800);
      return;
    }
    if (p.accion === 'chocolate') {
      ctx.calentar();
      ctx.sonar('campana');
      this.op.animar('interact-right', 0.15, true);
      setTimeout(() => this.op.animar('idle'), 700);
      ctx.Radio.mostrar('Un chocolate caliente con malvaviscos. ¡Calor al máximo!', 2800);
      return;
    }
    if (p.accion === 'baul') {
      ctx.sonar('regalo');
      this.op.animar('pick-up', 0.15, true);
      setTimeout(() => this.op.animar('idle'), 900);
      const d = Progreso.datos;
      ctx.Radio.mostrar(`Tu progreso: ${Progreso.totalEstrellas()} de ${NIVELES.length * 3} estrellas · ${Object.keys(d.llaves).length} de ${NIVELES.length} llaves · ${ctx.regalosPueblo()} regalos del pueblo.`, 5000);
    }
  }

  actualizar(dt, t) {
    this.op.mezclador.update(dt);
    this.chispas.actualizar(dt);
    const f = 1 + Math.sin(t * 17) * 0.08 + Math.sin(t * 7.3) * 0.06;
    this.fuego1.scale.set(1, f, 1); this.fuego2.scale.set(1, 2 - f, 1);
    this.luzFuego.intensity = 18 + Math.sin(t * 13) * 3 + Math.sin(t * 29) * 2;
    this.vapor.position.y = 1.35 + (t * 0.3) % 0.4;
    this.vapor.material.opacity = 0.5 - ((t * 0.3) % 0.4);
    this.anilloPuerta.material.opacity = 0.4 + Math.sin(t * 3) * 0.2;

    const est = this.ctx.estadoTormenta();
    Interfaz.texto('Tu cabaña', est.activa ? `Afuera: tormenta (${Math.ceil(est.duracion)} s) · Calor ${Math.round(est.frio)}%` : `Calor ${Math.round(est.frio)}%`);
    if (!this.jugando || this.durmiendo) return;

    // caminar por la sala
    const k = this.teclas;
    let dx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    let dz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    const joy = this.ctx.eje();
    if (Math.hypot(joy.x, joy.z) > 0.15) { dx = joy.x; dz = joy.z; }
    const largo = Math.hypot(dx, dz);
    const p = this.op.modelo.position;
    if (largo > 0.01) {
      p.x += (dx / largo) * 2.6 * dt;
      p.z += (dz / largo) * 2.6 * dt;
      this.op.modelo.rotation.y = Math.atan2(dx, dz);
      this.op.animar('walk', 0.15);
    } else if (!['sit', 'interact-left', 'interact-right', 'pick-up'].includes(this.op.actual)) {
      this.op.animar('idle', 0.2);
    }
    p.x = limitar(p.x, -4.9, 4.9);
    p.z = limitar(p.z, -3.6, 3.8);
    for (const o of this.obstaculos) {
      const ox = p.x - o.x, oz = p.z - o.z;
      if (Math.abs(ox) < o.rx + 0.3 && Math.abs(oz) < o.rz + 0.3) {
        const px = o.rx + 0.3 - Math.abs(ox), pz = o.rz + 0.3 - Math.abs(oz);
        if (px < pz) p.x += Math.sign(ox || 1) * px; else p.z += Math.sign(oz || 1) * pz;
      }
    }
    // ¿cerca de algo?
    let cerca = null, dm = 1.5;
    for (const q of this.puntos) {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < dm) { dm = d; cerca = q; }
    }
    if (cerca !== this.cerca) {
      this.cerca = cerca;
      Interfaz.aviso(cerca ? `E: ${cerca.nombre}` : '');
    }
  }

  destruir() {
    this.quitarAccion?.();
    super.destruir();
  }
}
