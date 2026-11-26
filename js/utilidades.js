// Funciones que usan todas las escenas
const FUENTE = '"Russo One", sans-serif';
const FUENTE_TITULO = '"Mountains of Christmas", cursive';

const COLORES = [
  { nombre: 'ROJO',   hex: 0xe63946, css: '#e63946' },
  { nombre: 'VERDE',  hex: 0x38b000, css: '#38b000' },
  { nombre: 'AZUL',   hex: 0x3a86ff, css: '#3a86ff' },
  { nombre: 'MORADO', hex: 0x9d4edd, css: '#9d4edd' },
];

// Texto centrado con borde negro
function txt(scene, x, y, texto, tamano = 20, color = '#ffffff') {
  return scene.add.text(x, y, texto, {
    fontFamily: FUENTE,
    fontSize: tamano + 'px',
    color,
    stroke: '#000000',
    strokeThickness: tamano > 30 ? 8 : 4,
    align: 'center',
  }).setOrigin(0.5);
}

// Título navideño con sombra
function titulo(scene, x, y, texto, tamano = 64, color = '#ffd60a') {
  return scene.add.text(x, y, texto, {
    fontFamily: FUENTE_TITULO,
    fontStyle: 'bold',
    fontSize: tamano + 'px',
    color,
    stroke: '#4a0000',
    strokeThickness: Math.max(4, Math.round(tamano / 9)),
    align: 'center',
    shadow: { offsetX: 0, offsetY: 4, color: '#000000', blur: 14, fill: true, stroke: true },
  }).setOrigin(0.5);
}

// Botón rojo con borde dorado y nieve encima
function crearBoton(scene, x, y, texto, alHacerClick, ancho = 240) {
  const c = scene.add.container(x, y).setDepth(500);
  const sombra = scene.add.rectangle(0, 5, ancho, 54, 0x000000, 0.35);
  const fondo = scene.add.rectangle(0, 0, ancho, 54, 0xc1121f).setStrokeStyle(4, 0xffd60a);
  const nieve = scene.add.rectangle(0, -25, ancho - 6, 7, 0xffffff);
  const t = txt(scene, 0, 2, texto, 21);
  c.add([sombra, fondo, nieve, t]);
  fondo.setInteractive({ useHandCursor: true });
  fondo.on('pointerover', () => { fondo.setFillStyle(0xe5383b); c.setScale(1.05); });
  fondo.on('pointerout', () => { fondo.setFillStyle(0xc1121f); c.setScale(1); });
  // Ignora clics que llegan justo al aparecer el botón (vienen de la pantalla anterior)
  const creado = Date.now();
  fondo.on('pointerdown', () => {
    if (Date.now() - creado < 500) return;
    Sonido.efecto('click');
    alHacerClick();
  });
  fondo.on('pointerover', () => Sonido.tono(1200, 0.03, 'sine', 0.05));
  return c;
}

// Mensajes por radio (es HTML, no Phaser: ver #radio en index.html)
const Radio = {
  mostrar(texto, ms = 4000) {
    const el = document.getElementById('radio');
    if (!el) return;
    el.querySelector('.radio-texto').textContent = texto;
    el.classList.add('visible');
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => el.classList.remove('visible'), ms);
  },
};

