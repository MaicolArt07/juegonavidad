// NIVEL 1 — Taller de Juguetes (3D): cada regalo trae una letra; al presionarla,
// el regalo vuela solo a su saco. La llave está escondida en un adorno del estante.
import * as THREE from 'three';
import { Nivel, Interfaz, ambienteNoche, crearRegalo, crearLlave, crearOperador, clonarModelo, texturaCanvas, brillo, COLORES, azar } from './base.js';

const LETRAS = ['ASDFJKL', 'ASDFGHJKLQWERUIOP', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const META = 25, TIEMPO_3 = 20, TIEMPO_2 = 32;

function texturaMadera(w, h, tonos, vetas = true) {
  const t = texturaCanvas(w, h, (c) => {
    const ancho = w / tonos.length;
    tonos.forEach((col, i) => {
      c.fillStyle = col; c.fillRect(i * ancho, 0, ancho, h);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(i * ancho, 0, 3, h);
      if (vetas) for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(i * ancho + azar(6, ancho - 6), 0, 1.5, h); }
    });
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export class NivelTaller extends Nivel {
  constructor(ctx, indice, alTerminar) {
    super(ctx, indice, alTerminar);
    this.aciertos = 0;
    this.tiempo = 0;
    this.velocidad = 1.9;
    this.intervalo = 1.3;
    this.proxCaja = 0;
    this.ultimaCreacion = -9;
    this.combo = 0;
    this.ultimoAcierto = -9;
    this.cajas = [];
    this.voladores = [];

    ambienteNoche(this.escena, { niebla: 0x2a1a12, densidad: 0.012, sombra: 12 });
    this.escena.background = new THREE.Color(0x1a0f0a);
    this.construirSala();
    this.camara.position.set(0, 6.2, 9.4);
    this.camara.lookAt(0, 1.2, 0.4);
    this.camaraBase = this.camara.position.clone();

    this.escuchar(window, 'keydown', (e) => this.tecla(e));
    this.escuchar(ctx.lienzo, 'pointerdown', (e) => this.tocar(e));

    Interfaz.mostrar({ vidas: 3, llave: true });
    Interfaz.aviso(`3 estrellas: ${TIEMPO_3} s · 2 estrellas: ${TIEMPO_2} s`);
    this.actualizarHUD();
    this.presentar('Taller de Juguetes', [
      'Cada regalo trae una <b>letra</b>: presiónala y el regalo vuela solo a su saco. En el teléfono, tócalo.',
      'Si un regalo llega al final de la cinta, pierdes una vida.',
      `Envía los ${META} regalos lo más rápido posible: <b>3 estrellas en ${TIEMPO_3} s</b>.`,
      '<b>Llave escondida:</b> presiona 1, 2, 3 o 4 (o toca los adornos del estante) para buscarla.',
    ]);
  }

  construirSala() {
    const e = this.escena;
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), new THREE.MeshStandardMaterial({ map: texturaMadera(512, 512, ['#7a4a26', '#8b5a2b', '#6f4518', '#80522a']), roughness: 0.8 }));
    piso.material.map.repeat.set(4, 3);
    piso.rotation.x = -Math.PI / 2;
    piso.receiveShadow = true;
    e.add(piso);
    const paredMat = new THREE.MeshStandardMaterial({ map: texturaMadera(512, 512, ['#5e3a1f', '#6b4423', '#553417', '#66401f']), roughness: 0.9 });
    paredMat.map.repeat.set(5, 1);
    const fondo = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), paredMat);
    fondo.position.set(0, 4, -4.5);
    fondo.receiveShadow = true;
    e.add(fondo);
    [-11, 11].forEach((x) => {
      const lado = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), paredMat);
      lado.position.set(x, 4, 2.5); lado.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      e.add(lado);
    });

    // Luces cálidas del taller
    [[-5, 4.2, 0], [5, 4.2, 0], [0, 4.6, 3]].forEach(([x, y, z]) => {
      const l = new THREE.PointLight(0xffc27a, 18, 16, 2);
      l.position.set(x, y, z);
      e.add(l);
      const farol = clonarModelo(this.ctx, 'farolColgante', 1.3);
      farol.position.set(x, y - 0.4, z);
      e.add(farol);
      const b = brillo(0xffc27a, 1.6); b.position.set(x, y - 0.2, z); e.add(b);
    });
    // Guirnaldas con luces en la pared
    for (let x = -9; x <= 9; x += 2) {
      const g = clonarModelo(this.ctx, 'guirnalda', 2);
      g.position.set(x, 6.4, -4.4);
      e.add(g);
    }
    // Árbol decorado en la esquina
    const arbol = clonarModelo(this.ctx, 'arbolDecorado', 1.9);
    arbol.position.set(-8.4, 0, -2.6);
    e.add(arbol);
    const reg = crearRegalo(0xe63946, 0.6); reg.position.set(-7.3, 0, -1.6); e.add(reg);
    const reg2 = crearRegalo(0x3a86ff, 0.5); reg2.position.set(-8.6, 0, -1.2); e.add(reg2);

    // Estante con 4 adornos (uno esconde la llave)
    const madera = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.8 });
    const estante = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 0.9), madera);
    estante.position.set(0, 2.3, -4.0);
    estante.castShadow = true; estante.receiveShadow = true;
    e.add(estante);
    const claves = [['calcetin', 1.5], ['cascanueces', 1.3], ['corona', 1.5], ['farol', 0.9]];
    const correcto = Math.floor(Math.random() * 4);
    this.adornos = claves.map(([k, s], i) => {
      const o = clonarModelo(this.ctx, k, s);
      const x = -4.8 + i * 3.2;
      o.position.set(x, 2.39, -4.0);
      o.userData.indice = i;
      e.add(o);
      const num = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texturaCanvas(128, 128, (c) => {
          c.fillStyle = '#0b1530'; c.beginPath(); c.arc(64, 64, 56, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#ffd23f'; c.lineWidth = 8; c.stroke();
          c.fillStyle = '#ffd23f'; c.font = '800 70px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 64, 70);
        }), depthWrite: false,
      }));
      num.scale.setScalar(0.5);
      num.position.set(x - 0.8, 3.4, -3.8);
      e.add(num);
      return { o, x, tieneLlave: i === correcto, revisado: false };
    });

    // Cinta transportadora
    const base = new THREE.Mesh(new THREE.BoxGeometry(17, 0.7, 1.4), new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.5, metalness: 0.4 }));
    base.position.set(0, 0.35, 0);
    base.castShadow = true; base.receiveShadow = true;
    e.add(base);
    this.texCinta = texturaCanvas(256, 64, (c, w, h) => {
      c.fillStyle = '#23262e'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3c414e'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 14, h);
    });
    this.texCinta.wrapS = this.texCinta.wrapT = THREE.RepeatWrapping;
    this.texCinta.repeat.set(10, 1);
    const cinta = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.2), new THREE.MeshStandardMaterial({ map: this.texCinta, roughness: 0.6 }));
    cinta.rotation.x = -Math.PI / 2;
    cinta.position.set(0, 0.71, 0);
    cinta.receiveShadow = true;
    e.add(cinta);
    [-8.5, 8.5].forEach((x) => {
      const rodillo = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.45, 20), new THREE.MeshStandardMaterial({ color: 0x9aa3b5, metalness: 0.7, roughness: 0.3 }));
      rodillo.rotation.x = Math.PI / 2; rodillo.position.set(x, 0.36, 0);
      e.add(rodillo);
    });

    // Sacos de colores
    const perfil = [[0, 0], [0.55, 0], [0.75, 0.25], [0.82, 0.6], [0.72, 1.0], [0.5, 1.2], [0.56, 1.32], [0.4, 1.36], [0, 1.36]].map(([x, y]) => new THREE.Vector2(x, y));
    const tela = new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.95 });
    this.sacos = COLORES.map((col, i) => {
      const g = new THREE.Group();
      const x = -4.8 + i * 3.2;
      g.position.set(x, 0, 3.1);
      const saco = new THREE.Mesh(new THREE.LatheGeometry(perfil, 24), tela);
      saco.castShadow = true; saco.receiveShadow = true;
      const lazo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.09, 10, 28), new THREE.MeshStandardMaterial({ color: col.hex, roughness: 0.4, emissive: col.hex, emissiveIntensity: 0.15 }));
      lazo.rotation.x = Math.PI / 2; lazo.position.y = 1.22;
      const etiqueta = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texturaCanvas(256, 80, (c, w, h) => {
          c.fillStyle = '#' + col.hex.toString(16).padStart(6, '0'); c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 24); c.fill();
          c.fillStyle = '#ffffff'; c.font = '800 40px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(col.nombre, w / 2, h / 2 + 2);
        }), depthWrite: false,
      }));
      etiqueta.scale.set(1.3, 0.4, 1);
      etiqueta.position.y = 1.85;
      g.add(saco, lazo, etiqueta);
      this.escena.add(g);
      return { g, x, color: col };
    });

    // El operador trabajando junto a la cinta
    this.op = crearOperador(this.ctx);
    this.op.modelo.position.set(-7.2, 0, 1.7);
    this.op.modelo.rotation.y = Math.PI * 0.75;
    this.escena.add(this.op.modelo);
    this.op.animar('idle');
  }

  tecla(e) {
    if (e.code === 'Escape') return;
    if (!this.jugando) return;
    const k = (e.key || '').toUpperCase();
    if (['1', '2', '3', '4'].includes(k)) { this.revisarAdorno(this.adornos[Number(k) - 1]); return; }
    if (/^[A-Z]$/.test(k) && !e.repeat) { this.ctx.sonar('tecla'); this.teclear(k); }
  }

  tocar(e) {
    if (!this.jugando) return;
    const r = new THREE.Raycaster();
    r.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), this.camara);
    const regalo = r.intersectObjects(this.cajas.map((c) => c.g), true)[0];
    if (regalo) {
      let o = regalo.object; while (o.parent && !this.cajas.some((c) => c.g === o)) o = o.parent;
      const caja = this.cajas.find((c) => c.g === o);
      if (caja) { this.enviar(caja); return; }
    }
    const adorno = r.intersectObjects(this.adornos.map((a) => a.o), true)[0];
    if (adorno) {
      let o = adorno.object; while (o.parent && !this.adornos.some((a) => a.o === o)) o = o.parent;
      const a = this.adornos.find((x) => x.o === o);
      if (a) this.revisarAdorno(a);
    }
  }

  revisarAdorno(a) {
    if (!a || this.llaveObtenida) return;
    a.sacudir = 0.4;
    if (!a.tieneLlave) {
      this.ctx.sonar('toc');
      this.ctx.Radio.mostrar('Aquí no hay nada...', 1400);
      return;
    }
    const llave = crearLlave();
    llave.scale.setScalar(1.6);
    llave.position.set(a.x, 2.9, -3.6);
    this.escena.add(llave);
    this.llaveVolando = { llave, t: 0 };
    this.chispas.lanzar(llave.position, 0xffd23f, 40);
    this.obtenerLlave();
    this.ctx.Radio.mostrar('¡Encontraste la llave escondida del taller! Sigue enviando regalos.');
  }

  teclear(letra) {
    const opciones = this.cajas.filter((c) => c.letra === letra && c.g.position.x > -8.2);
    if (!opciones.length) {
      this.combo = 0;
      this.ctx.sonar('error');
      Interfaz.aviso(`No hay regalo con la "${letra}"`);
      clearTimeout(this.tAviso);
      this.tAviso = setTimeout(() => Interfaz.aviso(''), 900);
      return;
    }
    this.enviar(opciones.reduce((a, b) => (a.g.position.x > b.g.position.x ? a : b)));
  }

  crearCaja() {
    const nivel = this.aciertos < 8 ? 0 : this.aciertos < 16 ? 1 : 2;
    const usadas = this.cajas.map((c) => c.letra);
    const libres = LETRAS[nivel].split('').filter((l) => !usadas.includes(l));
    if (!libres.length) return;
    const letra = libres[Math.floor(Math.random() * libres.length)];
    const color = COLORES[Math.floor(Math.random() * 4)];
    const g = crearRegalo(color.hex, 0.62);
    g.position.set(-8.6, 0.72, 0);
    g.rotation.y = azar(-0.3, 0.3);
    const insignia = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texturaCanvas(128, 128, (c) => {
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#0b1530'; c.lineWidth = 8; c.stroke();
        c.fillStyle = '#0b1530'; c.font = '800 76px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(letra, 64, 70);
      }), depthWrite: false, depthTest: false,
    }));
    insignia.scale.setScalar(0.62);
    insignia.position.y = 1.05;
    insignia.renderOrder = 5;
    g.add(insignia);
    this.escena.add(g);
    this.cajas.push({ g, letra, color });
    this.ultimaCreacion = this.tiempo;
  }

  enviar(caja) {
    if (!this.cajas.includes(caja)) return;
    this.cajas.splice(this.cajas.indexOf(caja), 1);
    this.ctx.sonar('enviar');
    const saco = this.sacos.find((s) => s.color === caja.color);
    this.voladores.push({ caja, desde: caja.g.position.clone(), hasta: new THREE.Vector3(saco.x, 1.1, 3.1), t: 0, saco });
    this.op.animar('interact-right', 0.1, true);
    clearTimeout(this.tOp);
    this.tOp = setTimeout(() => this.op.animar('idle'), 500);
  }

  acierto(saco) {
    this.aciertos++;
    this.combo = this.tiempo - this.ultimoAcierto < 1.6 ? this.combo + 1 : 1;
    this.ultimoAcierto = this.tiempo;
    this.ctx.sonar('campana');
    this.ctx.tono(700 + Math.min(this.combo, 10) * 70, 0.1, 'square', 0.1);
    this.chispas.lanzar(new THREE.Vector3(saco.x, 1.4, 3.1), saco.color.hex, 26, 1.8);
    saco.rebote = 0.25;
    if (this.combo >= 3) {
      this.ctx.sonar('combo');
      Interfaz.aviso(`¡COMBO x${this.combo}!`);
      clearTimeout(this.tAviso);
      this.tAviso = setTimeout(() => Interfaz.aviso(''), 800);
    }
    if (this.combo > 0 && this.combo % 5 === 0) this.tiempo = Math.max(0, this.tiempo - 1);
    this.velocidad += 0.055;
    this.intervalo = Math.max(0.52, this.intervalo - 0.035);
    this.actualizarHUD();
    if (this.aciertos >= META) {
      const porTiempo = this.tiempo <= TIEMPO_3 ? 3 : this.tiempo <= TIEMPO_2 ? 2 : 1;
      this.terminar(true, Math.min(porTiempo, this.vidas), `¡${META} regalos en ${this.tiempo.toFixed(1)} segundos!`);
    }
  }

  actualizarHUD() {
    Interfaz.vidas(this.vidas);
    Interfaz.texto(`Regalos: ${this.aciertos} / ${META}`, `Tiempo: ${this.tiempo.toFixed(1)} s`);
  }

  actualizar(dt, t) {
    this.op.mezclador.update(dt);
    this.chispas.actualizar(dt);
    this.camara.position.copy(this.camaraBase);
    this.aplicarSacudida(dt);

    // adornos que se sacuden, llave que sale volando
    this.adornos.forEach((a) => {
      if (a.sacudir > 0) { a.sacudir -= dt; a.o.rotation.z = Math.sin(a.sacudir * 60) * 0.15; } else a.o.rotation.z = 0;
    });
    if (this.llaveVolando) {
      const v = this.llaveVolando;
      v.t += dt;
      v.llave.rotation.y += dt * 6;
      v.llave.position.y = 2.9 + Math.min(v.t, 0.6) * 2;
      if (v.t > 1.2) { v.llave.scale.multiplyScalar(Math.max(0, 1 - dt * 6)); }
      if (v.t > 1.8) { this.escena.remove(v.llave); this.llaveVolando = null; }
    }
    this.sacos.forEach((s) => {
      if (s.rebote > 0) { s.rebote -= dt; s.g.scale.y = 1 + Math.sin(s.rebote * 25) * 0.08; } else s.g.scale.y = 1;
    });
    // regalos volando hacia su saco
    for (const v of this.voladores.slice()) {
      v.t += dt / 0.42;
      const k = Math.min(1, v.t);
      v.caja.g.position.lerpVectors(v.desde, v.hasta, k);
      v.caja.g.position.y += Math.sin(k * Math.PI) * 1.8;
      v.caja.g.rotation.y += dt * 8;
      v.caja.g.scale.setScalar(1 - k * 0.45);
      if (k >= 1) {
        this.voladores.splice(this.voladores.indexOf(v), 1);
        this.escena.remove(v.caja.g);
        if (this.jugando) this.acierto(v.saco);
      }
    }
    // pista: el adorno con la llave brilla de vez en cuando
    if (this.jugando && !this.llaveObtenida) {
      this.pista = (this.pista || 0) - dt;
      if (this.pista <= 0) {
        this.pista = 6;
        const a = this.adornos.find((x) => x.tieneLlave);
        this.chispas.lanzar(new THREE.Vector3(a.x, 3.2, -3.7), 0xfff3b0, 8, 0.6);
      }
    }
    if (!this.jugando) return;

    this.tiempo += dt;
    this.texCinta.offset.x -= this.velocidad * dt / 1.7;
    this.proxCaja -= dt;
    const ultima = this.cajas[this.cajas.length - 1];
    const hayEspacio = (!ultima || ultima.g.position.x > -7.6) && this.tiempo - this.ultimaCreacion >= 0.4;
    const minimo = 3 + Math.floor(this.aciertos / 8);
    if (hayEspacio && (this.proxCaja <= 0 || this.cajas.length < minimo)) {
      this.crearCaja();
      this.proxCaja = this.intervalo;
    }
    for (const c of this.cajas.slice()) {
      c.g.position.x += this.velocidad * dt;
      if (c.g.position.x > 8.6) {
        this.cajas.splice(this.cajas.indexOf(c), 1);
        this.escena.remove(c.g);
        this.combo = 0;
        this.chispas.lanzar(c.g.position, 0xff6b6b, 20, 1.5);
        this.golpe('Se cayeron demasiados regalos.');
        Interfaz.aviso('¡Se pasó un regalo!');
        clearTimeout(this.tAviso);
        this.tAviso = setTimeout(() => Interfaz.aviso(''), 900);
        this.invulnerable = 0;
      }
    }
    this.actualizarHUD();
  }
}
