// Cinemáticas: barras de cine, subtítulos que se escriben solos y tomas de cámara.
// Cada toma: { texto, duracion?, inicio?(), actualizar?(dt, k, tiempo) } con k de 0 a 1.
// Enter, Espacio o un toque: completa el texto o pasa a la siguiente toma. "Saltar" termina.
const $ = (id) => document.getElementById(id);
const facil = (k) => k * k * (3 - 2 * k);

export const Cine = {
  activo: false,
  facil,

  reproducir(tomas, alTerminar) {
    if (!this.listo) {
      this.listo = true;
      addEventListener('keydown', (e) => {
        if (!this.activo) return;
        if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.avanzar(); }
        if (e.code === 'Escape') this.fin();
      }, true);
      $('cine').addEventListener('pointerdown', (e) => { if (e.target.closest('#btnSaltarCine')) return; this.avanzar(); });
      $('btnSaltarCine').addEventListener('click', (e) => { e.stopPropagation(); this.fin(); });
    }
    this.tomas = tomas;
    this.alTerminar = alTerminar;
    this.i = -1;
    this.activo = true;
    const c = $('cine');
    c.classList.remove('oculto');
    requestAnimationFrame(() => c.classList.add('abierto'));
    this.siguiente();
  },

  siguiente() {
    this.i++;
    if (this.i >= this.tomas.length) { this.fin(); return; }
    const t = this.tomas[this.i];
    this.tiempo = 0;
    this.dur = t.duracion || Math.max(5.5, t.texto.length * 0.06 + 2.8);
    this.texto = t.texto;
    this.letras = 0;
    $('cineTexto').textContent = '';
    $('cineSigue').classList.remove('ver');
    t.inicio?.();
  },

  avanzar() {
    if (!this.activo) return;
    if (this.letras < this.texto.length) {
      this.letras = this.texto.length;
      $('cineTexto').textContent = this.texto;
      return;
    }
    this.siguiente();
  },

  fin() {
    if (!this.activo) return;
    this.activo = false;
    const c = $('cine');
    c.classList.remove('abierto');
    setTimeout(() => c.classList.add('oculto'), 500);
    const f = this.alTerminar;
    this.alTerminar = null;
    f?.();
  },

  actualizar(dt) {
    if (!this.activo) return;
    const t = this.tomas[this.i];
    this.tiempo += dt;
    if (this.letras < this.texto.length) {
      this.letras = Math.min(this.texto.length, this.letras + dt * 40);
      $('cineTexto').textContent = this.texto.slice(0, Math.floor(this.letras));
      if (this.letras >= this.texto.length) $('cineSigue').classList.add('ver');
    }
    t.actualizar?.(dt, Math.min(1, this.tiempo / this.dur), this.tiempo);
    if (this.tiempo >= this.dur && this.letras >= this.texto.length) this.siguiente();
  },
};