// Vidas, textos y la casilla de la llave escondida
class HUD {
  constructor(scene, vidas, { llave = true } = {}) {
    this.scene = scene;
    this.corazones = [];
    for (let i = 0; i < vidas; i++) {
      this.corazones.push(scene.add.image(30 + i * 34, 30, 'corazon').setScrollFactor(0).setDepth(900));
    }
    this.centro = txt(scene, 480, 30, '', 22).setScrollFactor(0).setDepth(900);
    this.der = scene.add.text(940, 16, '', {
      fontFamily: FUENTE, fontSize: '20px', color: '#ffffff', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(900);
    scene.add.text(12, 520, 'ESC: volver al mapa', {
      fontFamily: FUENTE, fontSize: '13px', color: '#ffffff',
    }).setAlpha(0.55).setScrollFactor(0).setDepth(900);

    if (llave) {
      scene.add.circle(912, 72, 24, 0x000000, 0.45).setScrollFactor(0).setDepth(900).setStrokeStyle(2, 0xffd60a, 0.6);
      this.iconoLlave = scene.add.image(912, 72, 'llave').setScrollFactor(0).setDepth(901)
        .setTint(0x222222).setAlpha(0.7);
      this.signo = txt(scene, 912, 72, '?', 18, '#ffd60a').setScrollFactor(0).setDepth(902);
    }
  }

  vidas(n) { this.corazones.forEach((c, i) => c.setAlpha(i < n ? 1 : 0.2)); }

  texto(centro, derecha = '') {
    this.centro.setText(centro);
    this.der.setText(derecha);
  }

  llaveObtenida() {
    if (!this.iconoLlave) return;
    this.iconoLlave.clearTint().setAlpha(1);
    this.signo.setVisible(false);
    this.scene.tweens.add({ targets: this.iconoLlave, scale: 1.5, yoyo: true, duration: 200, repeat: 1 });
  }
}

// Pantalla de "cómo jugar" antes de cada nivel
function mostrarIntro(scene, nombre, lineas, alEmpezar) {
  const c = scene.add.container(0, 0).setDepth(1000).setScrollFactor(0);
  const fondo = scene.add.rectangle(480, 270, 960, 540, 0x000000, 0.7);
  const panel = scene.add.rectangle(480, 275, 740, 410, 0x0b2545, 0.96).setStrokeStyle(5, 0xffd60a);
  const nieve = scene.add.rectangle(480, 72, 734, 12, 0xffffff);
  const t1 = titulo(scene, 480, 125, nombre, 46);
  const cuerpo = scene.add.text(480, 278, lineas.join('\n'), {
    fontFamily: FUENTE, fontSize: '18px', color: '#ffffff', align: 'center', lineSpacing: 9,
  }).setOrigin(0.5);
  const t3 = txt(scene, 480, 440, 'ESPACIO o CLICK para empezar', 20, '#8ecae6');
  scene.tweens.add({ targets: t3, alpha: 0.3, yoyo: true, repeat: -1, duration: 500 });
  c.add([fondo, panel, nieve, t1, cuerpo, t3]);

  let listo = false;
  const empezar = () => {
    if (listo) return;
    listo = true;
    scene.input.keyboard.off('keydown-SPACE', empezar);
    scene.input.off('pointerdown', empezar);
    c.destroy();
    alEmpezar();
  };
  scene.time.delayedCall(350, () => {
    scene.input.keyboard.once('keydown-SPACE', empezar);
    scene.input.once('pointerdown', empezar);
  });
}

// Explosión de partículas
function chispas(scene, x, y, tint = 0xffd60a, cantidad = 14, textura = 'particula') {
  const e = scene.add.particles(x, y, textura, {
    speed: { min: 80, max: 260 },
    angle: { min: 0, max: 360 },
    lifespan: 550,
    scale: { start: 1, end: 0 },
    tint,
    emitting: false,
  }).setDepth(800);
  e.explode(cantidad);
  scene.time.delayedCall(800, () => e.destroy());
}

// Brillo suave pequeño (para pistas)
function destello(scene, x, y) {
  const e = scene.add.particles(x, y, 'chispa', {
    speed: { min: 10, max: 40 },
    lifespan: 900,
    scale: { start: 0.9, end: 0 },
    blendMode: 'ADD',
    emitting: false,
  }).setDepth(800);
  e.explode(4);
  scene.time.delayedCall(1000, () => e.destroy());
}

// Texto que sube y desaparece
function textoFlotante(scene, x, y, texto, color = '#ffffff') {
  const t = txt(scene, x, y, texto, 22, color).setDepth(850);
  scene.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 900, onComplete: () => t.destroy() });
}

// Llave dorada con brillo que late
function crearLlaveBrillante(scene, x, y, profundidad = 50) {
  const brillo = scene.add.image(x, y, 'brillo').setTint(0xffd60a).setBlendMode(Phaser.BlendModes.ADD)
    .setScale(0.55).setAlpha(0.8).setDepth(profundidad - 1);
  const llave = scene.add.image(x, y, 'llave').setDepth(profundidad);
  scene.tweens.add({ targets: brillo, scale: 0.75, alpha: 0.4, yoyo: true, repeat: -1, duration: 600 });
  scene.tweens.add({ targets: llave, angle: { from: -10, to: 10 }, yoyo: true, repeat: -1, duration: 700 });
  return { llave, brillo };
}

// Cierra un nivel. Si ganaste, primero llega el camión DeltaX a recoger el progreso.
function terminarNivel(scene, indice, gano, estrellas, mensaje) {
  if (scene.terminado) return;
  scene.terminado = true;
  scene.jugando = false;
  scene.physics.pause();
  Sonido.efecto(gano ? 'victoria' : 'error');
  const irAResultado = () =>
    scene.scene.start('Resultado', { indice, gano, estrellas, mensaje, llave: !!scene.llaveObtenida });
  if (gano) scene.time.delayedCall(700, () => camionDeltaX(scene, estrellas, !!scene.llaveObtenida, irAResultado));
  else scene.time.delayedCall(900, irAResultado);
}

