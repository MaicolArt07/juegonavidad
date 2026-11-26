// NIVEL 2 — Bosque Helado: corre, salta muñecos de nieve y charcos de hielo,
// y NO saltes debajo de los troncos colgantes.
// LLAVE: aparece flotando en algún momento de la carrera. Si se te pasa, vuelve a salir.
class BosqueScene extends Phaser.Scene {
  constructor() { super('Bosque'); }

  init(datos) { this.indice = datos.indice ?? 1; }

  create() {
    this.cameras.main.fadeIn(400);
    this.physics.world.gravity.y = 1500;
    this.jugando = false;
    this.terminado = false;
    this.llaveObtenida = false;
    this.vidas = 3;
    this.metros = 0;
    this.meta = 350;
    this.velocidad = 320;
    this.proxObst = 1.5;
    this.invulnerable = false;
    this.proxLlave = Phaser.Math.Between(90, 200);
    this.llave = null;

    this.fondo = fondoInvernal(this, 480);
    const suelo = this.add.rectangle(480, 510, 960, 60, 0x000000, 0);
    this.physics.add.existing(suelo, true);

    this.jugador = this.physics.add.sprite(160, 430, 'operador').setDepth(10);
    this.jugador.body.setSize(20, 44).setOffset(6, 4);
    this.physics.add.collider(this.jugador, suelo);
    this.sombra = this.add.ellipse(160, 482, 30, 8, 0x6f84a5, 0.5).setDepth(5);

    this.obstaculos = this.physics.add.group({ allowGravity: false, immovable: true });
    this.physics.add.overlap(this.jugador, this.obstaculos, () => this.golpe());

    this.teclas = this.input.keyboard.addKeys('SPACE,UP,W');
    this.input.on('pointerdown', () => this.saltar());

    crearNieve(this);
    this.add.image(480, 270, 'vineta').setDepth(750);
    this.hud = new HUD(this, 3);
    this.hud.vidas(3);
    teclaSalir(this);

    this.physics.pause();
    mostrarIntro(this, 'Bosque Helado', [
      'Corre por el bosque: cada vez irás más rápido.',
      'ESPACIO, ↑ o CLICK para saltar.',
      'Salta los muñecos de nieve y el hielo...',
      '¡pero NO saltes bajo los troncos colgantes!',
      '',
      'LLAVE ESCONDIDA: en algún momento aparecerá',
      `flotando en el aire. ¡Salta para atraparla! Meta: ${this.meta} m`,
    ], () => {
      this.jugando = true;
      this.physics.resume();
    });
  }

  saltar() {
    if (!this.jugando) return;
    const b = this.jugador.body;
    if (b.blocked.down || b.touching.down) {
      this.jugador.setVelocityY(-640);
      Sonido.efecto('salto');
    }
  }

  update(t, delta) {
    if (!this.jugando) return;
    const dt = delta / 1000;

    this.velocidad = Math.min(620, this.velocidad + 8 * dt);
    this.metros += this.velocidad * dt / 50;
    moverFondo(this.fondo, this.velocidad * dt);

    const k = this.teclas;
    if (k.SPACE.isDown || k.UP.isDown || k.W.isDown) this.saltar();

    const enSuelo = this.jugador.body.blocked.down || this.jugador.body.touching.down;
    if (enSuelo && !this.estabaEnSuelo) Sonido.efecto('aterrizar');
    this.estabaEnSuelo = enSuelo;
    this.proxPisada = (this.proxPisada || 0) - dt;
    if (enSuelo && this.proxPisada <= 0) { Sonido.efecto('pisada'); this.proxPisada = 70 / this.velocidad; }
    this.jugador.setAngle(enSuelo ? Math.sin(t / 50) * 6 : -12);
    const altura = Math.max(0, 456 - this.jugador.y);
    this.sombra.setScale(Math.max(0.3, 1 - altura / 160));

    this.proxObst -= dt;
    if (this.proxObst <= 0) {
      this.crearObstaculo();
      this.proxObst = Phaser.Math.FloatBetween(0.9, 1.6) * (320 / this.velocidad) + 0.35;
    }
    for (const o of this.obstaculos.getChildren().slice()) {
      o.body.setVelocityX(-this.velocidad);
      if (o.x < -120) o.destroy();
    }

    this.actualizarLlave(dt, t);

    this.hud.texto(`${Math.floor(this.metros)} / ${this.meta} m`, `Velocidad x${(this.velocidad / 320).toFixed(1)}`);

    if (this.metros >= this.meta) {
      Radio.mostrar(this.llaveObtenida ? '¡Cruzaste el bosque con la llave!' : 'Cruzaste el bosque... pero sin la llave.');
      terminarNivel(this, this.indice, true, this.vidas, `Recorriste ${this.meta} metros de bosque helado.`);
    }
  }

