// NIVEL 2 — Bosque Helado (3D): carrera en patines por un sendero de hielo con
// tres carriles, al ritmo de la música (160 pulsos por minuto).
// Izquierda/derecha: cambiar de carril · Arriba: saltar vallas · Abajo: agacharse bajo los troncos.
// Las flechas de abajo se iluminan cuando hay que pulsarlas: justo a tiempo = PERFECTO.
import * as THREE from 'three';
import { tarjetasIntro } from './dibujos.js';
import { Nivel, Interfaz, ambienteNoche, Nieve, crearLlave, crearOperador, crearRegalo, clonarModelo, brillo, texturaCanvas, azar, limitar, $ } from './base.js';

const BPM = 160, PULSO = 60 / BPM, DESFASE = 0.19, LARGO_TEMA = 84;
const VEL = 12;                  // metros por segundo
const META = 520;
const CARRIL = 1.7;              // distancia entre carriles
const ANTICIPO = 3.2;            // segundos que se ve venir cada obstáculo
const GRAVEDAD = 26, SALTO = 8.0;
const AGACHE = 0.75;
const JUICIOS = [[0.09, 'PERFECTO', 300, '#7cf7ff'], [0.18, 'GENIAL', 200, '#9dff8a'], [99, 'BIEN', 100, '#ffd23f']];
const COLORES_REGALO = [0xe63946, 0x2fbf5a, 0x3a86ff, 0x9d4edd, 0xffb703];

// Flecha dibujada para los carteles sobre los obstáculos
const texFlechas = {};
function texFlecha(dir) {
  if (texFlechas[dir]) return texFlechas[dir];
  const t = texturaCanvas(128, 128, (c, w, h) => {
    c.fillStyle = 'rgba(10,20,45,0.85)';
    c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 22); c.fill();
    c.strokeStyle = '#7cf7ff'; c.lineWidth = 6; c.stroke();
    c.translate(w / 2, h / 2);
    c.rotate({ arriba: 0, abajo: Math.PI, izq: -Math.PI / 2, der: Math.PI / 2 }[dir]);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(0, -36); c.lineTo(30, 4); c.lineTo(12, 4); c.lineTo(12, 34); c.lineTo(-12, 34); c.lineTo(-12, 4); c.lineTo(-30, 4); c.closePath(); c.fill();
  });
  texFlechas[dir] = t;
  return t;
}
function cartelFlecha(dir, escala = 0.9) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFlecha(dir), transparent: true, depthWrite: false }));
  s.scale.setScalar(escala);
  s.userData.compartido = true;
  return s;
}

