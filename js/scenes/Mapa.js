// Mapa del Polo Norte: se camina libremente, con árboles, viento, nieve,
// puertas con candado y regalos escondidos.
const MUROS_X = [620, 1120, 1600]; // donde están las filas de árboles con puerta

class MapaScene extends Phaser.Scene {
  constructor() { super('Mapa'); }

  create() {
    this.W = 2400;
    this.H = 1600;
    this.physics.world.gravity.y = 0;
    this.physics.world.setBounds(0, 0, this.W, this.H);
    this.cameras.main.setBounds(0, 0, this.W, this.H);
    this.cameras.main.fadeIn(500);

    this.bloqueado = false;
    this.viento = 0;
    this.vientoObjetivo = 0;
    this.proxRafaga = 4;
    this.rafagaRestante = 0;
    this.arboles = [];
    this.rectsEdificios = [];
    this.muros = [];
    this.puertas = [];
    this.objetivo = null;
    this.ultimaHuella = null;
    this.pieHuella = 1;
    this.zonaCerca = null;
    this.atascado = 0;
    this.estadoHielo = 'normal'; // normal → hundido → saliendo
    this.tiempoQuieto = 0;
    this.etapaGrieta = 0;

    this.add.tileSprite(0, 0, this.W, this.H, 'suelo_mapa').setOrigin(0).setDepth(-100);
    this.sombras = this.add.graphics().setDepth(-60);
    this.obstaculos = this.physics.add.staticGroup();

    this.crearCamino();
    this.crearLago();
    this.crearEdificios();
    this.crearDeltaX();         // MapaExploracion.js
    this.crearZonasSeguras();   // MapaExploracion.js
    this.crearMuros();
    this.crearArboles();
    this.crearDecoracion();
    this.crearRegalos();
    this.crearRegalosPerdidos(); // MapaExploracion.js
    this.crearJugador();
    this.crearLobos();          // MapaExploracion.js
    this.crearCamionRuta();     // MapaExploracion.js
    this.crearNiebla();         // MapaExploracion.js
    this.crearClima();
    this.crearHUD();
    this.crearAvisoLobos();     // MapaExploracion.js
    this.crearPanelHielo();
    this.crearControles();
    this.revisarPuertasNuevas();

    if (!this.registry.get('saludoMapa')) {
      this.registry.set('saludoMapa', true);
      if (Progreso.datos.completo) {
        Radio.mostrar('¡Papá Noel está a salvo gracias a ti! Puedes seguir buscando regalos escondidos.', 5000);
      } else if (!Progreso.tieneLlave('taller')) {
        Radio.mostrar('Camina con las flechas o haciendo click. Ve al Taller de Juguetes: ¡ahí está escondida la primera llave!', 6000);
      }
    }
  }

  // ---------- CONSTRUCCIÓN DEL MAPA ----------
  crearCamino() {
    const P = [
      [190, 1110], [300, 1000], [420, 870], [480, 720], [530, 590], [620, 520], [730, 490], [840, 560],
      [930, 700], [1020, 810], [1120, 860], [1220, 880], [1340, 800], [1430, 650], [1500, 500],
      [1600, 420], [1700, 400], [1790, 470],
    ];
    this.camino = new Phaser.Curves.Spline(P.map((p) => new Phaser.Math.Vector2(p[0], p[1])));
    this.puntosCamino = this.camino.getSpacedPoints(300);

    // Ramales desde el camino hasta la entrada de cada zona
    this.ramales = NIVELES.map((n) => {
      const e = new Phaser.Math.Vector2(n.entrada[0], n.entrada[1]);
      let mejor = this.puntosCamino[0], dm = Infinity;
      for (const p of this.puntosCamino) {
        const d = Phaser.Math.Distance.BetweenPoints(p, e);
        if (d < dm) { dm = d; mejor = p; }
      }
      const pts = [];
      const pasos = Math.max(2, Math.ceil(dm / 10));
      for (let k = 0; k <= pasos; k++) {
        pts.push(new Phaser.Math.Vector2(Phaser.Math.Linear(mejor.x, e.x, k / pasos), Phaser.Math.Linear(mejor.y, e.y, k / pasos)));
      }
      return pts;
    });
    this.todosPuntos = this.puntosCamino.concat(...this.ramales);

    const g = this.add.graphics().setDepth(-90);
    g.fillStyle(0xaebdd3, 1);
    this.todosPuntos.forEach((p) => g.fillCircle(p.x, p.y, 30));
    g.fillStyle(0xc9d6e8, 1);
    this.todosPuntos.forEach((p) => g.fillCircle(p.x, p.y, 24));
    // huellas de trineo y pisadas viejas
    g.fillStyle(0xb3c2d8, 1);
    this.puntosCamino.forEach((p, i) => {
      if (i % 3) return;
      g.fillEllipse(p.x + (i % 6 ? 7 : -7), p.y, 6, 9);
    });
  }

