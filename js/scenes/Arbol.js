// NIVEL 3 — Árbol Gigante: escala por las ramas hasta la estrella de la punta.
// LLAVE: a media altura hay una rama escondida detrás de un montón de hojas.
class ArbolScene extends Phaser.Scene {
  constructor() { super('Arbol'); }

  init(datos) { this.indice = datos.indice ?? 2; }

  create() {
    const ALTO = 2600;
    this.ALTO = ALTO;
    this.cameras.main.fadeIn(400);
    this.physics.world.gravity.y = 1300;
    this.physics.world.setBounds(0, 0, 960, ALTO);
    this.cameras.main.setBounds(0, 0, 960, ALTO);

    this.jugando = false;
    this.terminado = false;
    this.llaveObtenida = false;
    this.vidas = 3;
    this.tiempo = 100;
    this.invulnerable = false;
    this.proxBola = 1;
    this.viento = 0;
    this.cambioViento = 0;
    this.avisoViento = false;

    this.add.image(480, 270, 'cielo').setScrollFactor(0).setDepth(-100);
    this.add.image(810, 110, 'luna').setScrollFactor(0).setDepth(-99);
    this.dibujarArbol();

    // Suelo
    this.add.tileSprite(480, ALTO - 40, 960, 80, 'suelo_nieve').setDepth(2);
    const suelo = this.add.rectangle(480, ALTO - 20, 960, 40, 0x000000, 0);
    this.physics.add.existing(suelo, true);
    for (let i = 0; i < 4; i++) this.add.image(330 + i * 90, ALTO - 72, 'regalo_' + i).setDepth(3);

    // Ramas generadas hacia arriba (cada partida cambia)
    this.plataformas = this.physics.add.staticGroup();
    const principales = [];
    let x = 480, y = ALTO - 150;
    while (y > 330) {
      x = Phaser.Math.Clamp(x + Phaser.Math.Between(-200, 200), 100, 860);
      principales.push(this.crearRama(x, y));
      if (Math.random() < 0.3) {
        const x2 = x < 480 ? x + Phaser.Math.Between(300, 400) : x - Phaser.Math.Between(300, 400);
        this.crearRama(Phaser.Math.Clamp(x2, 100, 860), y - 50);
      }
      y -= 115;
    }

    // Cima: una fila de ramas y la estrella
    this.metaY = y;
    for (let mx = 80; mx <= 880; mx += 150) this.crearRama(mx, y).esMeta = true;
    const estrella = this.add.image(480, y - 90, 'estrella_grande').setDepth(4);
    this.tweens.add({ targets: estrella, angle: 360, duration: 9000, repeat: -1 });
    this.tweens.add({ targets: estrella, scale: 1.12, yoyo: true, repeat: -1, duration: 700 });
    txt(this, 480, y - 160, '¡LA CIMA!', 24, '#ffd60a').setDepth(4);

    this.esconderLlave(principales);

    // Operador
    this.jugador = this.physics.add.sprite(480, ALTO - 90, 'operador').setDepth(10);
    this.jugador.setCollideWorldBounds(true);
    this.jugador.body.setSize(20, 44).setOffset(6, 4);
    this.physics.add.collider(this.jugador, suelo);
    this.physics.add.collider(this.jugador, this.plataformas, (j, p) => {
      if (p.esMeta && this.jugando && (j.body.blocked.down || j.body.touching.down)) this.ganar();
    });
    this.cameras.main.startFollow(this.jugador, true, 0.1, 0.1);

    // Adornos que caen
    this.bolas = this.physics.add.group();
    this.physics.add.overlap(this.jugador, this.bolas, (j, b) => this.golpe(b));

    this.teclas = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE');
    crearNieve(this);
    const racha = (x, min, max) => this.add.particles(0, 0, 'linea', {
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(x, 60, 20, 480) },
      speedX: { min, max }, lifespan: 1800, alpha: { start: 0.6, end: 0 }, frequency: 60, emitting: false,
    }).setScrollFactor(0).setDepth(701);
    this.rachaDer = racha(-60, 500, 750);
    this.rachaIzq = racha(1000, -750, -500);
    this.add.image(480, 270, 'vineta').setScrollFactor(0).setDepth(750);

    this.hud = new HUD(this, 3);
    this.hud.vidas(3);
    this.textoViento = txt(this, 480, 64, '', 22, '#8ecae6').setScrollFactor(0).setDepth(900);
    teclaSalir(this);

