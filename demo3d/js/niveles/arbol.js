// NIVEL 3 — Árbol Gigante (3D, vista lateral): sube por las ramas hasta la estrella.
// Caen adornos, hay viento a media altura y la llave está tras unas hojas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Nivel, Interfaz, ambienteNoche, Nieve, crearLlave, crearOperador, brillo, azar, limitar } from './base.js';

const GRAVEDAD = 24, SALTO = 11.2, VEL = 4.6, ANCHO = 9;
const COLORES_BOLAS = [0xe63946, 0xffd23f, 0x3a86ff, 0x9d4edd, 0x2fbf5a];

function geoEstrella(rExt, rInt, grosor) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? rInt : rExt, a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  return new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
}

export class NivelArbol extends Nivel {
  constructor(ctx, indice, alTerminar) {
    super(ctx, indice, alTerminar);
    this.tiempo = 100;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector2(0, 0);
    this.enSuelo = true;
    this.viento = 0;
    this.cambioViento = 0;
    this.ramas = [];
    this.bolas = [];
    this.proxBola = 1;

    ambienteNoche(this.escena, { densidad: 0.012, sombra: 14 });
    this.nieve = new Nieve(this.escena, 1300, 18, 22);
    this.construir();

    this.op = crearOperador(ctx);
    this.escena.add(this.op.modelo);
    this.op.animar('idle');

    this.teclas = {};
    this.escuchar(window, 'keydown', (e) => { this.teclas[e.code] = true; if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) e.preventDefault(); });
    this.escuchar(window, 'keyup', (e) => { this.teclas[e.code] = false; });
    this.quitarAccion = ctx.alAccion(() => { this.saltoPedido = true; });