  crearLago() {
    const g = this.add.graphics().setDepth(-80);
    g.fillStyle(0xffffff, 1); g.fillEllipse(840, 930, 370, 220);
    g.fillStyle(0x7fc8e8, 1); g.fillEllipse(840, 930, 344, 196);
    g.fillStyle(0xbde0fe, 1); g.fillEllipse(832, 922, 300, 160);
    g.fillStyle(0xe3f4ff, 0.8); g.fillEllipse(800, 900, 140, 50);
    g.lineStyle(3, 0xffffff, 0.8);
    [[740, 950, 800, 935], [860, 980, 940, 960], [890, 880, 920, 872]].forEach(([a, b, c2, d]) => g.lineBetween(a, b, c2, d));
    g.lineStyle(2, 0x5fa8d3, 0.6);
    g.strokeEllipse(840, 930, 330, 184);
    // El lago se puede pisar... pero si te quedas quieto, el hielo se rompe (ver update)
    this.grietas = this.add.graphics().setDepth(-44);
    // brillo del hielo
    const b = this.add.image(800, 905, 'brillo').setScale(1.4, 0.5).setAlpha(0.35).setDepth(-79).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: b, alpha: 0.1, yoyo: true, repeat: -1, duration: 2200 });
  }

  agregarEdificio(x, y, textura) {
    const img = this.add.image(x, y, textura).setOrigin(0.5, 1).setDepth(y);
    const w = img.width * 0.74;
    this.obstaculos.create(x, y - 24, 'particula').setDisplaySize(w, 44).setVisible(false).refreshBody();
    this.rectsEdificios.push(new Phaser.Geom.Rectangle(x - img.width / 2 - 25, y - img.height - 10, img.width + 50, img.height + 70));
    return img;
  }

  crearEdificios() {
    // Cabaña de inicio y su humo
    this.agregarEdificio(110, 1090, 'cabana');
    this.humo(110 - 75 + 108, 1090 - 120 + 10);

    NIVELES.forEach((n, i) => {
      const img = this.agregarEdificio(n.x, n.y, n.textura);
      // Nombre de la zona
      const cartel = txt(this, n.x, n.y - img.height - 18, n.nombre, 15, '#ffffff').setDepth(n.y + 1);
      const e = Progreso.estrellas(n.id);
      for (let s = 0; s < 3; s++) {
        const est = this.add.image(n.x - 18 + s * 18, cartel.y - 22, 'estrella').setScale(0.4).setDepth(n.y + 1);
        if (s >= e) est.setTint(0x333344);
      }
      // Círculo brillante en la entrada
      const marca = this.add.image(n.entrada[0], n.entrada[1], 'brillo').setTint(Progreso.desbloqueado(i) ? 0xffd60a : 0x888888)
        .setScale(0.9, 0.35).setAlpha(0.5).setDepth(-50).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: marca, alpha: 0.15, yoyo: true, repeat: -1, duration: 900 });
    });

    // Detalles vivos de cada zona
    const t = NIVELES[0];
    this.humo(t.x - 110 + 159, t.y - 180 + 18);
    [[t.x - 110 + 63, t.y - 180 + 115], [t.x - 110 + 157, t.y - 180 + 115]].forEach(([x, y]) => this.luz(x, y, 0xffc46b, 0.5));

    const a = NIVELES[2];
    for (let i = 0; i < 14; i++) {
      const fy = Phaser.Math.FloatBetween(0.2, 0.9);
      const x = a.x + Phaser.Math.FloatBetween(-1, 1) * 80 * fy;
      const y = a.y - 250 + 40 + fy * 190;
      const col = Phaser.Utils.Array.GetRandom([0xff595e, 0xffca3a, 0x8ac926, 0x4cc9f0, 0xff99c8]);
      this.luz(x, y, col, 0.12, a.y + 2);
    }
    this.luz(a.x, a.y - 220, 0xffd60a, 0.8, a.y + 2);

    const f = NIVELES[3];
    [[35, 100], [205, 100], [35, 150], [205, 150], [90, 118], [150, 118]].forEach(([x, y]) =>
      this.luz(f.x - 120 + x, f.y - 210 + y, 0xc77dff, 0.25, f.y + 2));

    // Papá Noel en casa cuando ya lo rescataste
    if (Progreso.datos.completo) {
      const s = this.add.image(190, 1080, 'santa').setOrigin(0.5, 1).setDepth(1080);
      this.tweens.add({ targets: s, y: 1070, yoyo: true, repeat: -1, duration: 500 });
      txt(this, 190, 1010, '¡Jo, jo, jo!', 14, '#ffffff').setDepth(1081);
    }
  }

  luz(x, y, color, escala, profundidad = null) {
    const l = this.add.image(x, y, 'brillo').setTint(color).setBlendMode(Phaser.BlendModes.ADD)
      .setScale(escala).setAlpha(0.8).setDepth(profundidad ?? y + 200);
    this.tweens.add({
      targets: l, alpha: 0.3, yoyo: true, repeat: -1,
      duration: Phaser.Math.Between(500, 1300), delay: Phaser.Math.Between(0, 800),
    });
    return l;
  }

  humo(x, y) {
    this.add.particles(x, y, 'copo', {
      speedY: { min: -40, max: -20 }, speedX: { min: -8, max: 14 },
      lifespan: 2600, scale: { start: 0.6, end: 2.4 }, alpha: { start: 0.45, end: 0 },
      tint: 0xb0b8c8, frequency: 180,
    }).setDepth(2000);
  }

  crearMuros() {
    [1, 2, 3].forEach((i) => {
      const px = NIVELES[i].puerta;
      let gy = 0, dm = Infinity;
      for (const p of this.puntosCamino) {
        const d = Math.abs(p.x - px);
        if (d < dm) { dm = d; gy = p.y; }
      }
      // Fila de árboles que forma la barrera
      for (let y = 20; y <= this.H + 40; y += 40) {
        if (Math.abs(y - gy) < 100) continue;
        const jit = ((y * 13) % 17) - 8;
        this.agregarArbol(px + jit, y, (y / 40) % 3 === 0 ? 'pino_grande' : 'pino', false);
      }
      this.muro(px, 0, gy - 78);
      this.muro(px, gy + 78, this.H);

      // Postes y puerta
      const g = this.add.graphics().setDepth(gy + 80);
      g.fillStyle(0x4a2c1a); g.fillRect(px - 10, gy - 92, 20, 18); g.fillRect(px - 10, gy + 74, 20, 18);
      g.fillStyle(0xffffff); g.fillEllipse(px, gy - 92, 24, 8); g.fillEllipse(px, gy + 74, 24, 8);

      const puerta = this.physics.add.staticImage(px, gy, 'puerta').setDepth(gy + 75);
      const candado = this.add.image(px, gy, 'candado').setDepth(gy + 76);
      const datos = { puerta, candado, x: px, y: gy };
      this.puertas[i] = datos;
      if (Progreso.desbloqueado(i) && Progreso.datos.puertasVistas.includes(i)) this.abrirPuerta(datos, true);
    });
  }

  muro(x, y0, y1) {
    const z = this.add.zone(x, (y0 + y1) / 2, 40, y1 - y0);
    this.physics.add.existing(z, true);
    this.muros.push(z);
  }

  agregarArbol(x, y, tipo, colision = true) {
    const a = this.add.image(x, y, tipo).setOrigin(0.5, 1).setDepth(y);
    a.fase = Math.random() * Math.PI * 2;
    a.colision = colision;
    this.arboles.push(a);
    this.sombras.fillStyle(0x8da2c0, 0.35);
    this.sombras.fillEllipse(x + 8, y - 2, a.width * 0.75, 14);
    if (colision) this.obstaculos.create(x, y - 6, 'particula').setDisplaySize(16, 12).setVisible(false).refreshBody();
    return a;
  }

  crearArboles() {
    const r = new Phaser.Math.RandomDataGenerator(['nochebuena']);
    const lejosDelCamino = (x, y, min) => this.todosPuntos.every((p) =>
      Math.abs(p.x - x) > min || Math.abs(p.y - y) > min || Phaser.Math.Distance.Between(p.x, p.y, x, y) > min);
    let colocados = 0, intentos = 0;
    while (colocados < 300 && intentos < 9000) {
      intentos++;
      const x = r.between(20, this.W - 20);
      const y = r.between(70, this.H + 20);
      if (!lejosDelCamino(x, y, 64)) continue;
      if (this.rectsEdificios.some((rc) => rc.contains(x, y))) continue;
      if (((x - 840) / 215) ** 2 + ((y - 930) / 130) ** 2 < 1) continue;
      if (MUROS_X.some((w) => Math.abs(x - w) < 46)) continue;
      if (this.arboles.some((a) => Math.abs(a.x - x) < 34 && Math.abs(a.y - y) < 30)) continue;
      const f = r.frac();
      const tipo = f < 0.16 ? 'pino_luces' : f < 0.36 ? 'pino_grande' : f < 0.6 ? 'pino_chico' : 'pino';
      this.agregarArbol(x, y, tipo, true);
      colocados++;
    }
  }

  crearDecoracion() {
    // Faroles a los lados del camino
    for (let i = 8; i < this.puntosCamino.length - 4; i += 20) {
      const p = this.puntosCamino[i];
      const sig = this.puntosCamino[i + 1];
      const ang = Math.atan2(sig.y - p.y, sig.x - p.x) + ((i / 20) % 2 ? Math.PI / 2 : -Math.PI / 2);
      const x = p.x + Math.cos(ang) * 46, y = p.y + Math.sin(ang) * 46;
      if (MUROS_X.some((w) => Math.abs(x - w) < 60)) continue;
      if (this.rectsEdificios.some((rc) => rc.contains(x, y))) continue;
      this.add.image(x, y, 'farol').setOrigin(0.5, 1).setDepth(y);
      this.luz(x, y - 58, 0xffd27a, 0.7, 2600); // se ve en la oscuridad
      const suelo = this.add.image(x, y, 'brillo').setTint(0xffd27a).setScale(1.3, 0.45).setAlpha(0.3)
        .setDepth(-55).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: suelo, alpha: 0.18, yoyo: true, repeat: -1, duration: 1400 });
      this.obstaculos.create(x, y - 4, 'particula').setDisplaySize(10, 8).setVisible(false).refreshBody();
    }
    // Muñecos de nieve
    [[250, 1270], [700, 1480], [1700, 1520], [2200, 300], [1000, 1080], [1460, 1060], [1880, 720], [140, 300]].forEach(([x, y]) => {
      this.add.image(x, y, 'munieco').setOrigin(0.5, 1).setDepth(y);
      this.sombras.fillStyle(0x8da2c0, 0.35); this.sombras.fillEllipse(x + 6, y - 2, 34, 10);
      this.obstaculos.create(x, y - 8, 'particula').setDisplaySize(26, 14).setVisible(false).refreshBody();
    });
  }

  crearRegalos() {
    const tomados = Progreso.datos.regalos;
    this.regalos = [];
    const r = new Phaser.Math.RandomDataGenerator(['regalos-escondidos']);
    const regiones = [[0, 620], [620, 1120], [1120, 1600], [1600, 2400], [0, 620]];
    regiones.forEach(([a, b], id) => {
      const candidatos = this.arboles.filter((t) => t.colision && !t.usado && t.x > a + 50 && t.x < b - 50 && t.y > 160 && t.y < 1150);
      if (!candidatos.length) return;
      const t = r.pick(candidatos);
      t.usado = true;
      if (tomados.includes(id)) return;
      const reg = this.add.image(t.x + 14, t.y - 2, 'regalo_' + (id % 4)).setScale(0.5).setOrigin(0.5, 1).setDepth(t.y - 1);
      reg.id = id;
      this.regalos.push(reg);
    });
    // Regalo especial en medio del lago congelado (¡hay que arriesgarse!)
    if (!tomados.includes(5)) {
      const reg = this.add.image(840, 940, 'regalo_3').setScale(0.6).setOrigin(0.5, 1).setDepth(940);
      reg.id = 5;
      this.regalos.push(reg);
      this.tweens.add({ targets: reg, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 700 });
    }
    // De vez en cuando un regalo escondido brilla un poquito
    this.time.addEvent({
      delay: 2200, loop: true,
      callback: () => {
        if (!this.regalos.length) return;
        const g = Phaser.Utils.Array.GetRandom(this.regalos);
        destello(this, g.x, g.y - 14);
      },
    });
  }

  crearJugador() {
    const pos = this.registry.get('posMapa') || { x: 230, y: 1120 };
    this.jugador = this.physics.add.sprite(pos.x, pos.y, 'operador').setOrigin(0.5, 1);
    this.jugador.body.setSize(18, 12).setOffset(7, 36);
    this.jugador.setCollideWorldBounds(true);
    this.physics.add.collider(this.jugador, this.obstaculos);
    this.physics.add.collider(this.jugador, this.muros);
    this.puertas.forEach((p) => p && this.physics.add.collider(this.jugador, p.puerta));
    this.cameras.main.startFollow(this.jugador, true, 0.09, 0.09);
    this.sombraJugador = this.add.ellipse(pos.x, pos.y, 22, 7, 0x6f84a5, 0.45).setDepth(-40);
  }

  crearClima() {
    this.nieve = crearNieve(this, { profundidad: 3000 });
    this.rachaDer = this.add.particles(0, 0, 'linea', {
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-60, 0, 20, 540) },
      speedX: { min: 500, max: 750 }, lifespan: 1800, alpha: { start: 0.6, end: 0 }, frequency: 70, emitting: false,
    }).setScrollFactor(0).setDepth(3001);
    this.rachaIzq = this.add.particles(0, 0, 'linea', {
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(1000, 0, 20, 540) },
      speedX: { min: -750, max: -500 }, lifespan: 1800, alpha: { start: 0.6, end: 0 }, frequency: 70, emitting: false,
    }).setScrollFactor(0).setDepth(3001);
    this.add.image(480, 270, 'vineta').setScrollFactor(0).setDepth(3100);
  }

  crearHUD() {
    const fijo = (o) => o.setScrollFactor(0).setDepth(4000);
    fijo(this.add.rectangle(480, 25, 960, 50, 0x07122b, 0.92));
    fijo(this.add.rectangle(480, 51, 960, 3, 0xffd60a, 0.6));
    fijo(titulo(this, 20, 24, 'Polo Norte', 30, '#ffffff').setOrigin(0, 0.5));

    fijo(txt(this, 330, 25, 'Llaves', 16, '#ffd60a'));
    this.iconosLlave = NIVELES.slice(0, 3).map((n, i) => {
      const l = fijo(this.add.image(395 + i * 46, 25, 'llave').setScale(0.8));
      if (!Progreso.tieneLlave(n.id)) l.setTint(0x333333).setAlpha(0.7);
      return l;
    });
    fijo(this.add.image(560, 25, 'estrella').setScale(0.6));
    fijo(txt(this, 600, 25, `${Progreso.totalEstrellas()}/${NIVELES.length * 3}`, 16));
    fijo(this.add.image(668, 24, 'regalo_0').setScale(0.45));
    this.textoRegalos = fijo(txt(this, 708, 25, '', 16));
    this.actualizarRegalos();
    fijo(txt(this, 940, 25, 'ESC: menú', 13, '#cccccc').setOrigin(1, 0.5));

    fijo(this.add.text(14, 524, 'Flechas / WASD o click para caminar   ·   ENTER para entrar', {
      fontFamily: FUENTE, fontSize: '13px', color: '#ffffff', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0, 1).setAlpha(0.8));

    // Aviso al acercarse a una zona
    this.aviso = fijo(this.add.container(480, 462));
    const fondo = this.add.rectangle(0, 0, 560, 70, 0x07122b, 0.9).setStrokeStyle(3, 0xffd60a);
    this.avisoNombre = txt(this, 0, -14, '', 22, '#ffd60a');
    this.avisoInfo = txt(this, 0, 16, '', 15, '#e0fbfc');
    this.aviso.add([fondo, this.avisoNombre, this.avisoInfo]).setVisible(false);
  }

  actualizarRegalos() {
    this.textoRegalos.setText(`${Progreso.datos.regalos.length}/${TOTAL_REGALOS}`);
  }

  crearControles() {
    this.teclas = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
    this.input.keyboard.on('keydown-ENTER', () => this.entrar());
    this.input.keyboard.on('keydown-SPACE', () => this.entrar());
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Menu'));
    // Para salir del agua: alternar izquierda y derecha
    ['LEFT', 'A'].forEach((k) => this.input.keyboard.on('keydown-' + k, () => this.pulsarHielo('L')));
    ['RIGHT', 'D'].forEach((k) => this.input.keyboard.on('keydown-' + k, () => this.pulsarHielo('R')));

    this.input.on('pointerdown', (p) => {
      if (this.estadoHielo === 'hundido') {
        this.pulsarHielo(p.x < 480 ? 'L' : 'R');
        return;
      }
      if (this.bloqueado) return;
      if (this.zonaCerca !== null) {
        const n = NIVELES[this.zonaCerca];
        if (Math.abs(p.worldX - n.x) < 110 && p.worldY < n.y + 20 && p.worldY > n.y - 240) {
          this.entrar();
          return;
        }
      }
      this.objetivo = { x: p.worldX, y: p.worldY };
    });
  }

  // ---------- PUERTAS ----------
  abrirPuerta(datos, instantaneo) {
    const quitar = () => {
      datos.puerta.setVisible(false);
      this.physics.world.disable(datos.puerta);
    };
    if (instantaneo) {
      datos.candado.setVisible(false);
      quitar();
      return;
    }
    Sonido.efecto('llave');
    chispas(this, datos.x, datos.y, 0xffd60a, 24);
    this.tweens.add({ targets: datos.candado, y: datos.y + 40, angle: 70, alpha: 0, duration: 700 });
    this.time.delayedCall(450, () => {
      Sonido.efecto('puerta');
      this.tweens.add({ targets: datos.puerta, scaleY: 0.05, alpha: 0, duration: 650, onComplete: quitar });
    });
  }

  revisarPuertasNuevas() {
    const nuevas = [1, 2, 3].filter((i) => Progreso.desbloqueado(i) && !Progreso.datos.puertasVistas.includes(i));
    if (!nuevas.length) return;
    this.bloqueado = true;
    this.time.delayedCall(700, () => this.animarPuerta(nuevas, 0));
  }

  animarPuerta(lista, k) {
    const cam = this.cameras.main;
    if (k >= lista.length) {
      cam.pan(this.jugador.x, this.jugador.y, 800, 'Sine.easeInOut', false, (c, prog) => {
        if (prog === 1) { cam.startFollow(this.jugador, true, 0.09, 0.09); this.bloqueado = false; }
      });
      return;
    }
    const i = lista[k];
    const datos = this.puertas[i];
    this.borrarNiebla(datos.x, datos.y, 1.6);
    cam.stopFollow();
    cam.pan(datos.x, datos.y, 1000, 'Sine.easeInOut', false, (c, prog) => {
      if (prog !== 1) return;
      this.abrirPuerta(datos, false);
      Radio.mostrar(`¡La llave abrió el camino hacia: ${NIVELES[i].nombre}!`);
      Progreso.datos.puertasVistas.push(i);
      Progreso.guardar();
      this.time.delayedCall(1700, () => this.animarPuerta(lista, k + 1));
    });
  }

  // ---------- ENTRAR A UNA ZONA ----------
  entrar() {
    if (this.bloqueado || this.zonaCerca === null) return;
    const i = this.zonaCerca;
    const n = NIVELES[i];
    this.bloqueado = true;
    Sonido.efecto('click');
    this.registry.set('posMapa', { x: n.entrada[0], y: n.entrada[1] + 14 });
    this.jugador.setVelocity(0, 0);
    this.cameras.main.fadeOut(350);
    this.time.delayedCall(370, () => this.scene.start(n.escena, { indice: i }));
  }

  actualizarAviso() {
    if (this.zonaCerca === null) {
      this.aviso.setVisible(false);
      return;
    }
    const n = NIVELES[this.zonaCerca];
    const e = Progreso.estrellas(n.id);
    let estadoLlave;
    if (n.id === 'fortaleza') estadoLlave = Progreso.datos.completo ? '¡Papá Noel rescatado!' : '¡Rescata a Papá Noel!';
    else estadoLlave = Progreso.tieneLlave(n.id) ? 'Llave: ENCONTRADA' : 'Llave: escondida aquí';
    this.avisoNombre.setText(`ENTER: entrar a ${n.nombre}`);
    this.avisoInfo.setText(`${n.mecanica}   ·   Estrellas ${e}/3   ·   ${estadoLlave}`);
    this.aviso.setVisible(true).setScale(0.8);
    this.tweens.add({ targets: this.aviso, scale: 1, duration: 200, ease: 'Back.easeOut' });
  }

  // ---------- CADA CUADRO ----------
  update(t, delta) {
    const dt = delta / 1000;
    this.actualizarViento(dt);

    // Árboles moviéndose con el viento
    for (const a of this.arboles) {
      a.rotation = Math.sin(t * 0.0016 + a.fase) * 0.015 + this.viento * 0.0007;
    }
    this.actualizarCamion(dt);
    this.actualizarNiebla();
    this.actualizarLobos(dt, t);

    if (this.estadoHielo === 'hundido') {
      this.actualizarHundido(dt, t);
      return;
    }
    if (this.estadoHielo === 'saliendo') return;

    // Movimiento
    let vx = 0, vy = 0;
    const k = this.teclas;
    if (!this.bloqueado) {
      if (k.LEFT.isDown || k.A.isDown) vx -= 1;
      if (k.RIGHT.isDown || k.D.isDown) vx += 1;
      if (k.UP.isDown || k.W.isDown) vy -= 1;
      if (k.DOWN.isDown || k.S.isDown) vy += 1;
      if (vx || vy) this.objetivo = null;
      else if (this.objetivo) {
        const dx = this.objetivo.x - this.jugador.x, dy = this.objetivo.y - this.jugador.y;
        const d = Math.hypot(dx, dy);
        if (d < 8) this.objetivo = null;
        else { vx = dx / d; vy = dy / d; }
      }
    }
    const largo = Math.hypot(vx, vy);
    const moviendo = largo > 0;
    if (moviendo) { vx /= largo; vy /= largo; }
    const metaVx = vx * 210 + (moviendo ? this.viento * 0.35 : 0);
    const metaVy = vy * 210;
    const sobreHielo = this.enLago(this.jugador.x, this.jugador.y);
    if (sobreHielo) {
      // En el hielo se patina: la velocidad cambia de a poco
      const v = this.jugador.body.velocity;
      const f = Math.min(1, dt * 2.2);
      this.jugador.setVelocity(v.x + (metaVx - v.x) * f, v.y + (metaVy - v.y) * f);
    } else {
      this.jugador.setVelocity(metaVx, metaVy);
    }
    this.revisarGrietas(sobreHielo, dt);
    if (vx) this.jugador.setFlipX(vx < 0);
    this.jugador.setAngle(moviendo ? Math.sin(t / 70) * 7 : 0);
    this.jugador.setDepth(this.jugador.y);
    this.sombraJugador.setPosition(this.jugador.x, this.jugador.y - 2);

    // Si caminando con click choca con algo, se detiene
    if (this.objetivo && this.prevPos) {
      const avance = Phaser.Math.Distance.Between(this.prevPos.x, this.prevPos.y, this.jugador.x, this.jugador.y);
      this.atascado = avance < 0.6 ? this.atascado + dt : 0;
      if (this.atascado > 0.35) { this.objetivo = null; this.atascado = 0; }
    }
    this.prevPos = { x: this.jugador.x, y: this.jugador.y };

    // Huellas en la nieve
    if (moviendo && (!this.ultimaHuella || Phaser.Math.Distance.Between(this.ultimaHuella.x, this.ultimaHuella.y, this.jugador.x, this.jugador.y) > 16)) {
      this.ultimaHuella = { x: this.jugador.x, y: this.jugador.y };
      this.pieHuella *= -1;
      if (this.pieHuella > 0) Sonido.efecto('pisada');
      const h = this.add.ellipse(this.jugador.x + this.pieHuella * 4, this.jugador.y - 2, 6, 8, 0x8fa5c4, 0.7).setDepth(-45);
      this.tweens.add({ targets: h, alpha: 0, duration: 5000, onComplete: () => h.destroy() });
    }

    // ¿Cerca de una zona?
    let cerca = null;
    NIVELES.forEach((n, i) => {
      if (Progreso.desbloqueado(i) &&
        Phaser.Math.Distance.Between(this.jugador.x, this.jugador.y, n.entrada[0], n.entrada[1]) < 70) cerca = i;
    });
    if (cerca !== this.zonaCerca) {
      this.zonaCerca = cerca;
      this.actualizarAviso();
    }

    // Regalos escondidos
    for (const reg of this.regalos.slice()) {
      if (Phaser.Math.Distance.Between(this.jugador.x, this.jugador.y, reg.x, reg.y - 6) < 30) {
        Phaser.Utils.Array.Remove(this.regalos, reg);
        Progreso.datos.regalos.push(reg.id);
        Progreso.guardar();
        Sonido.efecto('regalo');
        chispas(this, reg.x, reg.y - 12, 0xffd60a, 18);
        textoFlotante(this, reg.x, reg.y - 40, '¡Regalo escondido!', '#ffd60a');
        this.tweens.add({ targets: reg, y: reg.y - 50, scale: 0.9, alpha: 0, duration: 600, onComplete: () => reg.destroy() });
        this.actualizarRegalos();
        if (Progreso.datos.regalos.length === TOTAL_REGALOS) {
          Radio.mostrar('¡Encontraste TODOS los regalos escondidos del Polo Norte! Eres increíble.');
        }
      }
    }
  }

  // ---------- LAGO CONGELADO ----------
  enLago(x, y) {
    return ((x - 840) / 165) ** 2 + ((y - 930) / 90) ** 2 < 1;
  }

  // Si te quedas quieto sobre el hielo, se agrieta... y se rompe
  revisarGrietas(sobreHielo, dt) {
    if (!sobreHielo || this.bloqueado) {
      if (this.tiempoQuieto > 0) {
        this.tiempoQuieto = 0;
        this.etapaGrieta = 0;
        this.grietas.clear();
      }
      return;
    }
    const quieto = this.jugador.body.speed < 40;
    if (quieto) this.tiempoQuieto += dt;
    else this.tiempoQuieto = Math.max(0, this.tiempoQuieto - dt * 1.5);

    const etapa = Math.min(4, Math.floor(this.tiempoQuieto / 0.55));
    if (etapa !== this.etapaGrieta) {
      if (this.etapaGrieta === 0 && etapa > 0) {
        this.puntoGrieta = { x: this.jugador.x, y: this.jugador.y, semilla: Math.random() };
        textoFlotante(this, this.jugador.x, this.jugador.y - 60, '¡El hielo cruje! ¡Muévete!', '#8ecae6');
      }
      if (etapa > this.etapaGrieta) {
        Sonido.efecto('grieta');
        this.cameras.main.shake(120, 0.002 * etapa);
      }
      this.etapaGrieta = etapa;
      this.dibujarGrietas(etapa);
    }
    if (this.tiempoQuieto >= 2.4) this.romperHielo();
  }

  dibujarGrietas(etapa) {
    const g = this.grietas;
    g.clear();
    if (!etapa) return;
    const { x, y, semilla } = this.puntoGrieta;
    const r = new Phaser.Math.RandomDataGenerator([String(semilla)]);
    const rayos = 4 + etapa * 2;
    for (let i = 0; i < rayos; i++) {
      const ang = (i / rayos) * Math.PI * 2 + r.realInRange(-0.3, 0.3);
      const largo = (12 + etapa * 15) * r.realInRange(0.6, 1.1);
      const pts = [{ x, y }];
      for (let k = 1; k <= 3; k++) {
        const d = largo * k / 3;
        const a = ang + r.realInRange(-0.35, 0.35);
        pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.55 });
      }
      g.lineStyle(3, 0x3d7ea6, 0.7); g.strokePoints(pts);
      g.lineStyle(1.5, 0xffffff, 0.95); g.strokePoints(pts);
    }
    g.fillStyle(0x3d7ea6, 0.25 * etapa);
    g.fillEllipse(x, y, 16 + etapa * 10, 8 + etapa * 5);
  }

  romperHielo() {
    this.estadoHielo = 'hundido';
    this.bloqueado = true;
    this.objetivo = null;
    this.grietas.clear();
    this.tiempoQuieto = 0;
    this.etapaGrieta = 0;
    this.jugador.setVelocity(0, 0).setAngle(0);
    this.aviso.setVisible(false);

    const { x, y } = this.jugador;
    this.agujero = this.add.graphics().setDepth(y - 1);
    this.agujero.fillStyle(0xffffff, 0.9); this.agujero.fillEllipse(x, y, 66, 28);
    this.agujero.fillStyle(0x0b3d5c, 1); this.agujero.fillEllipse(x, y, 56, 22);
    this.agujero.fillStyle(0x15608a, 1); this.agujero.fillEllipse(x, y + 2, 44, 14);
    [[-34, -4], [30, -6], [-24, 10], [26, 9]].forEach(([dx, dy]) => {
      this.agujero.fillStyle(0xe3f4ff, 1);
      this.agujero.fillTriangle(x + dx - 6, y + dy, x + dx + 6, y + dy - 3, x + dx, y + dy + 5);
    });
    this.ondas = this.add.ellipse(x, y, 50, 18).setStrokeStyle(2, 0xffffff, 0.7).setDepth(y + 30);
    this.tweens.add({ targets: this.ondas, scaleX: 1.4, scaleY: 1.4, alpha: 0, duration: 700, repeat: -1 });

    // El operador queda metido en el agua hasta la cintura
    this.baseHundido = y + 18;
    this.jugador.y = this.baseHundido;
    this.jugador.setCrop(0, 0, 32, 30);

    Sonido.efecto('chapuzon');
    chispas(this, x, y - 10, 0x8ecae6, 30, 'copo');
    this.cameras.main.shake(280, 0.012);
    Radio.mostrar('¡El hielo se rompió! Alterna ← y → muy rápido para salir del agua helada.', 3500);

    this.mash = { progreso: 30, ultima: null, tiempo: 6 };
    this.panelHielo.setVisible(true).setScale(0.6);
    this.tweens.add({ targets: this.panelHielo, scale: 1, duration: 250, ease: 'Back.easeOut' });
  }

  crearPanelHielo() {
    const fijo = (o) => o.setScrollFactor(0);
    this.frio = fijo(this.add.rectangle(480, 270, 960, 540, 0x4cc9f0, 0).setDepth(4400));
    const c = fijo(this.add.container(480, 418).setDepth(4500));
    const fondo = this.add.rectangle(0, 0, 560, 190, 0x07122b, 0.93).setStrokeStyle(4, 0x8ecae6);
    const t1 = titulo(this, 0, -66, '¡Te hundes en el agua helada!', 34, '#caf0f8');
    const t2 = txt(this, 0, -30, 'Alterna  ←  →  ←  →  lo más rápido que puedas', 16, '#ffffff');
    this.teclaIzq = this.add.container(-70, 18);
    this.teclaIzq.add([this.add.rectangle(0, 0, 60, 46, 0xffffff).setStrokeStyle(3, 0x3d7ea6), txt(this, 0, 0, '←', 28, '#0b2545').setStroke('#000', 0)]);
    this.teclaDer = this.add.container(70, 18);
    this.teclaDer.add([this.add.rectangle(0, 0, 60, 46, 0xffffff).setStrokeStyle(3, 0x3d7ea6), txt(this, 0, 0, '→', 28, '#0b2545').setStroke('#000', 0)]);
    const barraFondo = this.add.rectangle(0, 66, 440, 22, 0x000000, 0.6).setStrokeStyle(2, 0xffffff);
    this.barraHielo = this.add.rectangle(-218, 66, 0, 16, 0x4cc9f0).setOrigin(0, 0.5);
    this.tiempoHielo = txt(this, 250, 18, '', 18, '#ffd60a');
    c.add([fondo, t1, t2, this.teclaIzq, this.teclaDer, barraFondo, this.barraHielo, this.tiempoHielo]);
    c.setVisible(false);
    this.panelHielo = c;
  }

  pulsarHielo(lado) {
    if (this.estadoHielo !== 'hundido') return;
    const tecla = lado === 'L' ? this.teclaIzq : this.teclaDer;
    this.tweens.add({ targets: tecla, scale: 0.85, yoyo: true, duration: 60 });
    if (lado === this.mash.ultima) {
      this.mash.progreso = Math.max(0, this.mash.progreso - 3); // hay que ALTERNAR
      return;
    }
    this.mash.ultima = lado;
    this.mash.progreso = Math.min(100, this.mash.progreso + 8);
    Sonido.tono(400 + this.mash.progreso * 6, 0.05, 'square', 0.035);
    this.jugador.setAngle(lado === 'L' ? -12 : 12);
    chispas(this, this.jugador.x + (lado === 'L' ? -14 : 14), this.baseHundido - 14, 0xcaf0f8, 4, 'copo');
    if (this.mash.progreso >= 100) this.salirDelAgua();
  }

  actualizarHundido(dt, t) {
    const m = this.mash;
    m.progreso = Math.max(0, m.progreso - 22 * dt);
    m.tiempo -= dt;
    this.barraHielo.width = 436 * m.progreso / 100;
    this.barraHielo.fillColor = m.progreso > 70 ? 0x80ffdb : m.progreso > 35 ? 0x4cc9f0 : 0xff6b6b;
    this.tiempoHielo.setText(Math.max(0, m.tiempo).toFixed(1) + ' s');
    this.frio.setAlpha((1 - m.tiempo / 6) * 0.35);
    this.jugador.y = this.baseHundido + Math.sin(t / 120) * 2;
    this.jugador.setVelocity(0, 0);

    if (m.tiempo <= 0) this.hundirse();
  }

  // Punto de la orilla más cercano, por fuera del lago
  puntoOrilla() {
    const ang = Math.atan2((this.jugador.y - 930) / 95, (this.jugador.x - 840) / 172);
    return { x: 840 + Math.cos(ang) * 215, y: 930 + Math.sin(ang) * 128 };
  }

  terminarHielo() {
    this.panelHielo.setVisible(false);
    this.frio.setAlpha(0);
    this.jugador.setCrop();
    this.tweens.killTweensOf(this.ondas);
    this.ondas.destroy();
    const agujero = this.agujero;
    this.tweens.add({ targets: agujero, alpha: 0, delay: 3000, duration: 1500, onComplete: () => agujero.destroy() });
  }

  salirDelAgua() {
    if (this.estadoHielo !== 'hundido') return;
    this.estadoHielo = 'saliendo';
    this.terminarHielo();
    const destino = this.puntoOrilla();
    Sonido.efecto('salto');
    chispas(this, this.jugador.x, this.jugador.y - 20, 0x8ecae6, 24, 'copo');
    this.tweens.add({
      targets: this.jugador, x: destino.x, y: destino.y, angle: 360, duration: 650, ease: 'Quad.easeOut',
      onComplete: () => this.recuperarse('¡Fiu! ¡Qué frío! Saliste del agua.'),
    });
  }

  hundirse() {
    this.estadoHielo = 'saliendo';
    this.panelHielo.setVisible(false);
    Sonido.efecto('chapuzon');
    const crop = { h: 30 };
    this.tweens.add({ targets: crop, h: 0, duration: 700, onUpdate: () => this.jugador.setCrop(0, 0, 32, crop.h) });
    this.time.delayedCall(750, () => {
      this.cameras.main.fadeOut(500, 200, 230, 255);
      this.time.delayedCall(520, () => {
        const destino = this.puntoOrilla();
        this.terminarHielo();
        this.jugador.setPosition(destino.x, destino.y);
        this.cameras.main.fadeIn(600);
        Radio.mostrar('¡Brrr! Te hundiste y el Duende Pimiento te sacó con su caña de pescar. ¡No te quedes quieto sobre el hielo!', 5000);
        this.recuperarse('¡Brrr!');
      });
    });
  }

  recuperarse(mensaje) {
    this.jugador.setAngle(0).setTint(0x9fd8ff);
    textoFlotante(this, this.jugador.x, this.jugador.y - 60, mensaje, '#caf0f8');
    this.time.delayedCall(2500, () => this.jugador.clearTint());
    this.estadoHielo = 'normal';
    this.bloqueado = false;
    this.zonaCerca = null;
  }

  actualizarViento(dt) {
    this.proxRafaga -= dt;
    if (this.proxRafaga <= 0) {
      this.rafagaRestante = Phaser.Math.FloatBetween(2.5, 4);
      Sonido.efecto('viento');
      this.vientoObjetivo = (Math.random() < 0.5 ? -1 : 1) * Phaser.Math.Between(90, 160);
      this.proxRafaga = this.rafagaRestante + Phaser.Math.FloatBetween(5, 9);
    }
    if (this.rafagaRestante > 0) {
      this.rafagaRestante -= dt;
      if (this.rafagaRestante <= 0) this.vientoObjetivo = 0;
    }
    this.viento += (this.vientoObjetivo - this.viento) * Math.min(1, dt * 2);
    this.nieve.gravityX = this.viento * 0.5;

    const der = this.viento > 60, izq = this.viento < -60;
    if (der !== this.rachaDer.emitting) der ? this.rachaDer.start() : this.rachaDer.stop();
    if (izq !== this.rachaIzq.emitting) izq ? this.rachaIzq.start() : this.rachaIzq.stop();
  }
}
