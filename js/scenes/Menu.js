class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    this.cameras.main.fadeIn(600);
    this.fondo = fondoInvernal(this, 470);
    this.trineoEnElCielo();
    crearNieve(this);
    this.add.image(480, 270, 'vineta').setDepth(800);

    titulo(this, 480, 62, 'Operación', 46, '#ffffff');
    const t = titulo(this, 480, 135, 'NOCHEBUENA', 96, '#ffd60a');
    this.tweens.add({ targets: t, scale: 1.04, yoyo: true, repeat: -1, duration: 1200, ease: 'Sine.easeInOut' });
    txt(this, 480, 205, '¡Rescata a Papá Noel de las garras del Gruñón!', 20, '#e0fbfc');

    // Operador vs. Gruñón
    const op = this.add.image(230, 472, 'operador').setOrigin(0.5, 1).setScale(3);
    this.tweens.add({ targets: op, scaleY: 2.85, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.easeInOut' });
    const gr = this.add.image(740, 472, 'grunon').setOrigin(0.5, 1).setScale(2.3);
    this.tweens.add({ targets: gr, angle: { from: -3, to: 3 }, yoyo: true, repeat: -1, duration: 700 });
    this.add.image(230, 330, 'brillo').setTint(0xffd60a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.25).setScale(2);

    const jugar = () => this.scene.start(Progreso.datos.historiaVista ? 'Mapa' : 'Historia');
    crearBoton(this, 480, 300, Progreso.datos.historiaVista ? 'CONTINUAR' : 'JUGAR', jugar);
    crearBoton(this, 480, 370, 'VER HISTORIA', () => this.scene.start('Historia'));
    this.input.keyboard.once('keydown-SPACE', jugar);
    this.input.keyboard.once('keydown-ENTER', jugar);

    const llaves = Object.keys(Progreso.datos.llaves).length;
    txt(this, 480, 430,
      `Estrellas ${Progreso.totalEstrellas()}/${NIVELES.length * 3}    Llaves ${llaves}/${NIVELES.length}    Regalos ${Progreso.datos.regalos.length}/${TOTAL_REGALOS}`,
      16, '#ffd60a').setDepth(810);

    let confirmar = false;
    const borrar = this.add.text(948, 530, 'Borrar progreso', {
      fontFamily: FUENTE, fontSize: '13px', color: '#cccccc', stroke: '#000', strokeThickness: 3,
    }).setOrigin(1, 1).setDepth(810).setInteractive({ useHandCursor: true });
    borrar.on('pointerdown', () => {
      if (!confirmar) {
        confirmar = true;
        borrar.setText('¿Seguro? Click otra vez').setColor('#ff6b6b');
      } else {
        Progreso.reiniciar();
        this.registry.remove('posMapa');
        this.scene.restart();
      }
    });
  }

  // Silueta del trineo cruzando frente a la luna
  trineoEnElCielo() {
    const grupo = this.add.container(-300, 120).setDepth(-99).setScale(0.45);
    const partes = [
      this.add.image(0, -12, 'santa'), this.add.image(0, 8, 'trineo'),
      this.add.image(120, -2, 'reno'), this.add.image(185, -6, 'reno'),
    ];
    partes.forEach((p) => p.setTint(0x0a1030));
    grupo.add(partes);
    this.tweens.add({
      targets: grupo, x: 1200, duration: 9000, repeat: -1, repeatDelay: 4000,
      onUpdate: () => { grupo.y = 120 + Math.sin(grupo.x / 90) * 12; },
    });
  }

  update(t, delta) {
    moverFondo(this.fondo, delta * 0.02);
  }
}
