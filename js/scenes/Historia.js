// Historia de introducción, en viñetas con texto que se va escribiendo
class HistoriaScene extends Phaser.Scene {
  constructor() { super('Historia'); }

  create() {
    this.paso = 0;
    fondoInvernal(this, 400);
    crearNieve(this, { profundidad: 600 });
    this.add.image(480, 270, 'vineta').setDepth(650);
    this.capa = this.add.container(0, 0).setDepth(100);

    this.diapositivas = [
      {
        texto: 'Es Nochebuena en el Polo Norte. Los regalos están listos y Papá Noel prepara su trineo para el gran viaje...',
        armar: () => {
          this.agregar(this.add.image(560, 402, 'trineo').setOrigin(0.5, 1).setScale(1.6));
          this.agregar(this.add.image(730, 402, 'reno').setOrigin(0.5, 1).setScale(1.5));
          this.agregar(this.add.image(830, 402, 'reno').setOrigin(0.5, 1).setScale(1.5));
          const s = this.agregar(this.add.image(380, 402, 'santa').setOrigin(0.5, 1).setScale(2.6));
          this.tweens.add({ targets: s, y: 390, yoyo: true, repeat: -1, duration: 400 });
          for (let i = 0; i < 4; i++) this.agregar(this.add.image(180 + i * 36, 402, 'regalo_' + i).setOrigin(0.5, 1));
        },
      },
      {
        texto: 'Pero el Gruñón, que odia la Navidad, entró a escondidas, atrapó a Papá Noel... ¡y se lo llevó a su fortaleza helada!',
        armar: () => {
          const g = this.agregar(this.add.image(300, 402, 'grunon').setOrigin(0.5, 1).setScale(3.2));
          this.tweens.add({ targets: g, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 260 });
          this.agregar(this.add.image(640, 392, 'santa').setOrigin(0.5, 1).setScale(1.8));
          this.agregar(this.add.image(640, 402, 'jaula').setOrigin(0.5, 1).setScale(1.3));
          this.agregar(titulo(this, 300, 120, '¡JA, JA, JA!', 54, '#c77dff'));
        },
      },
      {
        texto: 'Para que nadie lo siga, cerró los caminos del Polo Norte con candados mágicos y escondió las llaves en el Taller, en el Bosque Helado y en el Árbol Gigante.',
        armar: () => {
          [260, 480, 700].forEach((x, i) => {
            this.agregar(this.add.image(x, 300, 'puerta').setScale(1.1));
            const cand = this.agregar(this.add.image(x, 300, 'candado').setScale(1.4));
            this.tweens.add({ targets: cand, angle: { from: -10, to: 10 }, yoyo: true, repeat: -1, duration: 500 + i * 100 });
          });
        },
      },
      {
        texto: 'Tú eres el operador del taller. Recorre el mapa, supera cada zona, encuentra las llaves escondidas... ¡y salva la Navidad!',
        armar: () => {
          this.agregar(this.add.image(480, 300, 'brillo').setTint(0xffd60a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.4).setAlpha(0.35));
          const op = this.agregar(this.add.image(480, 402, 'operador').setOrigin(0.5, 1).setScale(3.6));
          this.tweens.add({ targets: op, y: 380, yoyo: true, repeat: -1, duration: 450, ease: 'Sine.easeOut' });
          const { llave, brillo } = crearLlaveBrillante(this, 480, 180, 110);
          this.agregar(brillo); this.agregar(llave);
          llave.setScale(2);
        },
      },
    ];

    // Panel de texto
    this.add.rectangle(480, 470, 920, 118, 0x0b2545, 0.94).setStrokeStyle(4, 0xffd60a).setDepth(700);
    this.add.rectangle(480, 412, 914, 8, 0xffffff).setDepth(701);
    this.texto = this.add.text(52, 428, '', {
      fontFamily: FUENTE, fontSize: '20px', color: '#ffffff', wordWrap: { width: 850 }, lineSpacing: 6,
    }).setDepth(702);
    this.indicador = this.add.triangle(918, 512, 0, 0, 0, 18, 15, 9, 0xffd60a).setDepth(702);
    txt(this, 930, 20, 'ESC: saltar historia', 13, '#ffffff').setOrigin(1, 0.5).setAlpha(0.7).setDepth(702);

    this.input.on('pointerdown', () => this.avanzar());
    this.input.keyboard.on('keydown-SPACE', () => this.avanzar());
    this.input.keyboard.on('keydown-ENTER', () => this.avanzar());
    this.input.keyboard.on('keydown-ESC', () => this.terminar());

    this.mostrar(0);
  }

  agregar(objeto) {
    this.capa.add(objeto);
    return objeto;
  }

  mostrar(i) {
    this.capa.each((o) => this.tweens.killTweensOf(o));
    this.capa.removeAll(true);
    this.diapositivas[i].armar();
    this.escribir(this.diapositivas[i].texto);
    this.cameras.main.fadeIn(400);
  }

  escribir(texto) {
    this.completo = false;
    this.textoCompleto = texto;
    this.texto.setText('');
    if (this.evTexto) this.evTexto.remove();
    let n = 0;
    this.evTexto = this.time.addEvent({
      delay: 26, repeat: texto.length - 1,
      callback: () => {
        n++;
        this.texto.setText(texto.slice(0, n));
        if (n % 3 === 0) Sonido.efecto('tecla');
        if (n >= texto.length) this.completo = true;
      },
    });
  }

  avanzar() {
    if (!this.completo) {
      this.evTexto.remove();
      this.texto.setText(this.textoCompleto);
      this.completo = true;
      return;
    }
    this.paso++;
    if (this.paso >= this.diapositivas.length) this.terminar();
    else this.mostrar(this.paso);
  }

  terminar() {
    if (this.saliendo) return;
    this.saliendo = true;
    Progreso.datos.historiaVista = true;
    Progreso.guardar();
    this.cameras.main.fadeOut(400);
    this.time.delayedCall(420, () => this.scene.start('Mapa'));
  }

  update(t) {
    this.indicador.setAlpha(this.completo ? 0.5 + Math.sin(t / 150) * 0.5 : 0);
  }
}