    Interfaz.mostrar({ vidas: 3, llave: true });
    this.presentar('Árbol Gigante', [
      'Sube por las ramas hasta la <b>estrella</b> de la punta.',
      '<b>Flechas o A / D</b> para moverte · <b>Espacio, W o flecha arriba</b> para saltar. En el teléfono: joystick y botón de salto.',
      'Esquiva los adornos que caen y aguanta el viento a media altura.',
      `Tienes ${this.tiempo} segundos. <b>Llave escondida:</b> en una rama oculta tras las hojas.`,
    ]);
  }

  construir() {
    const e = this.escena;
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: 0xe9f0fb, roughness: 0.92 }));
    suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true;
    e.add(suelo);

    // Ramas generadas hacia arriba
    let x = 0, y = 2.3;
    const principales = [];
    while (y < 52) {
      x = limitar(x + azar(-4.2, 4.2), -7, 7);
      principales.push(this.crearRama(x, y, 3.2));
      if (Math.random() < 0.3) this.crearRama(limitar(x + (x < 0 ? azar(4.5, 6) : -azar(4.5, 6)), -7.5, 7.5), y + 1.1, 2.6);
      y += 2.3;
    }
    this.cimaY = y;
    this.crearRama(0, y, 18, true);

    // Tronco y copa del árbol gigante (al fondo)
    const verde = [0x123524, 0x1b4d35, 0x16402c];
    for (let i = 0; i < 14; i++) {
      const yy = this.cimaY - i * 4.2;
      const radio = 2 + i * 0.75;
      const capa = new THREE.Mesh(new THREE.ConeGeometry(radio, 5.5, 18, 1, true), new THREE.MeshStandardMaterial({ color: verde[i % 3], roughness: 0.9, side: THREE.DoubleSide }));
      capa.position.set(0, yy - 1, -4.5 - radio * 0.4);
      capa.receiveShadow = true;
      e.add(capa);
      const nieve = new THREE.Mesh(new THREE.TorusGeometry(radio * 0.98, 0.18, 6, 30), new THREE.MeshStandardMaterial({ color: 0xf3f8ff, roughness: 0.9 }));
      nieve.rotation.x = Math.PI / 2; nieve.position.set(0, yy - 3.6, -4.5 - radio * 0.4);
      e.add(nieve);
    }
    // Luces del árbol (una sola pieza con muchas bolitas)
    const n = 140, bolitas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial(), n);
    const m = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const yy = azar(1, this.cimaY - 1), radio = 2 + (this.cimaY - yy) / 4.2 * 0.75;
      const a = azar(-1.2, 1.2);
      m.makeTranslation(Math.sin(a) * radio * 0.9, yy, -4.5 - radio * 0.4 + Math.cos(a) * radio * 0.9);
      bolitas.setMatrixAt(i, m);
      bolitas.setColorAt(i, col.setHex(COLORES_BOLAS[i % 5]));
    }
    e.add(bolitas);

    // Estrella de la cima
    this.estrella = new THREE.Mesh(geoEstrella(1.2, 0.5, 0.3), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb000, emissiveIntensity: 1.2, metalness: 0.5, roughness: 0.3 }));
    this.estrella.position.set(0, this.cimaY + 3, -0.2);
    e.add(this.estrella);
    const luz = new THREE.PointLight(0xffd27a, 30, 18, 2);
    luz.position.set(0, this.cimaY + 3, 1.5);
    e.add(luz);
    const b = brillo(0xffd23f, 6); b.position.copy(this.estrella.position); e.add(b);

    // Rama escondida con la llave, detrás de un montón de hojas
    const medias = principales.filter((r) => r.y > 18 && r.y < 36);
    const base = medias[Math.floor(Math.random() * medias.length)] || principales[5];
    const xs = limitar(base.x + (base.x < 0 ? 4.6 : -4.6), -7.5, 7.5);
    this.crearRama(xs, base.y + 1.6, 2.4);
    this.llave = crearLlave();
    this.llave.scale.setScalar(1.6);
    this.llave.position.set(xs, base.y + 2.5, 0);
    this.llave.add(brillo(0xffd23f, 1.4));
    e.add(this.llave);
    this.follaje = new THREE.Group();
    const hojaMat = new THREE.MeshStandardMaterial({ color: 0x1b4d35, roughness: 0.9, flatShading: true, transparent: true, opacity: 0.97 });
    this.hojaMat = hojaMat;
    for (let i = 0; i < 9; i++) {
      const h = new THREE.Mesh(new THREE.IcosahedronGeometry(azar(0.6, 0.95), 0), hojaMat);
      h.position.set(xs + azar(-1.2, 1.2), base.y + 2.2 + azar(-0.7, 0.9), azar(0.6, 1.4));
      this.follaje.add(h);
    }
    e.add(this.follaje);
  }

  crearRama(x, y, ancho, cima = false) {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const rama = new THREE.Mesh(new RoundedBoxGeometry(ancho, 0.42, 1.6, 3, 0.18), new THREE.MeshStandardMaterial({ color: cima ? 0x1b4d35 : 0x2d6a4f, roughness: 0.85 }));
    rama.position.y = -0.21;
    rama.castShadow = true; rama.receiveShadow = true;
    const nieve = new THREE.Mesh(new RoundedBoxGeometry(ancho * 0.92, 0.14, 1.4, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0xf3f8ff, roughness: 0.9 }));
    nieve.position.y = 0.02;
    nieve.receiveShadow = true;
    g.add(rama, nieve);
    for (let i = 0; i < Math.round(ancho / 1.2); i++) {
      const bola = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: COLORES_BOLAS[i % 5], metalness: 0.4, roughness: 0.25 }));
      bola.position.set(-ancho / 2 + 0.5 + i * 1.2, -0.55, 0.6);
      g.add(bola);
    }
    this.escena.add(g);
    const r = { x, y, ancho, g, cima };
    this.ramas.push(r);
    return r;
  }

  actualizar(dt, t) {
    this.op.mezclador.update(dt);
    this.chispas.actualizar(dt);
    this.estrella.rotation.y += dt * 1.2;
    this.nieve.vientoX = this.viento * 1.4;
    this.nieve.actualizar(dt, new THREE.Vector3(this.pos.x * 0.4, this.pos.y, 0));
    this.actualizarInvulnerable(dt, this.op.modelo);
    this.llave.rotation.y += dt * 2.5;

    // cámara lateral que sigue al operador
    const objetivo = new THREE.Vector3(this.pos.x * 0.45, this.pos.y + 2.4, 13.5);
    this.camara.position.lerp(objetivo, 1 - Math.exp(-dt * 5));
    this.camara.lookAt(this.pos.x * 0.45, this.camara.position.y - 1.2, 0);
    this.aplicarSacudida(dt);
    if (!this.jugando) { this.op.modelo.position.copy(this.pos); return; }

    this.tiempo -= dt;
    if (this.tiempo <= 0) { this.tiempo = 0; this.terminar(false, 0, 'Se acabó el tiempo.'); return; }

    // controles
    const k = this.teclas;
    let dx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
    const joy = this.ctx.ejeX();
    if (Math.abs(joy) > 0.2) dx = joy;
    const quiereSaltar = k.Space || k.ArrowUp || k.KeyW || this.saltoPedido;
    this.saltoPedido = false;

    // viento a media altura
    const enZona = this.pos.y > 18 && this.pos.y < 36;
    if (enZona) {
      if (!this.avisoViento) { this.avisoViento = true; this.ctx.Radio.mostrar('¡Ráfagas de viento helado en el árbol! Agárrate bien.'); }
      this.cambioViento -= dt;
      if (this.cambioViento <= 0) { this.viento = this.viento > 0 ? -2.7 : 2.7; this.cambioViento = 2.5; this.ctx.sonar('viento'); }
    } else this.viento = 0;
    Interfaz.aviso(this.viento > 0 ? 'Viento hacia la derecha' : this.viento < 0 ? 'Viento hacia la izquierda' : '');

    this.vel.x = dx * VEL + this.viento;
    if (quiereSaltar && this.enSuelo) { this.vel.y = SALTO; this.enSuelo = false; this.op.animar('jump', 0.08, true); this.ctx.sonar('salto'); }
    this.vel.y -= GRAVEDAD * dt;
    const yAntes = this.pos.y;
    this.pos.x = limitar(this.pos.x + this.vel.x * dt, -ANCHO, ANCHO);
    this.pos.y += this.vel.y * dt;
    // aterrizar en ramas (se atraviesan desde abajo)
    let suelo = false;
    if (this.pos.y <= 0) { this.pos.y = 0; suelo = true; }
    else if (this.vel.y <= 0) {
      for (const r of this.ramas) {
        if (Math.abs(this.pos.x - r.x) < r.ancho / 2 + 0.2 && yAntes >= r.y - 0.05 && this.pos.y <= r.y) {
          this.pos.y = r.y; suelo = true;
          if (r.cima && !this.terminado) {
            this.ctx.Radio.mostrar(this.llaveObtenida ? '¡Llegaste a la estrella con la llave!' : 'Llegaste a la cima... pero te faltó la llave escondida.');
            this.op.animar('emote-yes', 0.2, true);
            this.terminar(true, this.vidas, `Llegaste a la estrella con ${Math.ceil(this.tiempo)} segundos de sobra.`);
          }
          break;
        }
      }
    }
    if (suelo) { if (!this.enSuelo && yAntes - this.pos.y > -0.01) this.ctx.sonar('aterrizar'); this.vel.y = 0; this.enSuelo = true; } else this.enSuelo = false;
    this.op.modelo.position.copy(this.pos);
    if (Math.abs(dx) > 0.1) this.op.modelo.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (this.enSuelo && !this.terminado) this.op.animar(Math.abs(dx) > 0.1 ? 'walk' : 'idle', 0.15);

    // adornos que caen
    this.proxBola -= dt;
    if (this.proxBola <= 0) {
      this.proxBola = azar(0.5, 1.0);
      const color = COLORES_BOLAS[Math.floor(Math.random() * 5)];
      const bola = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.2, emissive: color, emissiveIntensity: 0.2 }));
      bola.position.set(azar(-ANCHO, ANCHO), this.camara.position.y + 9, 0);
      bola.castShadow = true;
      this.escena.add(bola);
      this.bolas.push({ m: bola, v: azar(3.2, 5.2), color });
    }
    const centro = new THREE.Vector3(this.pos.x, this.pos.y + 0.6, 0);
    for (const b of this.bolas.slice()) {
      b.m.position.y -= b.v * dt;
      b.m.rotation.x += dt * 3;
      if (b.m.position.distanceTo(centro) < 0.75) {
        this.chispas.lanzar(b.m.position, b.color, 24, 1.8);
        this.ctx.sonar('vidrio');
        this.escena.remove(b.m); this.bolas.splice(this.bolas.indexOf(b), 1);
        this.golpe('Demasiados adornos en la cabeza.');
      } else if (b.m.position.y < this.camara.position.y - 12) {
        this.escena.remove(b.m); this.bolas.splice(this.bolas.indexOf(b), 1);
      }
    }

    // llave escondida tras las hojas
    if (!this.llaveObtenida) {
      const d = this.llave.position.distanceTo(centro);
      this.hojaMat.opacity += ((d < 3.2 ? 0.3 : 0.97) - this.hojaMat.opacity) * Math.min(1, dt * 6);
      this.hojaMat.depthWrite = this.hojaMat.opacity > 0.9;
      if (d < 0.9) {
        this.chispas.lanzar(this.llave.position, 0xffd23f, 40);
        this.escena.remove(this.llave);
        this.obtenerLlave();
        this.ctx.Radio.mostrar('¡Encontraste la llave escondida entre las hojas! Ahora sube a la estrella.');
      }
      this.pista = (this.pista || 0) - dt;
      if (this.pista <= 0) { this.pista = 4; this.chispas.lanzar(this.llave.position, 0xfff3b0, 8, 0.6); }
    } else if (this.hojaMat.opacity < 0.97) this.hojaMat.opacity = Math.min(0.97, this.hojaMat.opacity + dt);

    Interfaz.texto(`Altura: ${Math.floor(this.pos.y * 2)} / ${Math.floor(this.cimaY * 2)} m`, `Tiempo: ${Math.ceil(this.tiempo)}`);
  }

  destruir() {
    this.quitarAccion?.();
    super.destruir();
  }
}