export class NivelBosque extends Nivel {
  constructor(ctx, indice, alTerminar) {
    super(ctx, indice, alTerminar);
    this.t = 0; this.vueltas = 0; this.ultTm = -1;
    this.x = 0; this.carril = 0; this.y = 0; this.vy = 0; this.agachado = 0;
    this.metros = 0; this.puntos = 0; this.combo = 0; this.mejorCombo = 0; this.base = 0; this.maximo = 0;
    this.obstaculos = [];
    this.decorado = [];
    this.proxPulso = null;
    this.ultima = { carril: -9, arriba: -9, abajo: -9 };
    this.llaveMetros = azar(0.3, 0.6) * META;
    this.llaveEnCamino = false;
    this.sincronizar(true);

    ambienteNoche(this.escena, { densidad: 0.02, sombra: 14 });
    this.nieve = new Nieve(this.escena, 1500, 20, 14);
    this.construir();

    this.op = crearOperador(ctx);
    this.op.modelo.rotation.y = Math.PI; // mira hacia el fondo
    this.escena.add(this.op.modelo);
    this.ponerPatines();
    this.op.animar('idle');
    if (this.op.acciones.walk) this.op.acciones.walk.timeScale = 0.8;
    this.camara.position.set(0, 3.0, 6.2);
    this.camara.lookAt(0, 1.0, -6);

    // teclado, deslizar el dedo y flechas de la pantalla
    const teclas = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'arriba', KeyW: 'arriba', Space: 'arriba', ArrowDown: 'abajo', KeyS: 'abajo' };
    this.escuchar(window, 'keydown', (e) => {
      const d = teclas[e.code];
      if (!d) return;
      e.preventDefault();
      if (!e.repeat) this.accion(d);
    });
    let inicio = null;
    this.escuchar(ctx.lienzo, 'pointerdown', (e) => { inicio = { x: e.clientX, y: e.clientY }; });
    this.escuchar(ctx.lienzo, 'pointerup', (e) => {
      if (!inicio) return;
      const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
      inicio = null;
      if (Math.hypot(dx, dy) < 28) { this.accion('arriba'); return; }
      if (Math.abs(dx) > Math.abs(dy)) this.accion(dx < 0 ? 'izq' : 'der'); else this.accion(dy < 0 ? 'arriba' : 'abajo');
    });
    this.pad = $('padRitmo');
    this.teclasPad = {};
    this.pad.querySelectorAll('button').forEach((b) => {
      this.teclasPad[b.dataset.dir] = b;
      this.escuchar(b, 'pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.accion(b.dataset.dir); });
    });
    this.pad.classList.remove('oculto');
    $('btnAccion').classList.add('oculto');

    Interfaz.mostrar({ vidas: 3, llave: true });
    // instrucciones solo con dibujos
    this.presentar('Bosque Helado', []);
    const lista = $('introLineas');
    lista.className = 'tarjetas-intro';
    lista.innerHTML = tarjetasIntro([
      { escena: 'esquivar', teclas: ['izq', 'der'] },
      { escena: 'saltar', teclas: ['arriba'] },
      { escena: 'agacharse', teclas: ['abajo'] },
      { escena: 'llave', teclas: ['arriba'] },
      { escena: 'ritmo' },
      { escena: 'regalos', teclas: ['izq', 'der'] },
    ]);
  }

  alEmpezar() {
    this.tInicio = this.t;
    this.proxPulso = null;
    this.op.animar('walk', 0.2);
  }

  // Reloj del nivel pegado a la música (si suena); si no, cuenta solo
  sincronizar(forzar = false) {
    const tm = this.ctx.tiempoMusica?.('bosque');
    if (tm == null) return;
    if (this.ultTm >= 0 && tm < this.ultTm - LARGO_TEMA / 2) this.vueltas++;
    this.ultTm = tm;
    const real = this.vueltas * LARGO_TEMA + tm;
    const error = real - this.t;
    if (forzar) { this.t = real; return; }
    if (Math.abs(error) > 0.4) {
      // salto grande (pestaña oculta, tirón): se reprograma todo sin castigar
      this.t = real;
      if (this.jugando) {
        this.tInicio += error;
        this.obstaculos.forEach((o) => this.escena.remove(o.g));
        this.obstaculos = [];
        this.proxPulso = null;
        this.llaveEnCamino = false;
      }
    } else this.t += error * 0.08;
  }

