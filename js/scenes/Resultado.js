// Pantalla al terminar un nivel: estrellas, estado de la llave y botones
class ResultadoScene extends Phaser.Scene {
  constructor() { super('Resultado'); }

  init(datos) { this.datos = datos; }

  create() {
    const { indice, gano, estrellas, mensaje, llave } = this.datos;
    const nivel = NIVELES[indice];
    const siguiente = NIVELES[indice + 1];
    const yaTeniaLlave = Progreso.tieneLlave(nivel.id);

    if (gano) {
      Progreso.registrar(nivel.id, estrellas);
      if (llave) Progreso.registrarLlave(nivel.id);
    }
    const tieneLlaveAhora = Progreso.tieneLlave(nivel.id);

    this.cameras.main.fadeIn(400);
    this.fondo = fondoInvernal(this, 470);
    crearNieve(this);
    this.add.rectangle(480, 270, 760, 440, gano ? 0x0b2545 : 0x3d0c11, 0.9).setStrokeStyle(5, 0xffd60a);
    this.add.rectangle(480, 52, 754, 10, 0xffffff);

    titulo(this, 480, 100, gano ? '¡Zona superada!' : 'Inténtalo otra vez', 54, gano ? '#ffd60a' : '#ff8fa3');
    txt(this, 480, 152, nivel.nombre, 22, '#ffffff');

    for (let i = 0; i < 3; i++) {
      const x = 400 + i * 80;
      this.add.image(x, 215, 'estrella').setScale(1.5).setTint(0x333333);
      if (gano && i < estrellas) {
        const e = this.add.image(x, 215, 'estrella').setScale(0);
        this.tweens.add({
          targets: e, scale: 1.5, duration: 350, delay: 300 + i * 300, ease: 'Back.easeOut',
          onStart: () => { chispas(this, x, 215); Sonido.efecto('acierto'); },
        });
      }
    }
    txt(this, 480, 275, mensaje || '', 19, '#e0fbfc');

    // Estado de la llave escondida
    if (gano) {
      const ico = this.add.image(300, 325, 'llave').setScale(1.1);
      let texto, color;
      if (llave && !yaTeniaLlave) {
        texto = siguiente ? `¡Llave encontrada! Se abrió el camino a: ${siguiente.nombre}` : '¡Llave encontrada!';
        color = '#ffd60a';
        this.tweens.add({ targets: ico, scale: 1.5, yoyo: true, repeat: -1, duration: 500 });
      } else if (tieneLlaveAhora) {
        texto = 'Ya tenías la llave de esta zona.';
        color = '#b7e4c7';
      } else {
        texto = 'No encontraste la llave escondida. La puerta sigue cerrada.';
        color = '#ff8fa3';
        ico.setTint(0x333333);
      }
      txt(this, 320, 325, texto, 16, color).setOrigin(0, 0.5);
      if (!tieneLlaveAhora) txt(this, 480, 360, nivel.pista, 14, '#ffd6a5');
    } else {
      txt(this, 480, 330, nivel.pista, 15, '#ffd6a5');
    }

    const reintentar = () => this.scene.start(nivel.escena, { indice });
    const irAlMapa = () => this.scene.start('Mapa');
    crearBoton(this, 350, 430, 'REINTENTAR (R)', reintentar);
    crearBoton(this, 610, 430, 'MAPA (ESPACIO)', irAlMapa);
    this.time.delayedCall(500, () => {
      this.input.keyboard.once('keydown-R', reintentar);
      this.input.keyboard.once('keydown-SPACE', irAlMapa);
      this.input.keyboard.once('keydown-ENTER', irAlMapa);
    });

    if (!gano) Radio.mostrar('Tranquilo, operador. Respira hondo y vuelve a intentarlo.');
  }

  update(t, delta) {
    moverFondo(this.fondo, delta * 0.015);
  }
}