    this.physics.pause();
    mostrarIntro(this, 'Árbol Gigante', [
      'Sube por las ramas hasta la estrella de la punta.',
      '← → (o A / D) para moverte. ↑, W o ESPACIO para saltar.',
      'Esquiva los adornos que caen y aguanta el viento.',
      `Tienes ${this.tiempo} segundos.`,
      '',
      'LLAVE ESCONDIDA: a media altura hay una rama',
      'oculta detrás de las hojas. ¡Búscala!',
    ], () => {
      this.jugando = true;
      this.physics.resume();
    });
  }

  dibujarArbol() {
    const g = this.add.graphics().setDepth(-50);
    const capas = 13;
    for (let i = 0; i < capas; i++) {
      const y0 = 120 + i * 190;
      const y1 = y0 + 280;
      const ancho = Math.min(560, 130 + i * 36);
      g.fillStyle(i % 2 ? 0x16402c : 0x1b4d35, 1);
      g.fillTriangle(480, y0, 480 + ancho, y1, 480 - ancho, y1);
      g.fillStyle(0x0f2e20, 0.6);
      g.fillTriangle(480, y0 + 30, 480 + ancho, y1, 480 + ancho * 0.4, y1);
      // nieve en el borde de cada capa
      g.fillStyle(0xf3f8ff, 0.95);
      for (let x = 480 - ancho + 20; x < 480 + ancho - 10; x += 36) g.fillEllipse(x, y1 - 6, 30, 9);
      // guirnalda dorada
      g.fillStyle(0xffd60a, 0.9);
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        const gx = 480 - ancho * 0.75 + t * ancho * 1.5;
        const gy = y1 - 90 + Math.sin(Math.PI * t) * 34 - t * 20;
        g.fillCircle(gx, gy, 3);
      }
    }
    // Luces que titilan
    const cols = [0xff595e, 0xffca3a, 0x8ac926, 0x4cc9f0, 0xff99c8];
    for (let i = 0; i < 70; i++) {
      const y = Phaser.Math.Between(200, this.ALTO - 120);
      const capa = (y - 120) / 2600;
      const ancho = Math.min(520, 120 + capa * 13 * 36);
      const x = 480 + Phaser.Math.FloatBetween(-1, 1) * ancho * 0.8;
      const col = Phaser.Utils.Array.GetRandom(cols);
      this.add.circle(x, y, 4, col).setDepth(-49);
      const b = this.add.image(x, y, 'brillo').setTint(col).setScale(0.25).setBlendMode(Phaser.BlendModes.ADD).setDepth(-48);
      this.tweens.add({ targets: b, alpha: 0.15, yoyo: true, repeat: -1, duration: Phaser.Math.Between(400, 1200), delay: Phaser.Math.Between(0, 1000) });
    }
  }

  crearRama(x, y) {
    const p = this.plataformas.create(x, y, 'rama').setDepth(5);
    p.body.checkCollision.down = false;
    p.body.checkCollision.left = false;
    p.body.checkCollision.right = false;
    return p;
  }

  esconderLlave(principales) {
    const medias = principales.filter((p) => p.y > 1100 && p.y < 1700);
    const base = Phaser.Utils.Array.GetRandom(medias.length ? medias : principales);
    const x2 = base.x < 480 ? Math.min(base.x + 270, 880) : Math.max(base.x - 270, 80);
    const y2 = base.y - 80;
    this.crearRama(x2, y2);
    const { llave, brillo } = crearLlaveBrillante(this, x2, y2 - 34, 6);
    this.llave = llave;
    this.brilloLlave = brillo;
    // Montón de hojas que tapa la llave (se vuelve transparente si te acercas)
    this.follaje = this.add.image(x2, y2 - 30, 'follaje').setDepth(20).setAlpha(0.97);
    this.time.addEvent({
      delay: 4000, loop: true,
      callback: () => { if (!this.llaveObtenida && this.jugando) destello(this, x2, y2 - 60); },
    });
  }

  update(t, delta) {
    if (!this.jugando) return;
    const dt = delta / 1000;

    this.tiempo -= dt;
    if (this.tiempo <= 0) {
      this.tiempo = 0;
      terminarNivel(this, this.indice, false, 0, 'Se acabó el tiempo.');
      return;
    }

    const k = this.teclas;
    let vx = 0;
    if (k.LEFT.isDown || k.A.isDown) vx -= 240;
    if (k.RIGHT.isDown || k.D.isDown) vx += 240;
    if (vx) this.jugador.setFlipX(vx < 0);

    // Viento a media altura
    const enZona = this.jugador.y < 1750 && this.jugador.y > 950;
    if (enZona) {
      if (!this.avisoViento) {
        this.avisoViento = true;
        Radio.mostrar('¡Ráfagas de viento helado en el árbol! Agárrate bien.');
      }
      this.cambioViento -= dt;
      if (this.cambioViento <= 0) {
        this.viento = this.viento > 0 ? -130 : 130;
        Sonido.efecto('viento');
        this.cambioViento = 2.5;
      }
    } else {
      this.viento = 0;
    }
    this.jugador.setVelocityX(vx + this.viento);
    this.textoViento.setText(this.viento > 0 ? 'VIENTO ≫≫≫' : this.viento < 0 ? '≪≪≪ VIENTO' : '');
    const der = this.viento > 0, izq = this.viento < 0;
    if (der !== this.rachaDer.emitting) der ? this.rachaDer.start() : this.rachaDer.stop();
    if (izq !== this.rachaIzq.emitting) izq ? this.rachaIzq.start() : this.rachaIzq.stop();

    const b = this.jugador.body;
    const enRama = b.blocked.down || b.touching.down;
    if (enRama && !this.estabaEnRama && b.velocity.y >= 0) Sonido.efecto('aterrizar');
    this.estabaEnRama = enRama;
    if ((b.blocked.down || b.touching.down) && (k.UP.isDown || k.W.isDown || k.SPACE.isDown)) {
      this.jugador.setVelocityY(-660);
      Sonido.efecto('salto');
    }

    // Adornos que caen
    const cam = this.cameras.main;
    this.proxBola -= dt;
    if (this.proxBola <= 0) {
      const bola = this.bolas.create(Phaser.Math.Between(40, 920), cam.scrollY - 20, 'bola').setDepth(9);
      bola.setTint(Phaser.Utils.Array.GetRandom([0xe63946, 0xffd60a, 0x3a86ff, 0x9d4edd, 0x38b000]));
      bola.body.setAllowGravity(false);
      bola.setVelocityY(Phaser.Math.Between(170, 290));
      bola.setAngularVelocity(Phaser.Math.Between(-200, 200));
      this.proxBola = Phaser.Math.FloatBetween(0.5, 1.0);
    }
    for (const bola of this.bolas.getChildren().slice()) {
      if (bola.y > cam.scrollY + 620) bola.destroy();
    }

    // Llave escondida
    if (!this.llaveObtenida) {
      const d = Phaser.Math.Distance.Between(this.jugador.x, this.jugador.y, this.llave.x, this.llave.y);
      this.follaje.setAlpha(d < 140 ? 0.35 : 0.97);
      if (d < 34) {
        this.llaveObtenida = true;
        Sonido.efecto('llave');
        chispas(this, this.llave.x, this.llave.y, 0xffd60a, 24);
        textoFlotante(this, this.llave.x, this.llave.y - 30, '¡LLAVE!', '#ffd60a');
        this.llave.destroy();
        this.brilloLlave.destroy();
        this.hud.llaveObtenida();
        Radio.mostrar('¡Encontraste la llave escondida entre las hojas! Ahora sube a la estrella.');
      }
    }

    const baseY = this.ALTO - 64;
    const altura = Math.max(0, Math.floor((baseY - this.jugador.y) / 20));
    const total = Math.floor((baseY - this.metaY) / 20);
    this.hud.texto(`Altura: ${Math.min(altura, total)} / ${total} m`, `Tiempo: ${Math.ceil(this.tiempo)}`);
  }

  golpe(bola) {
    if (this.invulnerable || !this.jugando) return;
    chispas(this, bola.x, bola.y, bola.tintTopLeft);
    bola.destroy();
    Sonido.efecto('vidrio');
    this.vidas--;
    this.hud.vidas(this.vidas);
    Sonido.efecto('golpe');
    this.cameras.main.shake(200, 0.012);
    textoFlotante(this, this.jugador.x, this.jugador.y - 40, '¡Clonk!', '#ff6b6b');
    this.jugador.setVelocityY(150);
    if (this.vidas <= 0) {
      terminarNivel(this, this.indice, false, 0, 'Demasiados adornos en la cabeza.');
      return;
    }
    this.invulnerable = true;
    this.tweens.add({
      targets: this.jugador, alpha: 0.2, yoyo: true, repeat: 5, duration: 100,
      onComplete: () => { this.jugador.setAlpha(1); this.invulnerable = false; },
    });
  }

  ganar() {
    Radio.mostrar(this.llaveObtenida ? '¡Llegaste a la estrella con la llave!' : 'Llegaste a la cima... pero te faltó la llave escondida.');
    terminarNivel(this, this.indice, true, this.vidas, `Llegaste a la estrella con ${Math.ceil(this.tiempo)} segundos de sobra.`);
  }
}
