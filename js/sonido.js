// Música y efectos generados con Web Audio (no hacen falta archivos de sonido).
// Hay dos canales: música (más baja) y efectos (más fuertes), para que los
// efectos siempre se escuchen por encima de la música.
// La melodía es "Jingle Bells", que es de dominio público.
const Sonido = {
  ctx: null,
  maestro: null,
  canalMusica: null,
  canalEfectos: null,
  sonando: false,
  // Si se definen pistas (archivos de música), se usan en lugar de la melodía generada.
  // { nombre: { archivo, vol } }
  pistas: null,
  temaPedido: null,
  temaActual: null,
  reproductores: {},

  iniciar() {
    if (!this.ctx) {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.ctx = ctx;
        const compresor = ctx.createDynamicsCompressor();
        compresor.connect(ctx.destination);
        this.maestro = ctx.createGain();
        this.maestro.connect(compresor);
        this.canalMusica = ctx.createGain();
        this.canalMusica.gain.value = 0.45;
        this.canalMusica.connect(this.maestro);
        this.canalEfectos = ctx.createGain();
        this.canalEfectos.gain.value = 1.3;
        this.canalEfectos.connect(this.maestro);
        // Un segundo de ruido blanco para crujidos, golpes, viento...
        const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const datos = buf.getChannelData(0);
        for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
        this.bufferRuido = buf;
        this.aplicarSilencio();
      } catch (e) { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.iniciarMusica();
  },

  aplicarSilencio() {
    if (this.maestro) this.maestro.gain.value = Progreso.datos.silencio ? 0 : 1;
    const btn = document.getElementById('btnSonido');
    if (btn) btn.innerHTML = Progreso.datos.silencio ? ICONO_SILENCIO : ICONO_SONIDO;
  },

  alternar() {
    Progreso.datos.silencio = !Progreso.datos.silencio;
    Progreso.guardar();
    this.aplicarSilencio();
  },

  // Nota con forma de onda; "fin" desliza la frecuencia; "destino" elige el canal
  tono(freq, dur = 0.12, tipo = 'square', vol = 0.1, retraso = 0, fin = null, destino = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, retraso);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t);
    if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(destino || this.canalEfectos);
    o.start(t);
    o.stop(t + dur + 0.05);
  },

  // Ruido filtrado: crujidos de nieve, golpes, viento, vidrio...
  ruido(dur = 0.1, { vol = 0.3, filtro = 'lowpass', freq = 1000, freqFin = null, q = 1, retraso = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + retraso;
    const fuente = this.ctx.createBufferSource();
    fuente.buffer = this.bufferRuido;
    const f = this.ctx.createBiquadFilter();
    f.type = filtro;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freqFin) f.frequency.exponentialRampToValueAtTime(freqFin, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    fuente.connect(f); f.connect(g); g.connect(this.canalEfectos);
    fuente.start(t, Math.random() * 0.5);
    fuente.stop(t + dur + 0.05);
  },

  efecto(nombre) {
    if (!this.ctx) return;
    // Evita que el mismo efecto se amontone (por ejemplo muchos golpes a la vez)
    this.ultimo = this.ultimo || {};
    const ahora = this.ctx.currentTime;
    if (this.ultimo[nombre] && ahora - this.ultimo[nombre] < 0.05) return;
    this.ultimo[nombre] = ahora;
    const r = (a, b) => a + Math.random() * (b - a);
    switch (nombre) {
      // ---- interfaz ----
      case 'click':   this.tono(880, 0.05, 'square', 0.08); this.ruido(0.03, { vol: 0.15, filtro: 'highpass', freq: 3000 }); break;
      case 'tecla':   this.ruido(0.035, { vol: 0.35, filtro: 'highpass', freq: r(2500, 3500) }); this.tono(r(1700, 1900), 0.025, 'square', 0.04); break;
      // ---- regalos y aciertos ----
      case 'enviar':  this.ruido(0.25, { vol: 0.35, filtro: 'bandpass', freq: 500, freqFin: 2500, q: 2 }); break;
      case 'campana': // cascabel al caer en el saco
        [1568, 2093, 2637].forEach((f, i) => this.tono(f, 0.3, 'sine', 0.16, i * 0.03));
        this.ruido(0.15, { vol: 0.18, filtro: 'highpass', freq: 6000 });
        break;
      case 'combo':   [1319, 1568, 1976, 2637].forEach((f, i) => this.tono(f, 0.12, 'square', 0.07, i * 0.05)); break;
      case 'acierto': this.tono(988, 0.1, 'square', 0.12); this.tono(1319, 0.16, 'square', 0.12, 0.08); break;
      case 'regalo':  [1047, 1319, 1568, 2093].forEach((f, i) => this.tono(f, 0.14, 'triangle', 0.18, i * 0.06)); this.ruido(0.2, { vol: 0.12, filtro: 'highpass', freq: 6000 }); break;
      case 'llave':   [784, 988, 1175, 1568, 2093].forEach((f, i) => this.tono(f, 0.18, 'triangle', 0.18, i * 0.07)); break;
      case 'victoria':
        [523, 659, 784, 1047].forEach((f, i) => this.tono(f, i === 3 ? 0.7 : 0.16, 'square', 0.12, i * 0.14));
        [1568, 2093].forEach((f, i) => this.tono(f, 0.5, 'sine', 0.08, 0.42 + i * 0.05));
        break;
      // ---- errores y golpes ----
      case 'error':   this.tono(110, 0.28, 'sawtooth', 0.16); this.tono(117, 0.28, 'square', 0.1); break;
      case 'golpe':   this.ruido(0.22, { vol: 0.55, freq: 700 }); this.tono(130, 0.28, 'sine', 0.35, 0, 45); break;
      case 'toc':     [0, 0.09].forEach((d) => this.ruido(0.05, { vol: 0.35, filtro: 'bandpass', freq: 1100, q: 4, retraso: d })); break;
      // ---- movimiento ----
      case 'pisada':  this.ruido(0.07, { vol: 0.16, freq: r(700, 1100) }); break;
      case 'salto':   this.tono(300, 0.16, 'square', 0.1, 0, 720); this.ruido(0.1, { vol: 0.12, filtro: 'bandpass', freq: 900, freqFin: 2200 }); break;
      case 'aterrizar': this.ruido(0.1, { vol: 0.3, freq: 450 }); break;
      case 'viento':  this.ruido(2.2, { vol: 0.22, filtro: 'bandpass', freq: 300, freqFin: 1100, q: 0.8 }); break;
      // ---- hielo ----
      case 'grieta':
        this.ruido(0.08, { vol: 0.45, filtro: 'highpass', freq: 2500 });
        this.tono(1900, 0.07, 'sawtooth', 0.08, 0, 500);
        this.tono(1200, 0.1, 'square', 0.05, 0.05, 300);
        break;
      case 'chapuzon':
        this.ruido(0.6, { vol: 0.6, freq: 1500, freqFin: 200 });
        this.tono(420, 0.5, 'sine', 0.25, 0, 60);
        break;
      // ---- lobos y fogatas ----
      case 'aullido':
        this.tono(330, 0.5, 'sine', 0.16, 0, 640); this.tono(640, 0.8, 'sine', 0.16, 0.5, 380);
        this.tono(334, 0.5, 'triangle', 0.06, 0, 650);
        break;
      case 'grunido': for (let i = 0; i < 6; i++) this.tono(r(70, 95), 0.09, 'sawtooth', 0.12, i * 0.08); break;
      case 'chasquido': this.ruido(0.04, { vol: 0.12, filtro: 'highpass', freq: r(1500, 4000) }); break;
      // ---- jefe final ----
      case 'lanzar':  this.ruido(0.18, { vol: 0.35, filtro: 'bandpass', freq: 800, freqFin: 2600, q: 2 }); break;
      case 'splat':   this.ruido(0.2, { vol: 0.5, freq: 1600 }); this.tono(220, 0.15, 'sine', 0.2, 0, 80); break;
      case 'carbon':  this.ruido(0.18, { vol: 0.25, freq: 350 }); break;
      case 'vidrio':
        this.ruido(0.18, { vol: 0.35, filtro: 'highpass', freq: 4500 });
        [2600, 3100, 3700].forEach((f, i) => this.tono(f, 0.12, 'sine', 0.08, i * 0.02));
        break;
      case 'risa':    [262, 233, 208, 185].forEach((f, i) => { this.tono(f, 0.12, 'square', 0.1, i * 0.14); this.tono(f * 1.01, 0.12, 'sawtooth', 0.06, i * 0.14); }); break;
      case 'jefe':    this.tono(320, 0.2, 'square', 0.12, 0, 140); break;
      // ---- camión DeltaX ----
      case 'bocina':
        [0, 0.32].forEach((d) => {
          this.tono(392, 0.26, 'square', 0.14, d); this.tono(494, 0.26, 'square', 0.1, d);
          this.tono(394, 0.26, 'sawtooth', 0.06, d);
        });
        break;
      case 'paquete': this.tono(150, 0.16, 'sine', 0.35, 0, 60); this.ruido(0.1, { vol: 0.3, freq: 500 }); break;
      case 'portazo': this.ruido(0.16, { vol: 0.5, freq: 900 }); this.tono(95, 0.18, 'sine', 0.3, 0, 50); break;
      case 'puerta':  this.tono(180, 0.5, 'sawtooth', 0.1, 0, 90); this.ruido(0.4, { vol: 0.2, freq: 600 }); break;
      default: break;
    }
  },

  // Motor del camión: ronroneo que sigue sonando hasta llamar a .detener()
  motor() {
    if (!this.ctx) return { acelerar() {}, velocidad() {}, detener() {} };
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(48, t);
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 9;
    const lfoG = this.ctx.createGain();
    lfoG.gain.value = 7;
    lfo.connect(lfoG); lfoG.connect(o.frequency);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 380;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.3);
    o.connect(f); f.connect(g); g.connect(this.canalEfectos);
    o.start(t); lfo.start(t);
    const ctx = this.ctx;
    let apagado = false;
    return {
      acelerar() {
        if (apagado) return;
        const a = ctx.currentTime;
        o.frequency.linearRampToValueAtTime(95, a + 0.9);
        g.gain.linearRampToValueAtTime(0.3, a + 0.4);
      },
      // el sonido sube con la velocidad (para manejar el camión)
      velocidad(v) {
        if (apagado) return;
        const a = ctx.currentTime;
        o.frequency.setTargetAtTime(46 + Math.abs(v) * 5.5, a, 0.12);
        g.gain.setTargetAtTime(0.16 + Math.min(Math.abs(v), 14) * 0.012, a, 0.15);
      },
      detener() {
        if (apagado) return;
        apagado = true;
        const a = ctx.currentTime;
        g.gain.cancelScheduledValues(a);
        g.gain.setValueAtTime(g.gain.value, a);
        g.gain.linearRampToValueAtTime(0.0001, a + 0.4);
        o.stop(a + 0.45); lfo.stop(a + 0.45);
      },
    };
  },

  // ---- Música de fondo ----
  iniciarMusica() {
    if (this.sonando || !this.ctx) return;
    this.sonando = true;
    if (this.pistas) {
      this.canalMusica.gain.value = 0.8;
      this.temaActual = null;
      this.tema(this.temaPedido || Object.keys(this.pistas)[0]);
      return;
    }
    this.indice = 0;
    this.proxNota = this.ctx.currentTime + 0.2;
    this.proxBajo = this.proxNota;
    this.bajoIndice = 0;
    setInterval(() => this.programar(), 60);
  },

  // Cambia la música de fondo con un fundido suave entre pistas
  tema(nombre) {
    this.temaPedido = nombre;
    if (!this.ctx || !this.pistas || !this.sonando || this.temaActual === nombre) return;
    const ahora = this.ctx.currentTime;
    const viejo = this.reproductores[this.temaActual];
    if (viejo) {
      viejo.g.gain.cancelScheduledValues(ahora);
      viejo.g.gain.setValueAtTime(viejo.g.gain.value, ahora);
      viejo.g.gain.linearRampToValueAtTime(0, ahora + 1.2);
      clearTimeout(viejo.t);
      viejo.t = setTimeout(() => viejo.el.pause(), 1300);
    }
    this.temaActual = nombre;
    const p = this.pistas[nombre];
    if (!p) return;
    let r = this.reproductores[nombre];
    if (!r) {
      const el = new Audio(p.archivo);
      el.loop = true;
      el.preload = 'auto';
      const g = this.ctx.createGain();
      g.gain.value = 0;
      this.ctx.createMediaElementSource(el).connect(g);
      g.connect(this.canalMusica);
      r = this.reproductores[nombre] = { el, g };
    }
    clearTimeout(r.t);
    r.el.play().catch(() => { /* el navegador aún no deja reproducir */ });
    r.g.gain.cancelScheduledValues(ahora);
    r.g.gain.setValueAtTime(r.g.gain.value, ahora);
    r.g.gain.linearRampToValueAtTime(p.vol, ahora + 1.5);
  },

  programar() {
    const BEAT = 0.21;
    const ahora = this.ctx.currentTime;
    // Si el juego se trabó un momento (o la pestaña estuvo oculta), NO se
    // tocan de golpe todas las notas atrasadas: se salta al tiempo actual.
    if (this.proxNota < ahora - 0.05) this.proxNota = ahora + 0.05;
    if (this.proxBajo < ahora - 0.05) this.proxBajo = ahora + 0.05;
    while (this.proxNota < ahora + 0.35) {
      const [f, d] = MELODIA[this.indice];
      if (f) {
        this.tono(f, d * BEAT * 0.9, 'triangle', 0.09, this.proxNota - ahora, null, this.canalMusica);
        this.tono(f * 2, 0.05, 'sine', 0.02, this.proxNota - ahora, null, this.canalMusica);
      }
      this.proxNota += d * BEAT;
      this.indice = (this.indice + 1) % MELODIA.length;
    }
    while (this.proxBajo < ahora + 0.35) {
      this.tono(BAJO[this.bajoIndice], BEAT * 1.6, 'sine', 0.08, this.proxBajo - ahora, null, this.canalMusica);
      this.proxBajo += BEAT * 2;
      this.bajoIndice = (this.bajoIndice + 1) % BAJO.length;
    }
  },
};