  ponerPatines() {
    const m = this.op.modelo;
    m.updateMatrixWorld(true);
    const metal = new THREE.MeshStandardMaterial({ color: 0xdfe7f2, metalness: 0.9, roughness: 0.2 });
    const bota = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.6 });
    ['leg-left', 'leg-right'].forEach((n) => {
      const pierna = m.getObjectByName(n);
      if (!pierna) return;
      const w = pierna.getWorldPosition(new THREE.Vector3());
      const patin = new THREE.Group();
      const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.36), metal);
      hoja.position.y = -0.01;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.26), bota);
      base.position.y = 0.04;
      patin.add(hoja, base);
      patin.position.copy(pierna.worldToLocal(new THREE.Vector3(w.x, 0.03, w.z)));
      patin.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      pierna.add(patin);
    });
  }

  construir() {
    const e = this.escena;
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(80, 220), new THREE.MeshStandardMaterial({ color: 0xe9f0fb, roughness: 0.92 }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.z = -80; suelo.receiveShadow = true;
    e.add(suelo);
    // sendero de hielo con tres carriles
    this.texHielo = texturaCanvas(256, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#9fc9ea'); g.addColorStop(0.5, '#cfe9fb'); g.addColorStop(1, '#9fc9ea');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.5;
      for (let i = 0; i < 40; i++) { const x = azar(0, w), y = azar(0, h); c.beginPath(); c.moveTo(x, y); c.lineTo(x + azar(-30, 30), y + azar(20, 90)); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,0.85)';
      [w / 3, (2 * w) / 3].forEach((x) => { for (let y = 0; y < h; y += 128) c.fillRect(x - 4, y, 8, 70); });
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h);
    });
    this.texHielo.wrapS = this.texHielo.wrapT = THREE.RepeatWrapping;
    this.texHielo.repeat.set(1, 11);
    const pista = new THREE.Mesh(new THREE.PlaneGeometry(CARRIL * 3 + 0.4, 220), new THREE.MeshStandardMaterial({ map: this.texHielo, roughness: 0.12, metalness: 0.08, polygonOffset: true, polygonOffsetFactor: -2 }));
    pista.rotation.x = -Math.PI / 2; pista.position.set(0, 0.01, -80); pista.receiveShadow = true;
    e.add(pista);
    // bordes de nieve
    [-1, 1].forEach((s) => {
      const borde = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 220, 10, 1), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 }));
      borde.rotation.x = Math.PI / 2; borde.position.set(s * (CARRIL * 1.5 + 0.55), 0.05, -80); borde.receiveShadow = true;
      e.add(borde);
    });
    // árboles y faroles a los lados (se reciclan)
    const tipos = ['arbolA', 'arbolB', 'arbolC', 'arbolA', 'arbol'];
    for (let i = 0; i < 50; i++) {
      const lado = i % 2 ? 1 : -1;
      const a = clonarModelo(this.ctx, tipos[i % tipos.length], azar(1.4, 2.4));
      a.position.set(lado * azar(4.0, 10), 0, -i * 2.7 + azar(-1, 1));
      a.rotation.y = azar(0, 6);
      e.add(a);
      this.decorado.push(a);
    }
    for (let i = 0; i < 6; i++) {
      const f = clonarModelo(this.ctx, 'farol', 1.25);
      f.position.set((i % 2 ? 1 : -1) * 3.4, 0, -i * 22);
      e.add(f);
      const l = new THREE.PointLight(0xffb45e, 9, 10, 2);
      l.position.set(0, 1.85, 0);
      f.add(l);
      const b = brillo(0xffc46b, 1.0); b.position.set(0, 1.5, 0); f.add(b);
      this.decorado.push(f);
    }
    // materiales de los obstáculos
    this.mat = {
      cono: new THREE.MeshStandardMaterial({ color: 0xff7a00, roughness: 0.5 }),
      blanco: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }),
      negro: new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.7 }),
      rojo: new THREE.MeshStandardMaterial({ color: 0xd62839, roughness: 0.45 }),
      tronco: new THREE.MeshStandardMaterial({ color: 0x6f4518, roughness: 0.9 }),
      cuerda: new THREE.MeshStandardMaterial({ color: 0x3d2b1f }),
      carambano: new THREE.MeshPhysicalMaterial({ color: 0xcaf0f8, roughness: 0.1, transmission: 0.2 }),
      rampa: new THREE.MeshStandardMaterial({ color: 0x3a86ff, roughness: 0.4, emissive: 0x0a2a66 }),
    };
  }

  // ---------- Acciones del jugador ----------
  accion(dir) {
    this.destellarTecla(dir);
    if (!this.jugando) return;
    if (dir === 'izq' || dir === 'der') {
      const nuevo = limitar(this.carril + (dir === 'izq' ? -1 : 1), -1, 1);
      if (nuevo === this.carril) return;
      this.carril = nuevo;
      this.ultima.carril = this.t;
      this.ctx.sonar('toc');
      this.chispas.lanzar(new THREE.Vector3(this.x, 0.1, 0.2), 0xdff6ff, 12, 1.4);
    } else if (dir === 'arriba') {
      if (this.y > 0.01) return;
      this.vy = SALTO;
      this.agachado = 0;
      this.ultima.arriba = this.t;
      this.op.animar('jump', 0.08, true);
      this.ctx.sonar('salto');
    } else if (dir === 'abajo') {
      if (this.y > 0.3) { this.vy = Math.min(this.vy, -6); }   // baja rápido si estaba en el aire
      this.agachado = AGACHE;
      this.ultima.abajo = this.t;
      this.op.animar('crouch', 0.08);
      this.ctx.sonar('chasquido');
    }
  }

  destellarTecla(dir) {
    const b = this.teclasPad[dir];
    if (!b) return;
    b.classList.remove('pulsada'); void b.offsetWidth; b.classList.add('pulsada');
  }

  // ---------- Obstáculos al ritmo ----------
  programar(i) {
    const k = i - this.pulsoInicio, compas = Math.floor(k / 4), tiempo = k % 4;
    const tLlegada = DESFASE + i * PULSO;
    const metrosLlegada = (tLlegada - this.tInicio) * VEL;
    if (metrosLlegada > META - 6) return;
    const toca = compas < 4 ? tiempo === 0 : tiempo === 0 || tiempo === 2;
    if (toca) {
      if (!this.llaveEnCamino && !this.llaveObtenida && metrosLlegada >= this.llaveMetros && tiempo === 0) {
        this.llaveEnCamino = true;
        this.agregar(this.crearLlaveRampa(Math.floor(Math.random() * 3) - 1, tLlegada));
        return;
      }
      const opciones = ['cono', 'cono', 'valla', 'valla'];
      if (compas >= 3) opciones.push('tronco', 'tronco');
      if (compas >= 6) opciones.push('doble', 'doble');
      let tipo = opciones[Math.floor(Math.random() * opciones.length)];
      if (tipo === this.ultimoTipo && tipo !== 'cono' && Math.random() < 0.6) tipo = 'cono';
      this.ultimoTipo = tipo;
      this.agregar(this.crearObstaculo(tipo, tLlegada));
    } else if (tiempo % 2 === 1 && Math.random() < 0.3) {
      this.agregar(this.crearRegaloCarril(Math.floor(Math.random() * 3) - 1, tLlegada));
    }
  }

  agregar(o) {
    o.g.position.z = -(o.tLlegada - this.t) * VEL;
    this.escena.add(o.g);
    this.obstaculos.push(o);
  }

  cono(x) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), this.mat.negro);
    base.position.y = 0.03;
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.8, 18), this.mat.cono);
    c.position.y = 0.46;
    const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.1, 18), this.mat.blanco);
    f1.position.y = 0.42;
    const f2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.08, 18), this.mat.blanco);
    f2.position.y = 0.64;
    g.add(base, c, f1, f2);
    g.position.x = x;
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  crearObstaculo(tipo, tLlegada) {
    const g = new THREE.Group();
    const o = { g, tipo, tLlegada, reto: true };
    if (tipo === 'cono' || tipo === 'doble') {
      const libre = Math.floor(Math.random() * 3) - 1;
      o.carriles = tipo === 'doble' ? [-1, 0, 1].filter((c) => c !== libre) : [Math.floor(Math.random() * 3) - 1];
      o.carriles.forEach((c) => {
        if (Math.random() < 0.4) {
          const m = clonarModelo(this.ctx, 'muneco', 0.85);
          m.position.x = c * CARRIL; m.rotation.y = azar(-0.4, 0.4);
          g.add(m);
        } else g.add(this.cono(c * CARRIL));
      });
      o.alto = 0.8;
      o.ideal = tLlegada - 0.35;
    } else if (tipo === 'valla') {
      const ancho = CARRIL * 3 + 0.2;
      [-1, 1].forEach((s) => {
        const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), this.mat.negro);
        poste.position.set(s * ancho / 2, 0.27, 0); g.add(poste);
      });
      for (let k = 0; k < 9; k++) {
        const tabla = new THREE.Mesh(new THREE.BoxGeometry(ancho / 9, 0.16, 0.1), k % 2 ? this.mat.blanco : this.mat.rojo);
        tabla.position.set(-ancho / 2 + (k + 0.5) * (ancho / 9), 0.42, 0);
        g.add(tabla);
      }
      const nieve = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.06, 0.16), this.mat.blanco);
      nieve.position.y = 0.53; g.add(nieve);
      const f = cartelFlecha('arriba'); f.position.y = 1.5; g.add(f);
      o.alto = 0.5;
      o.ideal = tLlegada - SALTO / GRAVEDAD;
    } else if (tipo === 'tronco') {
      const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, CARRIL * 3 + 0.8, 14), this.mat.tronco);
      tronco.rotation.z = Math.PI / 2; tronco.position.y = 1.0; tronco.castShadow = true;
      g.add(tronco);
      const nieve = new THREE.Mesh(new THREE.BoxGeometry(CARRIL * 3 + 0.7, 0.08, 0.36), this.mat.blanco);
      nieve.position.y = 1.25; g.add(nieve);
      [-1, 1].forEach((s) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 6, 6), this.mat.cuerda); c.position.set(s * (CARRIL * 1.5 + 0.2), 4.0, 0); g.add(c); });
      for (let x = -CARRIL * 1.5; x <= CARRIL * 1.5; x += 0.3) {
        const k = new THREE.Mesh(new THREE.ConeGeometry(0.06, azar(0.12, 0.24), 6), this.mat.carambano);
        k.rotation.x = Math.PI; k.position.set(x, 0.72, 0); g.add(k);
      }
      const f = cartelFlecha('abajo'); f.position.y = 2.0; g.add(f);
      o.ideal = tLlegada - 0.3;
    }
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return o;
  }

  crearRegaloCarril(c, tLlegada) {
    const g = new THREE.Group();
    const r = crearRegalo(COLORES_REGALO[Math.floor(Math.random() * COLORES_REGALO.length)], 0.42);
    r.position.set(c * CARRIL, 0.25, 0);
    g.add(r);
    return { g, tipo: 'regalo', carril: c, tLlegada, reto: false, regalo: r };
  }

  crearLlaveRampa(c, tLlegada) {
    const g = new THREE.Group();
    // rampa con flecha justo antes de la llave
    const forma = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(1.6, 0.35)]);
    const rampa = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 1.1, bevelEnabled: false }), this.mat.rampa);
    rampa.rotation.y = Math.PI / 2;
    rampa.position.set(c * CARRIL - 0.55, 0, 2.6);   // sube hacia la llave
    g.add(rampa);
    const f = cartelFlecha('arriba', 0.8); f.position.set(c * CARRIL, 1.0, 2.2); g.add(f);
    const llave = crearLlave();
    llave.scale.setScalar(1.8);
    llave.position.set(c * CARRIL, 1.75, 0);
    llave.add(brillo(0xffd23f, 1.4));
    g.add(llave);
    this.ctx.Radio.mostrar('¡Ahí viene la llave sobre una rampa! Ponte en su carril y salta.', 2600);
    return { g, tipo: 'llave', carril: c, tLlegada, reto: true, llave, ideal: tLlegada - SALTO / GRAVEDAD };
  }

  // Qué tecla hay que pulsar para el próximo obstáculo
  teclaPedida(o) {
    const actual = this.carril;
    if (o.tipo === 'valla') return 'arriba';
    if (o.tipo === 'tronco') return 'abajo';
    if (o.tipo === 'llave') return actual === o.carril ? 'arriba' : actual < o.carril ? 'der' : 'izq';
    if (o.tipo === 'cono' || o.tipo === 'doble') {
      if (!o.carriles.includes(actual)) return null;
      const libres = [-1, 0, 1].filter((c) => !o.carriles.includes(c));
      const destino = libres.sort((a, b) => Math.abs(a - actual) - Math.abs(b - actual))[0];
      return destino < actual ? 'izq' : 'der';
    }
    return null;
  }

  juzgar(o, tAccion) {
    const d = Math.abs(tAccion - o.ideal);
    const [, nombre, pts, color] = JUICIOS.find(([lim]) => d < lim);
    this.combo++;
    this.mejorCombo = Math.max(this.mejorCombo, this.combo);
    const mult = 1 + Math.floor(this.combo / 8) * 0.5;
    this.puntos += Math.round(pts * mult);
    this.base += pts;
    this.mostrarJuicio(nombre, color);
    if (nombre === 'PERFECTO') this.ctx.sonar('acierto');
    if (this.combo % 10 === 0) { this.ctx.sonar('combo'); this.ctx.Radio.mostrar(`¡Combo de ${this.combo}! Puntos x${mult.toFixed(1)}`, 1800); }
  }

  mostrarJuicio(texto, color) {
    const j = $('juicioRitmo');
    j.innerHTML = `<span style="color:${color}">${texto}</span>${this.combo > 1 ? `<small>Combo ${this.combo}</small>` : ''}`;
    j.classList.remove('ver'); void j.offsetWidth; j.classList.add('ver');
  }

  fallar(mensaje) {
    this.combo = 0;
    this.mostrarJuicio('FALLO', '#ff5d6c');
    if (this.golpe(mensaje)) this.chispas.lanzar(new THREE.Vector3(this.x, 1, 0), 0xffffff, 26);
  }

  resolver(o) {
    o.resuelto = true;
    const actual = Math.round(this.x / CARRIL);
    const esquive = o.tipo === 'cono' || o.tipo === 'doble';
    if (o.reto && !(esquive && o.necesitaba === false)) this.maximo += 300;
    if (esquive) {
      if (o.carriles.includes(actual) && this.y < o.alto) this.fallar('Chocaste con un cono en el hielo.');
      else if (o.necesitaba === false) this.combo++;     // ya ibas por un carril libre
      else this.juzgar(o, this.ultima.carril);
    } else if (o.tipo === 'valla') {
      if (this.y < o.alto) this.fallar('Tropezaste con una valla.');
      else this.juzgar(o, this.ultima.arriba);
    } else if (o.tipo === 'tronco') {
      if (this.agachado <= 0) this.fallar('Te golpeaste con un tronco colgante.');
      else this.juzgar(o, this.ultima.abajo);
    } else if (o.tipo === 'llave') {
      if (actual === o.carril && this.y > 0.6) {
        o.llave.visible = false;
        this.chispas.lanzar(new THREE.Vector3(this.x, 1.8, 0), 0xffd23f, 40);
        this.obtenerLlave();
        this.juzgar(o, this.ultima.arriba);
        this.ctx.Radio.mostrar('¡Atrapaste la llave del Bosque!', 2500);
      } else {
        this.combo = 0;
        this.mostrarJuicio('SE ESCAPÓ', '#ffb347');
        this.llaveEnCamino = false;
        this.llaveMetros = this.metros + 70;
        this.ctx.Radio.mostrar('¡Se escapó la llave! Volverá a aparecer más adelante.', 2500);
      }
    } else if (o.tipo === 'regalo') {
      if (actual === o.carril && this.y < 1.3) {
        o.regalo.visible = false;
        this.puntos += 50;
        this.ctx.sonar('regalo');
        this.chispas.lanzar(new THREE.Vector3(this.x, 0.6, 0), 0xffd23f, 16, 1.6);
      }
    }
  }

  // ---------- Ciclo ----------
  actualizar(dt, t) {
    // el reloj avanza con el tiempo real (aunque el juego vaya lento) y se ajusta a la música
    const ahora = performance.now() / 1000;
    this.t += this.ultimoAhora ? Math.min(0.5, ahora - this.ultimoAhora) : dt;
    this.ultimoAhora = ahora;
    this.sincronizar();
    this.op.mezclador.update(dt);
    this.chispas.actualizar(dt);
    this.nieve.actualizar(dt, new THREE.Vector3(0, 0, -6));
    this.actualizarInvulnerable(dt, this.op.modelo);

    // salto y agachado
    if (this.y > 0 || this.vy > 0) {
      this.vy -= GRAVEDAD * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      if (this.y === 0) { this.vy = 0; this.ctx.sonar('aterrizar'); if (this.jugando && this.agachado <= 0) this.op.animar('walk', 0.1); }
    }
    if (this.agachado > 0) {
      this.agachado -= dt;
      if (this.agachado <= 0 && this.jugando && this.y === 0) this.op.animar('walk', 0.15);
    }
    // deslizarse entre carriles e inclinarse al ritmo
    const metaX = this.carril * CARRIL;
    this.x += (metaX - this.x) * Math.min(1, dt * 14);
    const fase = ((this.t - DESFASE) / PULSO) % 2;
    const m = this.op.modelo;
    m.position.set(this.x, this.y, 0);
    m.rotation.z = limitar((metaX - this.x) * 0.35, -0.4, 0.4) + (this.jugando ? Math.sin(fase * Math.PI) * 0.07 : 0);
    this.camara.position.set(this.x * 0.55, 3.0 + this.y * 0.2, 6.2);
    this.camara.lookAt(this.x * 0.75, 1.0 + this.y * 0.25, -6);
    this.aplicarSacudida(dt);
    this.pad.style.setProperty('--pulso', String(1 - (((this.t - DESFASE) / PULSO) % 1 + 1) % 1));

    if (!this.jugando) { this.marcarTecla(null, 0); return; }

    // programar lo que llega en cada pulso
    const pulsoAhora = (this.t - DESFASE) / PULSO;
    if (this.proxPulso === null) { this.proxPulso = Math.ceil(pulsoAhora + ANTICIPO / PULSO); this.pulsoInicio = this.proxPulso; }
    while (DESFASE + this.proxPulso * PULSO - this.t <= ANTICIPO) { this.programar(this.proxPulso); this.proxPulso++; }

    // avanzar el mundo
    this.metros = Math.max(0, (this.t - this.tInicio) * VEL);
    const dz = VEL * dt;
    this.texHielo.offset.y += dz / 20;
    this.decorado.forEach((d) => { d.position.z += dz; if (d.position.z > 9) d.position.z -= 135; });

    let proximo = null;
    for (const o of this.obstaculos.slice()) {
      o.g.position.z = -(o.tLlegada - this.t) * VEL;
      if (o.llave) { o.llave.rotation.y += dt * 3; o.llave.position.y = 1.75 + Math.sin(t * 4) * 0.1; }
      if (o.regalo) o.regalo.rotation.y += dt * 2;
      if (o.carriles && o.necesitaba === undefined && this.t >= o.ideal - 0.9) o.necesitaba = o.carriles.includes(this.carril);
      if (!o.resuelto && this.t >= o.tLlegada) this.resolver(o);
      if (!o.resuelto && o.reto && (!proximo || o.tLlegada < proximo.tLlegada)) proximo = o;
      if (o.g.position.z > 8) { this.escena.remove(o.g); this.obstaculos.splice(this.obstaculos.indexOf(o), 1); }
    }
    // la flecha que hay que pulsar se ilumina al acercarse su momento
    if (proximo) {
      const dir = this.teclaPedida(proximo);
      const k = 1 - limitar((proximo.ideal - this.t) / 1.3, 0, 1);
      this.marcarTecla(dir, k);
    } else this.marcarTecla(null, 0);

    Interfaz.texto(`${Math.floor(this.metros)} / ${META} m`, `Puntos ${this.puntos} · Combo ${this.combo}`);
    if (this.metros >= META) {
      this.jugando = false;
      this.marcarTecla(null, 0);
      this.op.animar('emote-yes', 0.2, true);
      const precision = this.maximo ? this.base / this.maximo : 0;
      const estrellas = 1 + (this.vidas === 3 ? 1 : 0) + (precision >= 0.6 ? 1 : 0);
      this.terminar(true, estrellas, `Puntos ${this.puntos} · Mejor combo ${this.mejorCombo} · Precisión ${Math.round(precision * 100)}%`);
    }
  }

  marcarTecla(dir, k) {
    Object.entries(this.teclasPad).forEach(([d, b]) => {
      const activa = d === dir;
      b.classList.toggle('activa', activa);
      b.style.setProperty('--k', activa ? k.toFixed(2) : '0');
    });
  }

  destruir() {
    this.pad.classList.add('oculto');
    this.marcarTecla(null, 0);
    $('juicioRitmo').classList.remove('ver');
    super.destruir();
  }
}
