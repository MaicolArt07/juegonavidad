// Extensión del mapa: niebla de exploración, lobos, zonas seguras,
// regalos perdidos y DeltaX (depósito + camión que recorre el camino).
// Estas funciones se agregan a MapaScene (ver el final del archivo).

const LOBOS_CASAS = [[420, 230], [300, 1450], [820, 1460], [1380, 1420], [2150, 950], [1980, 1460], [2280, 250]];
const FOGATAS = [[180, 420], [520, 1420], [1010, 1270], [1250, 1160], [1430, 1450], [1820, 1180], [2250, 620], [2250, 1380]];
const REGALOS_PERDIDOS = [[6, 160, 1540], [7, 780, 1530], [8, 1500, 1545], [9, 2300, 1480]];

const MapaExploracion = {
  // ---------- DELTAX ----------
  crearDeltaX() {
    const x = 440, y = 1200;
    this.agregarEdificio(x, y, 'deposito');
    txt(this, x, y - 206, 'Centro DeltaX', 16, '#ffa040').setDepth(y + 1);
    [[x - 125 + 40, y - 190 + 127], [x - 125 + 210, y - 190 + 127]].forEach(([lx, ly]) => this.luz(lx, ly, 0xffc46b, 0.4, y + 2));
    this.luz(x, y - 120, 0xff7a00, 0.9, 2600); // faro naranja visible en la oscuridad
  },

  crearCamionRuta() {
    this.camion = this.add.image(0, 0, 'camion').setOrigin(0.5, 1).setScale(0.7);
    this.faroCamion = this.add.image(0, 0, 'brillo').setTint(0xfff3b0).setScale(0.6, 0.3)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(2600);
    this.largoCamino = this.camino.getLength();
    this.camionU = 0.04;
    this.camionDir = 1;
    this.camionPausa = 2;
    // El camión solo llega hasta la primera puerta que siga cerrada
    this.camionLimite = 0.985;
    for (let i = 1; i <= 3; i++) {
      if (Progreso.desbloqueado(i)) continue;
      const gx = NIVELES[i].puerta;
      let mejor = 0, dm = Infinity;
      this.puntosCamino.forEach((p, k) => { const d = Math.abs(p.x - gx); if (d < dm) { dm = d; mejor = k; } });
      this.camionLimite = mejor / (this.puntosCamino.length - 1) - 0.035;
      break;
    }
    this.colocarCamion();
  },

  colocarCamion(dx = 0) {
    const p = this.camino.getPointAt(this.camionU);
    if (dx) this.camion.setTexture(dx > 0 ? 'camion_der' : 'camion');
    this.camion.setPosition(p.x, p.y + 6).setDepth(p.y + 6);
    const frente = this.camion.texture.key === 'camion_der' ? 1 : -1;
    this.faroCamion.setPosition(p.x + frente * 80, p.y - 8);
  },

  actualizarCamion(dt) {
    if (!this.camion) return;
    if (this.camionPausa > 0) { this.camionPausa -= dt; return; }
    const antes = this.camino.getPointAt(this.camionU).x;
    this.camionU += this.camionDir * 110 * dt / this.largoCamino;
    if (this.camionU >= this.camionLimite) { this.camionU = this.camionLimite; this.camionDir = -1; this.camionPausa = 2.5; }
    if (this.camionU <= 0.04) { this.camionU = 0.04; this.camionDir = 1; this.camionPausa = 3; }
    this.colocarCamion(this.camino.getPointAt(this.camionU).x - antes);
  },

  // ---------- ZONAS SEGURAS ----------
  crearZonasSeguras() {
    this.zonasSeguras = [
      { x: 440, y: 1250, r: 160, nombre: 'el Centro DeltaX' },
      { x: 120, y: 1120, r: 110, nombre: 'la cabaña' },
    ];
    NIVELES.forEach((n) => this.zonasSeguras.push({ x: n.entrada[0], y: n.entrada[1], r: 85, nombre: n.nombre }));

    const anillo = this.add.graphics().setDepth(-48);
    FOGATAS.forEach(([x, y]) => {
      this.add.image(x, y, 'fogata').setOrigin(0.5, 1).setDepth(y);
      this.add.particles(x, y - 20, 'copo', {
        speedY: { min: -70, max: -30 }, speedX: { min: -12, max: 12 }, lifespan: 650,
        scale: { start: 1, end: 0 }, tint: [0xffd60a, 0xff7b00, 0xff4d00], blendMode: 'ADD', frequency: 35,
      }).setDepth(y + 1);
      this.luz(x, y - 20, 0xff9f1c, 1.3, 2600); // se ve desde lejos en la oscuridad
      anillo.lineStyle(3, 0xffb703, 0.45);
      anillo.strokeEllipse(x, y - 10, 220, 120);
      anillo.fillStyle(0xffb703, 0.08);
      anillo.fillEllipse(x, y - 10, 220, 120);
      this.obstaculos.create(x, y - 8, 'particula').setDisplaySize(40, 14).setVisible(false).refreshBody();
      this.rectsEdificios.push(new Phaser.Geom.Rectangle(x - 80, y - 90, 160, 140));
      this.zonasSeguras.push({ x, y: y - 10, r: 115, nombre: 'la fogata' });
    });
  },

  enZonaSegura(x, y) {
    return this.zonasSeguras.find((z) => Phaser.Math.Distance.Between(x, y, z.x, z.y) < z.r) || null;
  },

  region(x) { return MUROS_X.filter((w) => x > w).length; },

  zonaSeguraCercana(x, y) {
    const reg = this.region(x);
    const misma = this.zonasSeguras.filter((z) => this.region(z.x) === reg);
    const lista = misma.length ? misma : this.zonasSeguras;
    return lista.reduce((a, b) =>
      (Phaser.Math.Distance.Between(x, y, a.x, a.y) < Phaser.Math.Distance.Between(x, y, b.x, b.y) ? a : b));
  },

  // ---------- REGALOS PERDIDOS EN LA OSCURIDAD ----------
  crearRegalosPerdidos() {
    REGALOS_PERDIDOS.forEach(([id, x, y]) => {
      if (Progreso.datos.regalos.includes(id)) return;
      const reg = this.add.image(x, y, 'regalo_' + (id % 4)).setScale(0.55).setOrigin(0.5, 1).setDepth(y);
      reg.id = id;
      this.regalos.push(reg);
    });
  },

  // ---------- NIEBLA (lo no explorado está oscuro) ----------
  crearNiebla() {
    this.CELDA = 80;
    this.COLUMNAS = Math.ceil(this.W / this.CELDA);
    this.niebla = this.add.renderTexture(0, 0, this.W, this.H).setOrigin(0).setDepth(2500);
    this.niebla.fill(0x02040c, 0.94);
    this.pincel = this.make.image({ x: 0, y: 0, key: 'pincel', add: false });
    this.explorado = new Set(Progreso.datos.explorado || []);
    this.explorado.forEach((c) => {
      this.borrarNiebla((c % this.COLUMNAS) * this.CELDA + this.CELDA / 2, Math.floor(c / this.COLUMNAS) * this.CELDA + this.CELDA / 2, 1);
    });
    this.ultimaNiebla = null;
    this.actualizarNiebla();
  },

  borrarNiebla(x, y, escala = 1.4) {
    this.pincel.setScale(escala).setPosition(x, y);
    this.niebla.erase(this.pincel);
  },

  actualizarNiebla() {
    const j = this.jugador;
    if (!j || !this.niebla) return;
    if (this.ultimaNiebla && Phaser.Math.Distance.Between(this.ultimaNiebla.x, this.ultimaNiebla.y, j.x, j.y) < 20) return;
    this.ultimaNiebla = { x: j.x, y: j.y };
    this.borrarNiebla(j.x, j.y - 20);
    const c = Math.floor((j.y - 20) / this.CELDA) * this.COLUMNAS + Math.floor(j.x / this.CELDA);
    if (!this.explorado.has(c)) {
      this.explorado.add(c);
      Progreso.datos.explorado = [...this.explorado];
      Progreso.guardar();
    }
  },

  // ---------- LOBOS ----------
  crearLobos() {
    this.lobos = LOBOS_CASAS.map(([x, y]) => {
      const l = this.physics.add.sprite(x, y, 'lobo').setOrigin(0.5, 1).setScale(1.25);
      l.body.setSize(30, 12).setOffset(16, 30);
      l.casa = { x, y };
      l.estado = 'pasear';
      l.timer = 0;
      l.destino = null;
      l.ojos = this.add.image(x, y, 'brillo').setTint(0xffd60a).setScale(0.09).setBlendMode(Phaser.BlendModes.ADD).setDepth(2650);
      l.alerta = txt(this, x, y - 50, '!', 28, '#ff4d4d').setDepth(2700).setVisible(false);
      return l;
    });
    this.physics.add.collider(this.lobos, this.obstaculos);
    this.physics.add.collider(this.lobos, this.muros);
    this.puertas.forEach((p) => p && this.physics.add.collider(this.lobos, p.puerta));
  },

  crearAvisoLobos() {
    this.avisoLobo = txt(this, 480, 92, '¡UN LOBO TE PERSIGUE! Corre a una zona segura', 22, '#ff6b6b')
      .setScrollFactor(0).setDepth(4000).setVisible(false);
    this.avisoSeguro = txt(this, 480, 92, 'ZONA SEGURA: aquí los lobos no entran', 16, '#80ffdb')
      .setScrollFactor(0).setDepth(4000).setVisible(false);
    this.flechaSegura = this.add.image(0, 0, 'flecha').setDepth(2700).setVisible(false);
    this.tweens.add({ targets: this.avisoLobo, alpha: 0.4, yoyo: true, repeat: -1, duration: 300 });
  },

  actualizarLobos(dt, t) {
    if (!this.lobos) return;
    const j = this.jugador;
    const segura = this.enZonaSegura(j.x, j.y);
    const activo = !this.bloqueado && this.estadoHielo === 'normal';
    let persiguiendo = false;

    for (const l of this.lobos) {
      const d = Phaser.Math.Distance.Between(l.x, l.y, j.x, j.y);
      l.timer -= dt;
      let vel = 0, tx = l.x, ty = l.y;

      if (l.estado === 'pasear') {
        if (!l.destino || l.timer <= 0 || Phaser.Math.Distance.Between(l.x, l.y, l.destino.x, l.destino.y) < 10) {
          l.destino = { x: l.casa.x + Phaser.Math.Between(-160, 160), y: l.casa.y + Phaser.Math.Between(-110, 110) };
          l.timer = Phaser.Math.FloatBetween(2, 4);
        }
        tx = l.destino.x; ty = l.destino.y; vel = 55;
        if (activo && !segura && d < 230) {
          l.estado = 'alerta';
          l.timer = 0.6;
          Sonido.efecto('aullido');
          if (!this.registry.get('avisoLobos')) {
            this.registry.set('avisoLobos', true);
            Radio.mostrar('¡Un lobo te vio! Corre a una zona segura: fogatas, cabañas, entradas o el Centro DeltaX.', 5000);
          }
        }
      } else if (l.estado === 'alerta') {
        l.setFlipX(j.x < l.x);
        if (l.timer <= 0) { l.estado = 'perseguir'; l.timer = 5; Sonido.efecto('grunido'); }
      } else if (l.estado === 'perseguir') {
        tx = j.x; ty = j.y;
        vel = d < 100 ? 300 : 235; // al final da un salto
        persiguiendo = true;
        if (segura || !activo || l.timer <= 0 || d > 480) {
          l.estado = 'volver';
          if (segura) textoFlotante(this, l.x, l.y - 40, 'Grrr...', '#ced4da');
        } else if (d < 24) {
          this.atrapado();
        }
      } else if (l.estado === 'volver') {
        tx = l.casa.x; ty = l.casa.y; vel = 110;
        if (Phaser.Math.Distance.Between(l.x, l.y, tx, ty) < 24) { l.estado = 'pasear'; l.timer = 0; }
      }

      // Los lobos no entran a las zonas seguras
      const zs = this.enZonaSegura(l.x, l.y);
      if (zs) {
        const ang = Math.atan2(l.y - zs.y, l.x - zs.x);
        tx = l.x + Math.cos(ang) * 100; ty = l.y + Math.sin(ang) * 100;
        vel = Math.max(vel, 140);
        if (l.estado === 'perseguir') l.estado = 'volver';
      }

      if (vel > 0) {
        const dx = tx - l.x, dy = ty - l.y, dd = Math.hypot(dx, dy) || 1;
        l.setVelocity(dx / dd * vel, dy / dd * vel);
        if (Math.abs(dx) > 2) l.setFlipX(dx < 0);
        l.setAngle(Math.sin(t / (vel > 200 ? 40 : 90) + l.casa.x) * 5);
      } else {
        l.setVelocity(0, 0);
        l.setAngle(0);
      }
      l.setDepth(l.y);
      l.ojos.setPosition(l.x + (l.flipX ? -26 : 26), l.y - 35).setVisible(d < 650);
      l.alerta.setPosition(l.x, l.y - 64).setVisible(l.estado === 'alerta' || l.estado === 'perseguir');
    }

    // Avisos y flecha hacia la zona segura más cercana
    this.avisoLobo.setVisible(persiguiendo);
    this.avisoSeguro.setVisible(!persiguiendo && !!segura && this.lobos.some((l) => l.estado === 'volver'));
    if (persiguiendo) {
      const z = this.zonaSeguraCercana(j.x, j.y);
      const ang = Math.atan2(z.y - j.y, z.x - j.x);
      this.flechaSegura.setVisible(true).setRotation(ang)
        .setPosition(j.x + Math.cos(ang) * 60, j.y - 24 + Math.sin(ang) * 60);
    } else {
      this.flechaSegura.setVisible(false);
    }
  },

  atrapado() {
    if (this.atrapando) return;
    this.atrapando = true;
    this.bloqueado = true;
    this.objetivo = null;
    this.jugador.setVelocity(0, 0);
    this.lobos.forEach((l) => { l.estado = 'volver'; });
    Sonido.efecto('golpe');
    Sonido.efecto('grunido');
    this.cameras.main.shake(300, 0.015);
    this.cameras.main.flash(250, 150, 0, 0);
    textoFlotante(this, this.jugador.x, this.jugador.y - 60, '¡Te atrapó un lobo!', '#ff6b6b');
    this.time.delayedCall(700, () => {
      this.cameras.main.fadeOut(450);
      this.time.delayedCall(470, () => {
        const z = this.zonaSeguraCercana(this.jugador.x, this.jugador.y);
        this.jugador.setPosition(z.x, z.y + 20);
        this.ultimaNiebla = null;
        this.cameras.main.fadeIn(600);
        Radio.mostrar(`¡Un lobo te atrapó! Despertaste en ${z.nombre}. Cuando un lobo te vea, corre a una zona segura.`, 5000);
        this.bloqueado = false;
        this.atrapando = false;
      });
    });
  },
};

Object.assign(MapaScene.prototype, MapaExploracion);
