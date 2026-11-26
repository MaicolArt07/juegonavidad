// Música y efectos generados con Web Audio (no hacen falta archivos de sonido).
// La melodía es "Jingle Bells", que es de dominio público.
const Sonido = {
  ctx: null,
  maestro: null,
  sonando: false,

  iniciar() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.maestro = this.ctx.createGain();
        this.maestro.connect(this.ctx.destination);
        this.aplicarSilencio();
      } catch (e) { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.iniciarMusica();
  },

  aplicarSilencio() {
    if (this.maestro) this.maestro.gain.value = Progreso.datos.silencio ? 0 : 1;
    const btn = document.getElementById('btnSonido');
    if (btn) btn.textContent = Progreso.datos.silencio ? '🔇' : '🔊';
  },

  alternar() {
    Progreso.datos.silencio = !Progreso.datos.silencio;
    Progreso.guardar();
    this.aplicarSilencio();
  },

  // Un tono simple; "fin" hace que la nota se deslice hacia otra frecuencia
  tono(freq, dur = 0.12, tipo = 'square', vol = 0.06, retraso = 0, fin = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + retraso;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t);
    if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.maestro);
    o.start(t);
    o.stop(t + dur + 0.05);
  },

  efecto(nombre) {
    if (!this.ctx) return;
    switch (nombre) {
      case 'click':   this.tono(660, 0.06, 'square', 0.04); break;
      case 'tecla':   this.tono(1400, 0.02, 'square', 0.015); break;
      case 'salto':   this.tono(380, 0.15, 'square', 0.05, 0, 760); break;
      case 'acierto': this.tono(988, 0.08, 'square', 0.05); this.tono(1319, 0.12, 'square', 0.05, 0.08); break;
      case 'error':   this.tono(220, 0.15, 'sawtooth', 0.06); this.tono(160, 0.2, 'sawtooth', 0.06, 0.12); break;
      case 'golpe':   this.tono(140, 0.25, 'sawtooth', 0.08, 0, 60); break;
      case 'lanzar':  this.tono(900, 0.1, 'triangle', 0.08, 0, 450); break;
      case 'jefe':    this.tono(320, 0.18, 'square', 0.06, 0, 140); break;
      case 'regalo':  [1047, 1319, 1568].forEach((f, i) => this.tono(f, 0.1, 'triangle', 0.07, i * 0.06)); break;
      case 'llave':   [784, 988, 1175, 1568, 2093].forEach((f, i) => this.tono(f, 0.14, 'triangle', 0.08, i * 0.07)); break;
      case 'grieta':
        this.tono(1900, 0.06, 'sawtooth', 0.05, 0, 500);
        this.tono(1200, 0.08, 'square', 0.03, 0.05, 300);
        break;
      case 'chapuzon':
        this.tono(420, 0.5, 'sine', 0.12, 0, 60);
        this.tono(220, 0.4, 'sawtooth', 0.04, 0.05, 50);
        break;
      case 'aullido':
        this.tono(330, 0.45, 'sine', 0.07, 0, 620);
        this.tono(620, 0.7, 'sine', 0.07, 0.45, 380);
        break;
      case 'bocina':
        this.tono(392, 0.18, 'square', 0.05); this.tono(392, 0.25, 'square', 0.05, 0.25);
        this.tono(494, 0.18, 'square', 0.03); this.tono(494, 0.25, 'square', 0.03, 0.25);
        break;
      case 'puerta':  this.tono(180, 0.5, 'sawtooth', 0.05, 0, 90); break;
      case 'victoria':
        [523, 659, 784, 1047].forEach((f, i) => this.tono(f, i === 3 ? 0.6 : 0.15, 'square', 0.05, i * 0.14));
        break;
      default: break;
    }
  },

  // ---- Música de fondo ----
  iniciarMusica() {
    if (this.sonando || !this.ctx) return;
    this.sonando = true;
    this.indice = 0;
    this.proxNota = this.ctx.currentTime + 0.2;
    this.proxBajo = this.proxNota;
    this.bajoIndice = 0;
    setInterval(() => this.programar(), 60);
  },

  programar() {
    const BEAT = 0.21;
    const ahora = this.ctx.currentTime;
    while (this.proxNota < ahora + 0.35) {
      const [f, d] = MELODIA[this.indice];
      if (f) {
        this.tono(f, d * BEAT * 0.9, 'triangle', 0.05, this.proxNota - ahora);
        this.tono(f * 2, 0.05, 'sine', 0.012, this.proxNota - ahora); // brillito de campana
      }
      this.proxNota += d * BEAT;
      this.indice = (this.indice + 1) % MELODIA.length;
    }
    while (this.proxBajo < ahora + 0.35) {
      const f = BAJO[this.bajoIndice];
      this.tono(f, BEAT * 1.6, 'sine', 0.045, this.proxBajo - ahora);
      this.proxBajo += BEAT * 2;
      this.bajoIndice = (this.bajoIndice + 1) % BAJO.length;
    }
  },
};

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
  window.addEventListener(ev, () => Sonido.iniciar(), { once: false, passive: true }));
