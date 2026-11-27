// NIVEL 2 — Bosque Helado (3D): corre por el sendero, salta muñecos de nieve
// y placas de hielo, y NO saltes debajo de los troncos colgantes.
// La llave aparece flotando en algún momento: salta para atraparla.
import * as THREE from 'three';
import { Nivel, Interfaz, ambienteNoche, Nieve, crearLlave, crearOperador, clonarModelo, brillo, texturaCanvas, azar } from './base.js';

const META = 350;
const GRAVEDAD = 22, SALTO = 8.2;

export class NivelBosque extends Nivel {
  constructor(ctx, indice, alTerminar) {
    super(ctx, indice, alTerminar);
    this.metros = 0;
    this.velocidad = 9;
    this.proxObst = 1.2;
    this.proxLlave = azar(90, 200);
    this.vy = 0;
    this.y = 0;
    this.obstaculos = [];
    this.decorado = [];

    ambienteNoche(this.escena, { densidad: 0.03, sombra: 14 });
    this.nieve = new Nieve(this.escena, 1500, 20, 14);
    this.construir();

    this.op = crearOperador(ctx);
    this.op.modelo.rotation.y = Math.PI; // mira hacia el fondo
    this.escena.add(this.op.modelo);
    this.op.animar('idle');
    this.camara.position.set(0, 3.1, 6.2);
    this.camara.lookAt(0, 1.1, -5);

    const saltar = (e) => {
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); this.saltar(); }
    };
    this.escuchar(window, 'keydown', saltar);
    this.escuchar(ctx.lienzo, 'pointerdown', () => this.saltar());
    this.quitarAccion = ctx.alAccion(() => this.saltar());

    Interfaz.mostrar({ vidas: 3, llave: true });
    this.presentar('Bosque Helado', [
      'Corre por el bosque: cada vez irás más rápido.',
      '<b>Espacio, flecha arriba o toque</b> para saltar.',
      'Salta los muñecos de nieve y las placas de hielo... <b>¡pero NO saltes bajo los troncos colgantes!</b>',
      `<b>Llave escondida:</b> en algún momento aparecerá flotando. Salta para atraparla. Meta: ${META} m.`,
    ]);
  }

  alEmpezar() { this.op.animar('sprint'); }

  construir() {
    const e = this.escena;
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(80, 200), new THREE.MeshStandardMaterial({ color: 0xe9f0fb, roughness: 0.92 }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.z = -60; suelo.receiveShadow = true;
    e.add(suelo);
    this.texSendero = texturaCanvas(128, 512, (c, w, h) => {
      c.fillStyle = '#c3cfe2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(150,165,190,${azar(0.2, 0.5)})`; c.beginPath(); c.ellipse(azar(10, w - 10), azar(0, h), 4, 7, 0, 0, Math.PI * 2); c.fill(); }
    });
    this.texSendero.wrapS = this.texSendero.wrapT = THREE.RepeatWrapping;
    this.texSendero.repeat.set(1, 12);
    const sendero = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 200), new THREE.MeshStandardMaterial({ map: this.texSendero, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    sendero.rotation.x = -Math.PI / 2; sendero.position.set(0, 0.01, -60); sendero.receiveShadow = true;
    e.add(sendero);
    // Árboles a los lados que pasan (se reciclan)
    const tipos = ['arbolA', 'arbolB', 'arbolC', 'arbolA', 'arbol'];
    for (let i = 0; i < 46; i++) {
      const lado = i % 2 ? 1 : -1;
      const a = clonarModelo(this.ctx, tipos[i % tipos.length], azar(1.4, 2.3));
      a.position.set(lado * azar(3.2, 9), 0, -i * 2.7 + azar(-1, 1));
      a.rotation.y = azar(0, 6);
      e.add(a);
      this.decorado.push(a);
    }
    for (let i = 0; i < 6; i++) {
      const f = clonarModelo(this.ctx, 'farol', 1.25);
      const lado = i % 2 ? 1 : -1;
      f.position.set(lado * 2.3, 0, -i * 20);
      e.add(f);
      const l = new THREE.PointLight(0xffb45e, 8, 9, 2);
      l.position.set(0, 1.85, 0);
      f.add(l);
      const b = brillo(0xffc46b, 1.0); b.position.set(0, 1.5, 0); f.add(b);
      this.decorado.push(f);
    }
    this.texHielo = new THREE.MeshPhysicalMaterial({ color: 0x9cd3f5, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.92 });
    this.texTronco = new THREE.MeshStandardMaterial({ color: 0x6f4518, roughness: 0.9 });
    this.matCuerda = new THREE.MeshStandardMaterial({ color: 0x3d2b1f });
    this.matCarambano = new THREE.MeshPhysicalMaterial({ color: 0xcaf0f8, roughness: 0.1, transmission: 0.2 });
  }

  saltar() {
    if (!this.jugando || this.y > 0.01) return;
    this.vy = SALTO;
    this.op.animar('jump', 0.08, true);
    this.ctx.sonar('salto');
  }

  crearObstaculo() {
    const tipos = ['muneco', 'muneco', 'hielo'];
    if (this.metros > 50) tipos.push('tronco');
    if (this.velocidad > 12.5) tipos.push('grande', 'tronco');
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];
    let g, alto = 0, bajo = 0, largo = 0.5;
    if (tipo === 'muneco' || tipo === 'grande') {
      const escala = tipo === 'grande' ? 1.0 : 0.82;
      g = clonarModelo(this.ctx, 'muneco', escala);
      g.rotation.y = azar(-0.4, 0.4);
      alto = 1.36 * escala - 0.12; largo = 0.38;
    } else if (tipo === 'hielo') {
      g = new THREE.Group();
      const placa = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.06, 28), this.texHielo);
      placa.position.y = 0.03; placa.receiveShadow = true;
      g.add(placa);
      alto = 0.15; largo = 0.8;
    } else {
      g = new THREE.Group();
      const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 3.4, 14), this.texTronco);
      tronco.rotation.z = Math.PI / 2; tronco.position.y = 1.55; tronco.castShadow = true;
      g.add(tronco);
      const nieve = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 0.36), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      nieve.position.y = 1.8; g.add(nieve);
      [-1.4, 1.4].forEach((x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 6, 6), this.matCuerda); c.position.set(x, 4.6, 0); g.add(c); });
      for (let x = -1.4; x <= 1.4; x += 0.28) {
        const k = new THREE.Mesh(new THREE.ConeGeometry(0.07, azar(0.2, 0.42), 6), this.matCarambano);
        k.rotation.x = Math.PI; k.position.set(x, 1.22, 0); g.add(k);
      }
      bajo = 1.12; largo = 0.35; // pega si saltas: la cabeza sube por encima de 1.12
    }
    g.position.set(0, 0, -70);
    this.escena.add(g);
    this.obstaculos.push({ g, tipo, alto, bajo, largo });
  }

  actualizar(dt, t) {
    this.op.mezclador.update(dt);
    this.chispas.actualizar(dt);
    this.nieve.actualizar(dt, new THREE.Vector3(0, 0, -6));
    this.actualizarInvulnerable(dt, this.op.modelo);

    // salto
    if (this.y > 0 || this.vy > 0) {
      this.vy -= GRAVEDAD * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      if (this.y === 0) { this.vy = 0; this.ctx.sonar('aterrizar'); if (this.jugando) this.op.animar('sprint', 0.1); }
    }
    this.op.modelo.position.y = this.y;
    this.camara.position.set(0, 3.1 + this.y * 0.25, 6.2);
    this.camara.lookAt(0, 1.1 + this.y * 0.3, -5);
    this.aplicarSacudida(dt);
    if (!this.jugando) return;

    const dz = this.velocidad * dt;
    this.velocidad = Math.min(17, this.velocidad + 0.25 * dt);
    this.metros += dz;
    this.texSendero.offset.y += dz / 200 * 12;
    this.decorado.forEach((d) => { d.position.z += dz; if (d.position.z > 9) d.position.z -= 125; });
    this.pasoT = (this.pasoT || 0) - dt;
    if (this.y === 0 && this.pasoT <= 0) { this.ctx.sonar('pisada'); this.pasoT = 2.2 / this.velocidad; }

    this.proxObst -= dt;
    if (this.proxObst <= 0) {
      this.crearObstaculo();
      this.proxObst = azar(0.9, 1.6) * (9 / this.velocidad) + 0.35;
    }
    const cabeza = this.y + 1.02;
    for (const o of this.obstaculos.slice()) {
      o.g.position.z += dz;
      const cerca = Math.abs(o.g.position.z) < o.largo;
      if (cerca && !o.usado) {
        const choca = o.bajo ? cabeza > o.bajo : this.y < o.alto;
        if (choca) { o.usado = true; if (this.golpe('Te congelaste en el bosque.')) this.chispas.lanzar(new THREE.Vector3(0, 1, 0), 0xffffff, 26); }
      }
      if (o.g.position.z > 8) { this.escena.remove(o.g); this.obstaculos.splice(this.obstaculos.indexOf(o), 1); }
    }

    // llave flotante
    if (!this.llaveObtenida) {
      if (!this.llave && this.metros >= this.proxLlave && this.metros < META - 25) {
        this.llave = crearLlave();
        this.llave.scale.setScalar(1.8);
        this.llave.position.set(0, 1.95, -70);
        this.brilloLlave = brillo(0xffd23f, 2.2);
        this.llave.add(this.brilloLlave);
        this.escena.add(this.llave);
        this.ctx.Radio.mostrar('¡Ahí va la llave flotando! ¡Salta para atraparla!', 2500);
      }
      if (this.llave) {
        this.llave.position.z += dz;
        this.llave.rotation.y += dt * 3;
        this.llave.position.y = 1.95 + Math.sin(t * 4) * 0.12;
        if (Math.abs(this.llave.position.z) < 0.7 && cabeza > this.llave.position.y - 0.15) {
          this.chispas.lanzar(this.llave.position, 0xffd23f, 40);
          this.escena.remove(this.llave); this.llave = null;
          this.obtenerLlave();
          this.ctx.Radio.mostrar('¡Atrapaste la llave del Bosque!', 2500);
        } else if (this.llave.position.z > 6) {
          this.escena.remove(this.llave); this.llave = null;
          this.proxLlave = this.metros + 60;
          this.ctx.Radio.mostrar('¡Se escapó la llave! Tranquilo, volverá a aparecer más adelante.', 2500);
        }
      }
    }

    Interfaz.texto(`${Math.floor(this.metros)} / ${META} m`, `Velocidad x${(this.velocidad / 9).toFixed(1)}`);
    if (this.metros >= META) {
      this.op.animar('emote-yes', 0.2, true);
      this.terminar(true, this.vidas, `Recorriste ${META} metros de bosque helado.`);
    }
  }

  destruir() {
    this.quitarAccion?.();
    super.destruir();
  }
}