// Escena corta: el camión DeltaX entra, carga las cajas de progreso y se va
function camionDeltaX(scene, cajas, conLlave, alTerminar) {
  const capa = scene.add.container(0, 0).setDepth(1500).setScrollFactor(0);
  const sombra = scene.add.rectangle(480, 270, 960, 540, 0x000000, 0);
  const suelo = scene.add.rectangle(480, 500, 960, 80, 0xe9f1fb).setStrokeStyle(4, 0xffffff);
  const cartel = txt(scene, 480, 250, 'DeltaX está recogiendo tu progreso...', 26, '#ffa040').setAlpha(0);
  const camion = scene.add.image(1180, 492, 'camion').setOrigin(0.5, 1).setScale(1.5);
  capa.add([sombra, suelo, cartel, camion]);
  scene.tweens.add({ targets: sombra, fillAlpha: 0.55, duration: 300 });
  scene.tweens.add({ targets: cartel, alpha: 1, duration: 300 });

  const humo = scene.add.particles(0, 0, 'copo', {
    speedX: { min: 40, max: 90 }, speedY: { min: -30, max: -10 }, lifespan: 700,
    scale: { start: 0.6, end: 1.8 }, alpha: { start: 0.5, end: 0 }, tint: 0xadb5bd, frequency: 40,
  }).setScrollFactor(0).setDepth(1501);
  humo.startFollow(camion, 130, -20);

  const motor = Sonido.motor();
  scene.events.once('shutdown', () => motor.detener()); // por si sales con ESC
  Sonido.efecto('bocina');
  scene.tweens.add({
    targets: camion, x: 600, duration: 1100, ease: 'Cubic.easeOut',
    onComplete: () => {
      // Cajas de progreso (una por estrella, más la llave si la encontraste)
      const objetos = [];
      for (let i = 0; i < Math.max(1, cajas); i++) objetos.push('paquete');
      if (conLlave) objetos.push('llave');
      objetos.forEach((clave, i) => {
        const o = scene.add.image(170 + i * 70, 340, clave).setScrollFactor(0).setDepth(1502).setScale(0);
        scene.tweens.add({ targets: o, scale: 1.4, duration: 250, delay: i * 180, ease: 'Back.easeOut' });
        scene.tweens.add({
          targets: o, x: camion.x + 115, y: 400, scale: 0.6, angle: 180, duration: 500, delay: 500 + i * 180, ease: 'Sine.easeIn',
          onComplete: () => { o.destroy(); Sonido.efecto('paquete'); scene.tweens.add({ targets: camion, scaleY: 1.42, yoyo: true, duration: 80 }); },
        });
      });
      const espera = 600 + objetos.length * 180 + 500;
      scene.time.delayedCall(espera, () => {
        cartel.setText('¡Progreso entregado! Gracias, operador').setColor('#ffffff');
        Sonido.efecto('portazo');
        scene.time.delayedCall(250, () => { Sonido.efecto('bocina'); motor.acelerar(); });
        scene.tweens.add({
          targets: camion, x: -260, duration: 1000, delay: 350, ease: 'Cubic.easeIn',
          onComplete: () => { motor.detener(); humo.destroy(); alTerminar(); },
        });
      });
    },
  });
}

function teclaSalir(scene) {
  scene.input.keyboard.on('keydown-ESC', () => scene.scene.start('Mapa'));
}

// Fondo de noche nevada con capas (cielo, luna, montañas, bosque, suelo)
function fondoInvernal(scene, sueloY = 480) {
  const f = {};
  f.cielo = scene.add.image(480, 270, 'cielo').setScrollFactor(0).setDepth(-100);
  f.luna = scene.add.image(800, 105, 'luna').setScrollFactor(0).setDepth(-99);
  f.montanas = scene.add.tileSprite(480, sueloY - 150, 960, 220, 'montanas').setScrollFactor(0).setDepth(-98);
  f.lejos = scene.add.tileSprite(480, sueloY - 125, 960, 260, 'bosque_lejos').setScrollFactor(0).setDepth(-97);
  f.cerca = scene.add.tileSprite(480, sueloY - 140, 960, 300, 'bosque_cerca').setScrollFactor(0).setDepth(-96);
  f.suelo = scene.add.tileSprite(480, sueloY - 6, 960, 540 - sueloY + 12, 'suelo_nieve')
    .setOrigin(0.5, 0).setScrollFactor(0).setDepth(-95);
  return f;
}

function moverFondo(f, dx) {
  f.montanas.tilePositionX += dx * 0.06;
  f.lejos.tilePositionX += dx * 0.2;
  f.cerca.tilePositionX += dx * 0.45;
  f.suelo.tilePositionX += dx;
}

// Nieve que cae siempre en pantalla
function crearNieve(scene, { frecuencia = 45, profundidad = 700, escala = 1 } = {}) {
  const e = scene.add.particles(0, 0, 'copo', {
    emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-150, -30, 1260, 10) },
    speedY: { min: 35, max: 95 },
    speedX: { min: -20, max: 20 },
    lifespan: 10000,
    scale: { min: 0.25 * escala, max: 0.8 * escala },
    alpha: { min: 0.5, max: 1 },
    frequency: frecuencia,
    quantity: 1,
  }).setScrollFactor(0).setDepth(profundidad);
  e.fastForward(9000);
  return e;
}
