// NIVEL 1 — Taller de Juguetes: cada regalo trae una LETRA. Al presionarla en el
// teclado, el regalo vuela solo a su saco. ¡Hay que terminar lo más rápido posible!
// LLAVE: escondida en uno de los objetos de la pared (teclas 1-4 o click).
const LETRAS_NIVEL = ['ASDFJKL', 'ASDFGHJKLQWERUIOP', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

class TallerScene extends Phaser.Scene {
  constructor() { super('Taller'); }

  init(datos) { this.indice = datos.indice ?? 0; }

  create() {
    this.cameras.main.fadeIn(400);
    this.jugando = false;
    this.terminado = false;
    this.llaveObtenida = false;
    this.vidas = 3;
    this.aciertos = 0;
    this.meta = 25;
    this.velocidad = 110;
    this.intervalo = 1300;
    this.proxCaja = 0;
    this.cajas = [];
    this.tiempo = 0;
    this.combo = 0;
    this.ultimoAcierto = -9;
    this.TIEMPO_3 = 20;
    this.TIEMPO_2 = 32;
    this.ultimaCreacion = -9;

    this.add.tileSprite(480, 270, 960, 540, 'pared_madera');
    this.add.rectangle(480, 522, 960, 36, 0x3d2b1f);
    this.add.rectangle(480, 504, 960, 4, 0x5e3a1f);
    this.crearGuirnalda();

    this.add.rectangle(480, 336, 960, 12, 0x4a2c1a);
    this.add.rectangle(480, 343, 960, 4, 0x2b1a10);
    this.crearObjetos();

    this.add.rectangle(480, 198, 960, 14, 0x1b1b2f);
    for (let x = 60; x < 960; x += 160) this.add.rectangle(x, 214, 10, 22, 0x1b1b2f);
    this.cinta = this.add.tileSprite(480, 172, 960, 40, 'cinta');
    txt(this, 480, 118, 'Presiona la LETRA de cada regalo para enviarlo a su saco', 17, '#fff3b0');

    this.contenedores = COLORES.map((c, i) => {
      const cont = this.add.container(150 + i * 220, 448);
      const saco = this.add.image(0, 0, 'saco');
      const lazo = this.add.rectangle(0, -30, 110, 16, c.hex).setStrokeStyle(2, 0xffffff);
      const t = txt(this, 0, 30, c.nombre, 17);
      cont.add([saco, lazo, t]);
      cont.color = c;
      return cont;
    });

    this.input.keyboard.on('keydown', (e) => this.tecla(e));

    this.hud = new HUD(this, 3);
    this.textoMeta = txt(this, 480, 58, `3 estrellas: ${this.TIEMPO_3} s   ·   2 estrellas: ${this.TIEMPO_2} s`, 14, '#ffd60a').setDepth(900);
    this.actualizarHUD();
    teclaSalir(this);

    this.time.addEvent({
      delay: 6000, loop: true,
      callback: () => {
        if (this.jugando && !this.llaveObtenida) destello(this, this.escondite.x, this.escondite.y - this.escondite.height * 0.6);
      },
    });

    mostrarIntro(this, 'Taller de Juguetes', [
      'Cada regalo trae una LETRA: presiónala en el teclado',
      'y el regalo vuela solo a su saco. (También vale tocarlo)',
      'Si un regalo llega al final de la cinta, pierdes una vida.',
      `¡Envía los ${this.meta} lo más rápido posible! (3 estrellas: ${this.TIEMPO_3} s)`,
      '',
      'LLAVE ESCONDIDA: presiona 1, 2, 3 o 4 (o haz click)',
      'para revisar los objetos de la pared.',
    ], () => { this.jugando = true; });
  }

  crearGuirnalda() {
    const g = this.add.graphics();
    const anclas = [0, 240, 480, 720, 960];
    const puntos = [];
    for (let s = 0; s < anclas.length - 1; s++) {
      for (let k = 0; k <= 24; k++) {
        const t = k / 24;
        puntos.push({ x: Phaser.Math.Linear(anclas[s], anclas[s + 1], t), y: 62 + Math.sin(Math.PI * t) * 26 });
      }
    }
    puntos.forEach((p) => { g.fillStyle(0x123524); g.fillCircle(p.x, p.y, 9); });
    puntos.forEach((p, i) => { g.fillStyle(i % 2 ? 0x2d6a4f : 0x1b4332); g.fillCircle(p.x, p.y - 2, 6); });
    const cols = [0xff595e, 0xffca3a, 0x8ac926, 0x4cc9f0, 0xff99c8];
    puntos.forEach((p, i) => {
      if (i % 4) return;
      const col = cols[(i / 4) % cols.length];
      this.add.circle(p.x, p.y + 7, 4, col);
      const b = this.add.image(p.x, p.y + 7, 'brillo').setTint(col).setScale(0.18).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: b, alpha: 0.2, yoyo: true, repeat: -1, duration: Phaser.Math.Between(400, 900) });
    });
    anclas.forEach((x) => {
      g.fillStyle(0xc1121f); g.fillTriangle(x - 12, 52, x, 60, x - 12, 68); g.fillTriangle(x + 12, 52, x, 60, x + 12, 68);
      g.fillStyle(0x9d0208); g.fillCircle(x, 60, 5);
    });
  }

  crearObjetos() {
    const lista = [['d_reloj', 120], ['d_cuadro', 360], ['d_calcetin', 600], ['d_caja', 840]];
    const correcto = Phaser.Math.Between(0, lista.length - 1);
    this.objetos = lista.map(([clave, x], i) => {
      const o = this.add.image(x, 330, clave).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
      if (i === correcto) this.escondite = o;
      o.on('pointerdown', () => this.revisarObjeto(o));
      o.on('pointerover', () => o.setTint(0xfff3b0));
      o.on('pointerout', () => o.clearTint());
      // número para revisarlo con el teclado
      this.add.circle(x - o.width / 2 - 8, 330 - o.height + 4, 13, 0x07122b).setStrokeStyle(2, 0xffd60a);
      txt(this, x - o.width / 2 - 8, 330 - o.height + 4, String(i + 1), 14, '#ffd60a');
      return o;
    });
  }

  tecla(e) {
    if (!this.jugando) return;
    const k = (e.key || '').toUpperCase();
    if (['1', '2', '3', '4'].includes(k)) { this.revisarObjeto(this.objetos[Number(k) - 1]); return; }
    if (/^[A-Z]$/.test(k)) {
      Sonido.efecto('tecla');
      this.teclear(k);
    }
  }

  revisarObjeto(o) {
    if (!this.jugando || this.llaveObtenida) return;
    Sonido.efecto('click');
    this.tweens.add({ targets: o, angle: { from: -8, to: 8 }, yoyo: true, repeat: 2, duration: 60, onComplete: () => o.setAngle(0) });
    if (o !== this.escondite) {
      Sonido.efecto('toc');
      textoFlotante(this, o.x, o.y - o.height - 10, 'Aquí no hay nada...', '#ffe8d6');
      return;
    }
    this.llaveObtenida = true;
    Sonido.efecto('llave');
    chispas(this, o.x, o.y - o.height / 2, 0xffd60a, 26);
    const { llave, brillo } = crearLlaveBrillante(this, o.x, o.y - o.height / 2, 60);
    this.tweens.add({
      targets: [llave, brillo], y: '-=70', duration: 500, ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: [llave, brillo], x: 912, y: 72, duration: 600, ease: 'Sine.easeIn',
          onComplete: () => { llave.destroy(); brillo.destroy(); this.hud.llaveObtenida(); },
        });
      },
    });
    Radio.mostrar('¡Encontraste la llave escondida del taller! Sigue enviando regalos.');
  }

  update(t, delta) {
    if (!this.jugando) return;
    const dt = delta / 1000;
    this.tiempo += dt;
    this.cinta.tilePositionX -= this.velocidad * dt;

    // Siempre hay varios regalos esperando: mientras más rápido escribas, más rápido terminas
    this.proxCaja -= delta;
    const ultima = this.cajas[this.cajas.length - 1];
    const hayEspacio = (!ultima || ultima.x > 45) && this.tiempo - this.ultimaCreacion >= 0.4;
    const minimo = 3 + Math.floor(this.aciertos / 8);
    if (hayEspacio && (this.proxCaja <= 0 || this.cajas.length < minimo)) {
      this.crearCaja();
      this.proxCaja = this.intervalo;
    }

    for (const caja of this.cajas.slice()) {
      caja.x += this.velocidad * dt;
      if (caja.x > 990) {
        Phaser.Utils.Array.Remove(this.cajas, caja);
        caja.destroy();
        this.fallo(920, 172, '¡Se pasó un regalo!');
      }
    }
    this.actualizarHUD();
  }

  crearCaja() {
    const nivel = this.aciertos < 8 ? 0 : this.aciertos < 16 ? 1 : 2;
    const usadas = this.cajas.map((c) => c.letra);
    const libres = LETRAS_NIVEL[nivel].split('').filter((l) => !usadas.includes(l));
    if (!libres.length) return;
    const letra = Phaser.Utils.Array.GetRandom(libres);
    this.ultimaCreacion = this.tiempo;
    const i = Phaser.Math.Between(0, COLORES.length - 1);

    const caja = this.add.container(-30, 166).setDepth(5);
    const img = this.add.image(0, 0, 'regalo_' + i);
    const disco = this.add.circle(0, 8, 14, 0xffffff).setStrokeStyle(3, 0x07122b);
    const t = this.add.text(0, 8, letra, {
      fontFamily: FUENTE, fontSize: '18px', color: '#07122b',
    }).setOrigin(0.5);
    caja.add([img, disco, t]);
    caja.letra = letra;
    caja.color = COLORES[i];
    img.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.jugando && this.enviar(caja));
    this.cajas.push(caja);
  }

  teclear(letra) {
    const opciones = this.cajas.filter((c) => c.letra === letra && c.x > -20);
    if (!opciones.length) {
      this.combo = 0;
      Sonido.efecto('error');
      textoFlotante(this, 480, 230, `No hay regalo con la "${letra}"`, '#ff8fa3');
      return;
    }
    // el que esté más cerca de caerse
    this.enviar(opciones.reduce((a, b) => (a.x > b.x ? a : b)));
  }

  enviar(caja) {
    if (!this.cajas.includes(caja)) return;
    Phaser.Utils.Array.Remove(this.cajas, caja);
    Sonido.efecto('enviar');
    const cont = this.contenedores.find((k) => k.color === caja.color);
    this.tweens.add({ targets: caja, x: cont.x, duration: 360, ease: 'Sine.easeOut' });
    this.tweens.add({
      targets: caja, y: cont.y - 30, scale: 0.6, duration: 360, ease: 'Back.easeIn',
      onComplete: () => {
        caja.destroy();
        this.acierto(cont);
      },
    });
  }

  acierto(cont) {
    this.aciertos++;
    this.combo = this.tiempo - this.ultimoAcierto < 1.6 ? this.combo + 1 : 1;
    this.ultimoAcierto = this.tiempo;
    Sonido.efecto('campana');
    Sonido.tono(700 + Math.min(this.combo, 10) * 70, 0.1, 'square', 0.1);
    chispas(this, cont.x, cont.y - 40, cont.color.hex);
    this.tweens.add({ targets: cont, scaleY: 1.1, yoyo: true, duration: 90 });
    if (this.combo >= 3) {
      textoFlotante(this, cont.x, cont.y - 100, `COMBO x${this.combo}`, '#ffd60a');
      Sonido.efecto('combo');
    }
    if (this.combo > 0 && this.combo % 5 === 0) {
      this.tiempo = Math.max(0, this.tiempo - 1);
      textoFlotante(this, 860, 60, '-1 s', '#80ffdb');
    }
    this.velocidad += 3;
    this.intervalo = Math.max(520, this.intervalo - 35);
    this.actualizarHUD();

    if (this.aciertos >= this.meta) {
      const porTiempo = this.tiempo <= this.TIEMPO_3 ? 3 : this.tiempo <= this.TIEMPO_2 ? 2 : 1;
      const estrellas = Math.min(porTiempo, this.vidas);
      terminarNivel(this, this.indice, true, estrellas, `¡${this.meta} regalos en ${this.tiempo.toFixed(1)} segundos!`);
    }
  }

  fallo(x, y, mensaje) {
    if (!this.jugando) return;
    this.vidas--;
    this.combo = 0;
    Sonido.efecto('golpe');
    this.cameras.main.shake(200, 0.01);
    textoFlotante(this, x, y, mensaje, '#ff6b6b');
    if (this.vidas <= 0) terminarNivel(this, this.indice, false, 0, 'Se cayeron demasiados regalos.');
  }

  actualizarHUD() {
    this.hud.vidas(this.vidas);
    this.hud.texto(`Regalos: ${this.aciertos} / ${this.meta}`, `Tiempo: ${this.tiempo.toFixed(1)} s`);
  }
}
