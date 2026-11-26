// JEFE FINAL — Fortaleza del Gruñón: esquiva el carbón y lánzale bolas de nieve.
// Al vencerlo suelta la llave de la jaula: recógela y libera a Papá Noel.
class FortalezaScene extends Phaser.Scene {
  constructor() { super('Fortaleza'); }

  init(datos) { this.indice = datos.indice ?? 3; }

  create() {
    this.cameras.main.fadeIn(400);
    this.physics.world.gravity.y = 0;
    this.SUELO = 480;
    this.jugando = false;
    this.terminado = false;
    this.llaveObtenida = false;
    this.vidas = 3;
    this.vidaMax = 14;
    this.vidaJefe = this.vidaMax;
    this.invulnerable = false;
    this.enfriamiento = 0;
    this.proxAtaque = 1.6;
    this.ataques = 0;
    this.fase = 1;
    this.estado = 'pelea'; // pelea → llave → jaula → fin

    this.dibujarSala();

    // Papá Noel en la jaula
    this.santa = this.add.image(860, this.SUELO - 8, 'santa').setOrigin(0.5, 1).setScale(1.5).setDepth(5);
    this.jaula = this.add.image(860, this.SUELO, 'jaula').setOrigin(0.5, 1).setDepth(6);
    this.tweens.add({ targets: this.santa, angle: { from: -4, to: 4 }, yoyo: true, repeat: -1, duration: 500 });

    // El Gruñón en el balcón
    this.jefe = this.physics.add.image(480, 172, 'grunon').setOrigin(0.5, 1).setScale(1.7).setDepth(8);
    this.jefe.body.setSize(40, 60).setOffset(8, 10);

    // Operador
    this.jugador = this.physics.add.sprite(300, this.SUELO - 24, 'operador').setDepth(10);
    this.jugador.body.setSize(20, 44).setOffset(6, 4);
    this.jugador.setCollideWorldBounds(true);

    this.bolas = this.physics.add.group();
    this.carbones = this.physics.add.group();
    this.physics.add.overlap(this.jefe, this.bolas, (j, b) => this.golpeJefe(b));
    this.physics.add.overlap(this.jugador, this.carbones, (j, c) => this.golpeJugador(c));

    this.teclas = this.input.keyboard.addKeys('LEFT,RIGHT,A,D,SPACE,UP,W');
    this.input.on('pointerdown', () => this.lanzar());

    crearNieve(this, { frecuencia: 120, escala: 0.7 });
    this.add.image(480, 270, 'vineta').setDepth(750);

    this.hud = new HUD(this, 3);
    this.hud.vidas(3);
    this.hud.texto('', 'ESPACIO: lanzar');
    this.hud.centro.setY(22).setText('EL GRUÑÓN').setColor('#e0aaff');
    this.add.rectangle(480, 48, 304, 16, 0x000000, 0.7).setStrokeStyle(2, 0xe0aaff).setDepth(900);
    this.barra = this.add.rectangle(330, 48, 300, 12, 0x9d4edd).setOrigin(0, 0.5).setDepth(901);
    teclaSalir(this);

    this.physics.pause();
    mostrarIntro(this, 'Fortaleza del Gruñón', [
      '¡Por fin encontraste al Gruñón y a Papá Noel!',
      '← → (o A / D) para moverte.',
      'ESPACIO, ↑ o CLICK para lanzar bolas de nieve.',
      'Esquiva el carbón que te tira desde el balcón.',
      '',
      'Cuando lo venzas soltará la llave de la jaula:',
      '¡recógela y libera a Papá Noel!',
    ], () => {
      this.jugando = true;
      this.physics.resume();
      this.moverJefe();
      this.burbuja('¡Nadie me quitará a Papá Noel!');
    });
  }

