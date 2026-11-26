// Final: Papá Noel vuela con su trineo y hay fuegos artificiales
class FinalScene extends Phaser.Scene {
  constructor() { super('Final'); }

  create() {
    Progreso.datos.completo = true;
    Progreso.guardar();
    this.registry.remove('saludoMapa');

    this.cameras.main.fadeIn(800, 255, 255, 255);
    this.fondo = fondoInvernal(this, 470);
    crearNieve(this);

    // Trineo volando con estela de chispas
    const trineo = this.add.container(-300, 210).setDepth(50);
    trineo.add([
      this.add.image(-8, -22, 'santa').setScale(1.3),
      this.add.image(0, 8, 'trineo'),
      this.add.image(120, 0, 'reno').setScale(1.1),
      this.add.image(190, -6, 'reno').setScale(1.1),
    ]);
    const estela = this.add.particles(0, 0, 'chispa', {
      speed: { min: 10, max: 40 }, lifespan: 1600, scale: { start: 1, end: 0 },
      tint: [0xffd60a, 0xffffff, 0xff99c8, 0x80ffdb], frequency: 25, blendMode: 'ADD',
    }).setDepth(49);
    estela.startFollow(trineo, -70, 30);
    this.tweens.add({
      targets: trineo, x: 1250, duration: 7000, repeat: -1, repeatDelay: 600,
      onUpdate: () => { trineo.y = 210 + Math.sin(trineo.x / 110) * 30; },
    });

    // El camión DeltaX también celebra, cargado de regalos
    const camion = this.add.image(-200, 488, 'camion_der').setOrigin(0.5, 1).setDepth(45);
    this.tweens.add({ targets: camion, x: 1160, duration: 6000, repeat: -1, repeatDelay: 1500, onRepeat: () => Sonido.efecto('bocina') });

    // Fuegos artificiales
    this.time.addEvent({ delay: 650, loop: true, callback: () => this.fuegoArtificial() });

    titulo(this, 480, 70, '¡Salvaste la Navidad!', 66, '#ffd60a');
    txt(this, 480, 132, 'Papá Noel ya reparte los regalos por todo el mundo... gracias a ti, operador.', 18, '#e0fbfc');

    const op = this.add.image(480, 472, 'operador').setOrigin(0.5, 1).setScale(2.4).setDepth(40);
    this.tweens.add({ targets: op, y: 440, yoyo: true, repeat: -1, duration: 380, ease: 'Sine.easeOut' });

    const regalos = Progreso.datos.regalos.length;
    txt(this, 480, 255,
      `Estrellas: ${Progreso.totalEstrellas()} / ${NIVELES.length * 3}      Regalos escondidos: ${regalos} / ${TOTAL_REGALOS}`,
      19, '#ffffff').setDepth(60);
    if (regalos < TOTAL_REGALOS) {
      txt(this, 480, 285, 'Todavía quedan regalos escondidos en el mapa... (¡uno está en medio del lago!)', 15, '#ffd6a5').setDepth(60);
    }

    crearBoton(this, 300, 420, 'VOLVER AL MAPA', () => this.scene.start('Mapa'));
    crearBoton(this, 660, 420, 'MENÚ', () => this.scene.start('Menu'));
    Sonido.efecto('victoria');
    Radio.mostrar('¡Feliz Navidad, operador! Lo lograste.', 5000);
  }

  fuegoArtificial() {
    const x = Phaser.Math.Between(80, 880);
    const y = Phaser.Math.Between(60, 260);
    const color = Phaser.Utils.Array.GetRandom([0xff595e, 0xffca3a, 0x8ac926, 0x4cc9f0, 0xff99c8, 0xc77dff]);
    const e = this.add.particles(x, y, 'chispa', {
      speed: { min: 90, max: 230 }, angle: { min: 0, max: 360 }, lifespan: 1300, gravityY: 90,
      scale: { start: 1.1, end: 0 }, tint: [color, 0xffffff], blendMode: 'ADD', emitting: false,
    }).setDepth(30);
    e.explode(42);
    Sonido.tono(Phaser.Math.Between(150, 260), 0.25, 'sawtooth', 0.02, 0, 60);
    this.time.delayedCall(1500, () => e.destroy());
  }

  update(t, delta) {
    moverFondo(this.fondo, delta * 0.03);
  }
}