  actualizarLlave(dt, t) {
    if (this.llaveObtenida) return;
    if (!this.llave && this.metros >= this.proxLlave && this.metros < this.meta - 25) {
      const { llave, brillo } = crearLlaveBrillante(this, 1020, 335, 12);
      this.llave = llave;
      this.brilloLlave = brillo;
      Radio.mostrar('¡Ahí va la llave flotando! ¡Salta para atraparla!', 2500);
    }
    if (!this.llave) return;
    const dx = this.velocidad * dt;
    this.llave.x -= dx;
    this.llave.y = 335 + Math.sin(t / 200) * 10;
    this.brilloLlave.setPosition(this.llave.x, this.llave.y);

    const dist = Phaser.Math.Distance.Between(this.llave.x, this.llave.y, this.jugador.x, this.jugador.y - 10);
    if (dist < 38) {
      this.llaveObtenida = true;
      Sonido.efecto('llave');
      chispas(this, this.llave.x, this.llave.y, 0xffd60a, 24);
      textoFlotante(this, this.llave.x, this.llave.y - 30, '¡LLAVE!', '#ffd60a');
      this.llave.destroy(); this.brilloLlave.destroy(); this.llave = null;
      this.hud.llaveObtenida();
    } else if (this.llave.x < -60) {
      this.llave.destroy(); this.brilloLlave.destroy(); this.llave = null;
      this.proxLlave = this.metros + 60;
      Radio.mostrar('¡Se escapó la llave! Tranquilo, volverá a aparecer más adelante.', 2500);
    }
  }

  crearObstaculo() {
    const tipos = ['munieco', 'munieco', 'hielo'];
    if (this.metros > 50) tipos.push('tronco');
    if (this.velocidad > 420) tipos.push('grande', 'tronco');
    const tipo = Phaser.Utils.Array.GetRandom(tipos);

    let o;
    if (tipo === 'munieco') {
      o = this.obstaculos.create(1020, 445, 'munieco');
      o.body.setSize(32, 60).setOffset(8, 8);
    } else if (tipo === 'grande') {
      o = this.obstaculos.create(1020, 435, 'munieco').setScale(1.3);
    } else if (tipo === 'hielo') {
      o = this.obstaculos.create(1020, 474, 'hielo');
    } else {
      o = this.obstaculos.create(1020, 255, 'tronco_colgante'); // termina en y=405
    }
    o.setDepth(8);
    o.body.setAllowGravity(false);
    o.setImmovable(true);
    o.body.setVelocityX(-this.velocidad);
  }

  golpe() {
    if (this.invulnerable || !this.jugando) return;
    this.vidas--;
    this.hud.vidas(this.vidas);
    Sonido.efecto('golpe');
    this.cameras.main.shake(200, 0.012);
    chispas(this, this.jugador.x, this.jugador.y, 0xffffff, 18, 'copo');
    textoFlotante(this, this.jugador.x, this.jugador.y - 40, '¡Auch!', '#ff6b6b');
    if (this.vidas <= 0) {
      terminarNivel(this, this.indice, false, 0, 'Te congelaste en el bosque.');
      return;
    }
    this.invulnerable = true;
    this.tweens.add({
      targets: this.jugador, alpha: 0.2, yoyo: true, repeat: 5, duration: 100,
      onComplete: () => { this.jugador.setAlpha(1); this.invulnerable = false; },
    });
  }
}