  dibujarSala() {
    const g = this.add.graphics().setDepth(-50);
    // Muro de piedra
    g.fillGradientStyle(0x1b1035, 0x1b1035, 0x2b2d42, 0x2b2d42, 1);
    g.fillRect(0, 0, 960, 540);
    g.lineStyle(2, 0x000000, 0.25);
    for (let y = 0; y < 480; y += 30) {
      g.lineBetween(0, y, 960, y);
      for (let x = (y / 30) % 2 ? 0 : 30; x < 960; x += 60) g.lineBetween(x, y, x, y + 30);
    }
    // Ventanas en arco con la luna
    [[160, 250], [800, 250]].forEach(([x, y]) => {
      g.fillStyle(0x14224d); g.fillRect(x - 50, y - 40, 100, 120); g.fillCircle(x, y - 40, 50);
      g.fillStyle(0xfff6d5, 0.9); g.fillCircle(x + 18, y - 30, 14);
      g.lineStyle(6, 0x3c3f58); g.strokeRect(x - 50, y - 40, 100, 120);
      g.lineBetween(x, y - 90, x, y + 80); g.lineBetween(x - 50, y + 20, x + 50, y + 20);
      g.fillStyle(0xffffff, 0.9); g.fillRect(x - 54, y + 78, 108, 8);
    });
    // Estandartes morados
    [330, 630].forEach((x) => {
      g.fillStyle(0x5a189a); g.fillRect(x - 30, 200, 60, 140); g.fillTriangle(x - 30, 340, x + 30, 340, x, 370);
      g.fillStyle(0xffd60a); g.fillCircle(x, 260, 14);
      g.fillStyle(0x5a189a); g.fillRect(x - 8, 262, 16, 3);
    });
    // Antorchas
    [[250, 330], [710, 330]].forEach(([x, y]) => {
      g.fillStyle(0x3d2b1f); g.fillRect(x - 4, y, 8, 30);
      const fuego = this.add.image(x, y - 6, 'brillo').setTint(0xc77dff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setDepth(-40);
      this.tweens.add({ targets: fuego, scale: 0.75, alpha: 0.6, yoyo: true, repeat: -1, duration: 160 });
      this.add.particles(x, y - 4, 'copo', {
        speedY: { min: -60, max: -30 }, speedX: { min: -10, max: 10 }, lifespan: 600,
        scale: { start: 0.9, end: 0 }, tint: [0xc77dff, 0xe0aaff, 0xffffff], blendMode: 'ADD', frequency: 40,
      }).setDepth(-39);
    });
    // Carámbanos del techo
    g.fillStyle(0xcaf0f8, 0.9);
    for (let x = 0; x < 960; x += 22) g.fillTriangle(x, 0, x + 14, 0, x + 7, 18 + (x * 7) % 26);
    // Balcón
    g.fillStyle(0x22223b); g.fillRect(40, 172, 880, 22);
    g.fillStyle(0x4a4e69); g.fillRect(40, 172, 880, 5);
    g.fillStyle(0x22223b);
    for (let x = 60; x < 920; x += 40) g.fillRect(x, 194, 8, 26);
    g.fillRect(40, 216, 880, 8);
    g.fillStyle(0xffffff, 0.9); g.fillRect(40, 168, 880, 5);
    // Suelo
    g.fillStyle(0x3c3f58); g.fillRect(0, this.SUELO, 960, 60);
    g.fillStyle(0xe3ecf7); g.fillRect(0, this.SUELO, 960, 6);
  }

  moverJefe() {
    if (this.estado !== 'pelea') return;
    const dur = this.fase === 1 ? Phaser.Math.Between(1300, 1900) : Phaser.Math.Between(800, 1200);
    const destino = Phaser.Math.Between(110, 850);
    this.jefe.setFlipX(destino < this.jefe.x);
    this.tweens.add({ targets: this.jefe, x: destino, duration: dur, ease: 'Sine.easeInOut', onComplete: () => this.moverJefe() });
  }

  burbuja(texto, ms = 2200) {
    if (this.globo) this.globo.destroy();
    const t = this.add.text(0, 0, texto, {
      fontFamily: FUENTE, fontSize: '16px', color: '#240046', backgroundColor: '#ffffff',
      padding: { x: 10, y: 6 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(800);
    this.globo = t;
    this.time.delayedCall(ms, () => { if (this.globo === t) { t.destroy(); this.globo = null; } });
  }

  lanzar() {
    if (!this.jugando || this.estado !== 'pelea' || this.enfriamiento > 0) return;
    const b = this.bolas.create(this.jugador.x, this.jugador.y - 30, 'bolanieve').setDepth(9);
    b.setVelocityY(-680);
    this.enfriamiento = 0.35;
    Sonido.efecto('lanzar');
  }

  atacar() {
    this.ataques++;
    Sonido.efecto('jefe');
    this.tweens.add({ targets: this.jefe, scaleY: 1.5, yoyo: true, duration: 120 });
    const lluvia = this.fase === 2 && this.ataques % 4 === 0;
    if (this.ataques % 3 === 0) Sonido.efecto('risa');
    if (lluvia) {
      this.burbuja('¡LLUVIA DE CARBÓN!', 1500);
      for (let i = 0; i < 7; i++) {
        const x = 80 + i * 130 + Phaser.Math.Between(-30, 30);
        this.time.delayedCall(i * 90, () => this.soltarCarbon(x, 0, -20));
      }
      return;
    }
    const cantidad = this.fase === 1 ? 1 : 3;
    for (let i = 0; i < cantidad; i++) {
      const objetivo = this.jugador.x + (i - (cantidad - 1) / 2) * 90;
      this.soltarCarbon(this.jefe.x, (objetivo - this.jefe.x) / 1.15, this.jefe.y - 50);
    }
  }

  soltarCarbon(x, vx, y) {
    const c = this.carbones.create(x, y, 'carbon').setDepth(9);
    c.setVelocity(vx, 0);
    c.body.setGravityY(420);
    c.setAngularVelocity(Phaser.Math.Between(-300, 300));
  }

  golpeJefe(bola) {
    if (this.estado !== 'pelea') return;
    bola.destroy();
    this.vidaJefe--;
    Sonido.efecto('splat');
    if (Math.random() < 0.4) Sonido.efecto('grunido');
    chispas(this, bola.x, bola.y, 0xffffff, 16, 'copo');
    this.jefe.setTint(0xff9999);
    this.time.delayedCall(120, () => this.jefe.clearTint());
    this.tweens.add({ targets: this.barra, displayWidth: 300 * this.vidaJefe / this.vidaMax, duration: 200 });
    if (this.vidaJefe === Math.floor(this.vidaMax / 2)) {
      this.fase = 2;
      this.burbuja('¡GRRR! ¡Ahora sí me enojé!');
      Sonido.efecto('risa');
      Radio.mostrar('¡El Gruñón está furioso! Ahora lanza más carbón. ¡No te detengas!');
      this.cameras.main.shake(300, 0.008);
    }
    if (this.vidaJefe <= 0) this.derrotarJefe();
  }

  derrotarJefe() {
    this.estado = 'llave';
    Sonido.efecto('victoria');
    this.carbones.clear(true, true);
    this.tweens.killTweensOf(this.jefe);
    this.burbuja('¡Me las pagarás! ¡Volveré la próxima Navidad!', 2600);
    chispas(this, this.jefe.x, this.jefe.y - 50, 0xc77dff, 40);

    // Suelta la llave
    const { llave, brillo } = crearLlaveBrillante(this, this.jefe.x, this.jefe.y - 50, 12);
    this.llave = llave;
    this.brilloLlave = brillo;
    this.tweens.add({ targets: [llave, brillo], y: this.SUELO - 16, duration: 900, ease: 'Bounce.easeOut' });

    // Huye corriendo
    this.tweens.add({
      targets: this.jefe, y: this.jefe.y - 40, duration: 300, yoyo: true,
      onComplete: () => {
        this.jefe.setFlipX(false);
        this.tweens.add({ targets: this.jefe, x: 1100, duration: 1400, ease: 'Sine.easeIn' });
      },
    });
    Radio.mostrar('¡Lo venciste! El Gruñón soltó la llave de la jaula. ¡Recógela!');
  }

  golpeJugador(carbon) {
    if (this.invulnerable || this.estado !== 'pelea' || !this.jugando) return;
    chispas(this, carbon.x, carbon.y, 0xff7b00, 14);
    carbon.destroy();
    this.vidas--;
    this.hud.vidas(this.vidas);
    Sonido.efecto('golpe');
    this.cameras.main.shake(200, 0.012);
    textoFlotante(this, this.jugador.x, this.jugador.y - 40, '¡Auch!', '#ff6b6b');
    if (this.vidas <= 0) {
      this.burbuja('¡JA, JA, JA! ¡La Navidad es mía!');
      terminarNivel(this, this.indice, false, 0, 'El Gruñón ganó esta vez...');
      return;
    }
    this.invulnerable = true;
    this.tweens.add({
      targets: this.jugador, alpha: 0.2, yoyo: true, repeat: 5, duration: 100,
      onComplete: () => { this.jugador.setAlpha(1); this.invulnerable = false; },
    });
  }

  liberarSanta() {
    this.estado = 'fin';
    this.jugando = false;
    this.jugador.setVelocity(0, 0);
    Sonido.efecto('llave');
    chispas(this, this.jaula.x, this.jaula.y - 60, 0xffd60a, 40);
    this.tweens.add({ targets: this.jaula, y: this.jaula.y - 260, alpha: 0, duration: 900, ease: 'Sine.easeIn' });
    this.tweens.killTweensOf(this.santa);
    this.santa.setAngle(0);
    this.tweens.add({ targets: this.santa, y: this.santa.y - 40, yoyo: true, repeat: 3, duration: 220 });
    const globo = this.add.text(this.santa.x - 20, this.santa.y - 110, '¡JO, JO, JO!\n¡Gracias, operador!', {
      fontFamily: FUENTE, fontSize: '17px', color: '#9d0208', backgroundColor: '#ffffff', padding: { x: 10, y: 6 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(800);
    this.tweens.add({ targets: globo, scale: { from: 0, to: 1 }, duration: 300, ease: 'Back.easeOut' });

    Progreso.registrar('fortaleza', this.vidas);
    Progreso.registrarLlave('fortaleza');
    this.time.delayedCall(2800, () => {
      this.cameras.main.fadeOut(600, 255, 255, 255);
      this.time.delayedCall(620, () => this.scene.start('Final', { estrellas: this.vidas }));
    });
  }

  update(t, delta) {
    if (this.globo) this.globo.setPosition(this.jefe.x, this.jefe.y - 125);
    if (!this.jugando) return;
    const dt = delta / 1000;
    this.enfriamiento -= dt;

    const k = this.teclas;
    let vx = 0;
    if (k.LEFT.isDown || k.A.isDown) vx -= 300;
    if (k.RIGHT.isDown || k.D.isDown) vx += 300;
    this.jugador.setVelocityX(vx);
    if (vx) this.jugador.setFlipX(vx < 0);
    this.jugador.setAngle(vx ? Math.sin(t / 60) * 6 : 0);
    if (k.SPACE.isDown || k.UP.isDown || k.W.isDown) this.lanzar();

    for (const b of this.bolas.getChildren().slice()) if (b.y < -20) b.destroy();
    for (const c of this.carbones.getChildren().slice()) {
      if (c.y > this.SUELO - 8) {
        chispas(this, c.x, this.SUELO - 6, 0x555555, 8);
        Sonido.efecto('carbon');
        c.destroy();
      }
    }

    if (this.estado === 'pelea') {
      this.proxAtaque -= dt;
      if (this.proxAtaque <= 0) {
        this.atacar();
        this.proxAtaque = this.fase === 1 ? 1.15 : 0.8;
      }
    } else if (this.estado === 'llave') {
      if (Phaser.Math.Distance.Between(this.jugador.x, this.jugador.y, this.llave.x, this.llave.y) < 40) {
        this.estado = 'jaula';
        this.llaveObtenida = true;
        Sonido.efecto('llave');
        this.hud.llaveObtenida();
        this.brilloLlave.destroy();
        this.llave.setDepth(12);
        Radio.mostrar('¡Tienes la llave! Corre a abrir la jaula de Papá Noel.');
      }
    } else if (this.estado === 'jaula') {
      this.llave.setPosition(this.jugador.x, this.jugador.y - 44);
      if (Math.abs(this.jugador.x - this.jaula.x) < 90) {
        this.llave.destroy();
        this.liberarSanta();
      }
    }
  }
}