// Íconos dibujados en SVG (sin emojis)
const ICONO_SONIDO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
const ICONO_SILENCIO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';

const N = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 };
const MELODIA = [
  [N.E, 1], [N.E, 1], [N.E, 2], [N.E, 1], [N.E, 1], [N.E, 2], [N.E, 1], [N.G, 1], [N.C, 1.5], [N.D, 0.5], [N.E, 4],
  [N.F, 1], [N.F, 1], [N.F, 1.5], [N.F, 0.5], [N.F, 1], [N.E, 1], [N.E, 1], [N.E, 0.5], [N.E, 0.5],
  [N.E, 1], [N.D, 1], [N.D, 1], [N.E, 1], [N.D, 2], [N.G, 2],
  [N.E, 1], [N.E, 1], [N.E, 2], [N.E, 1], [N.E, 1], [N.E, 2], [N.E, 1], [N.G, 1], [N.C, 1.5], [N.D, 0.5], [N.E, 4],
  [N.F, 1], [N.F, 1], [N.F, 1.5], [N.F, 0.5], [N.F, 1], [N.E, 1], [N.E, 1], [N.E, 0.5], [N.E, 0.5],
  [N.G, 1], [N.G, 1], [N.F, 1], [N.D, 1], [N.C, 4],
];
// 64 tiempos de melodía = 32 notas de bajo (cada una dura 2 tiempos)
const BAJO = [
  130.8, 196, 130.8, 196, 130.8, 196, 130.8, 196,
  174.6, 130.8, 174.6, 130.8, 196, 146.8, 196, 146.8,
  130.8, 196, 130.8, 196, 130.8, 196, 130.8, 196,
  174.6, 130.8, 174.6, 130.8, 196, 146.8, 130.8, 130.8,
];

// El navegador solo deja sonar audio después de que el jugador toca algo
['pointerdown', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, () => Sonido.iniciar(), { passive: true }));
