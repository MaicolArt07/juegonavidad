// Dibuja TODAS las imágenes del juego con código (canvas), sin archivos externos.
// Si después quieres usar tus propios dibujos, en preload() pon por ejemplo:
//   this.load.image('operador', 'assets/operador.png');
// con el mismo nombre, y quita el dibujo correspondiente de aquí.

// ---------- Ayudas de dibujo ----------
const D = {
  rect(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); },
  circ(c, col, x, y, r) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); },
  elip(c, col, x, y, rx, ry) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); },
  poly(c, col, p) {
    c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath(); c.fill();
  },
  radial(c, x, y, r, paradas) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    paradas.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  },
  lineal(c, x0, y0, x1, y1, paradas) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    paradas.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  },
  estrella(c, col, cx, cy, rExt, rInt, puntas = 5) {
    const p = [];
    for (let i = 0; i < puntas * 2; i++) {
      const r = i % 2 ? rInt : rExt;
      const a = -Math.PI / 2 + i * Math.PI / puntas;
      p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    D.poly(c, col, p);
  },
  brillo(c, x, y, r, col) {
    c.fillStyle = D.radial(c, x, y, r, [[0, col], [1, 'rgba(255,255,255,0)']]);
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  },
};

// Números al azar que siempre salen iguales (para que los dibujos no cambien)
function aleatorio(semilla) {
  let s = semilla % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function oscurecer(hex, f = 0.6) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}

// Pino con nieve; opcionalmente con luces de colores
function dibujarPino(c, ox, oy, w, h, op = {}) {
  const cx = ox + w / 2;
  const r = aleatorio(op.semilla || 3);
  D.rect(c, op.tronco || '#5c3a21', cx - w * 0.07, oy + h * 0.84, w * 0.14, h * 0.16);
  const capas = [[0.42, 0.86, 0.5], [0.2, 0.64, 0.4], [0.0, 0.4, 0.29]];
  capas.forEach(([t, b, hw]) => {
    const tip = oy + h * t, base = oy + h * b, half = w * hw, m = base - tip;
    c.fillStyle = D.lineal(c, cx - half, 0, cx + half, 0, [[0, op.oscuro || '#123524'], [0.6, op.claro || '#2d6a4f'], [1, op.oscuro || '#1b4332']]);
    c.beginPath();
    c.moveTo(cx, tip);
    c.lineTo(cx + half, base);
    for (let k = 1; k <= 4; k++) c.lineTo(cx + half - (half * 2) * (k / 4) + half * 0.12, base - (k % 2 ? 5 : 0));
    c.lineTo(cx - half, base);
    c.closePath();
    c.fill();
    if (op.nieve !== false) {
      D.poly(c, op.colorNieve || '#f3f8ff', [
        cx, tip,
        cx + half * 0.55, tip + m * 0.56, cx + half * 0.3, tip + m * 0.47, cx + half * 0.08, tip + m * 0.6,
        cx - half * 0.22, tip + m * 0.46, cx - half * 0.55, tip + m * 0.56,
      ]);
      D.elip(c, op.colorNieve || '#f3f8ff', cx - half * 0.55, base - 3, half * 0.3, 3);
      D.elip(c, op.colorNieve || '#f3f8ff', cx + half * 0.45, base - 2, half * 0.25, 2.5);
    }
    if (op.luces) {
      const cols = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0', '#ff99c8'];
      for (let k = 0; k < (op.luces === true ? 4 : op.luces); k++) {
        const f = 0.55 + r() * 0.4;
        const y = tip + m * f;
        const span = half * f * 0.85;
        const x = cx + (r() * 2 - 1) * span;
        const col = cols[Math.floor(r() * cols.length)];
        D.brillo(c, x, y, 6, col);
        D.circ(c, col, x, y, 2.2);
      }
    }
  });
}

function dibujarRegalo(c, x, y, w, h, col) {
  c.fillStyle = D.lineal(c, x, y, x + w, y + h, [[0, col], [1, oscurecer(col)]]);
  c.fillRect(x, y + h * 0.22, w, h * 0.78);
  D.rect(c, 'rgba(255,255,255,0.2)', x, y + h * 0.22, w, h * 0.12);
  D.rect(c, '#ffd60a', x + w * 0.43, y + h * 0.22, w * 0.14, h * 0.78);
  D.rect(c, '#ffd60a', x, y + h * 0.5, w, h * 0.13);
  D.elip(c, '#ffd60a', x + w * 0.33, y + h * 0.13, w * 0.18, h * 0.1);
  D.elip(c, '#ffd60a', x + w * 0.67, y + h * 0.13, w * 0.18, h * 0.1);
  D.circ(c, '#e0a800', x + w * 0.5, y + h * 0.17, w * 0.08);
}

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    this.lienzo = (clave, w, h, fn) => {
      if (this.textures.exists(clave)) this.textures.remove(clave);
      const t = this.textures.createCanvas(clave, w, h);
      const c = t.getContext();
      fn(c, w, h);
      t.refresh();
      return t;
    };
    this.personajes();
    this.mapa();
    this.niveles();
    this.fondos();
    this.deltax();
    this.varios();
    // Los personajes pixelados se ven nítidos al agrandarlos
    ['operador', 'santa', 'grunon', 'reno'].forEach((k) =>
      this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST));
    this.scene.start('Menu');
  }

  // ---------- PERSONAJES ----------
  personajes() {
    // Operador: casco amarillo, bufanda roja, chaleco naranja
    this.lienzo('operador', 32, 48, (c) => {
      const r = (col, x, y, w, h) => D.rect(c, col, x, y, w, h);
      r('#ffcc00', 8, 0, 16, 8); r('#ffcc00', 5, 6, 22, 3); r('#e63946', 8, 4, 16, 2); r('#fff3b0', 10, 1, 4, 2);
      r('#f1c27d', 10, 9, 12, 9); r('#f4a0a0', 10, 14, 3, 2); r('#f4a0a0', 19, 14, 3, 2);
      r('#000000', 13, 12, 2, 2); r('#000000', 18, 12, 2, 2);
      r('#ff7f11', 6, 20, 20, 14); r('#ff7f11', 2, 21, 4, 11); r('#ff7f11', 26, 21, 4, 11);
      r('#eeeeee', 6, 27, 20, 2);
      r('#c1121f', 7, 17, 18, 4); r('#c1121f', 20, 20, 4, 8); r('#ffffff', 20, 26, 4, 2);
      r('#2a9d8f', 2, 31, 4, 3); r('#2a9d8f', 26, 31, 4, 3);
      r('#1d3557', 8, 34, 7, 11); r('#1d3557', 17, 34, 7, 11);
      r('#4a2c1a', 7, 44, 9, 4); r('#4a2c1a', 16, 44, 9, 4);
    });

    // Papá Noel
    this.lienzo('santa', 40, 52, (c) => {
      const r = (col, x, y, w, h) => D.rect(c, col, x, y, w, h);
      r('#d62828', 10, 3, 20, 9); D.poly(c, '#d62828', [28, 3, 36, 9, 30, 11]); r('#ffffff', 34, 8, 4, 4);
      r('#ffffff', 8, 11, 24, 4);
      r('#f1c27d', 12, 15, 16, 8); r('#000000', 15, 17, 2, 2); r('#000000', 23, 17, 2, 2); r('#e8998d', 19, 19, 3, 3);
      r('#d62828', 7, 30, 26, 14); r('#d62828', 3, 31, 4, 10); r('#d62828', 33, 31, 4, 10);
      r('#111111', 3, 40, 4, 3); r('#111111', 33, 40, 4, 3);
      r('#111111', 7, 38, 26, 4); r('#ffd60a', 17, 37, 6, 6); r('#111111', 19, 39, 2, 2);
      D.poly(c, '#ffffff', [9, 21, 31, 21, 29, 32, 20, 37, 11, 32]); r('#ffffff', 13, 21, 14, 3);
      r('#d62828', 11, 44, 8, 5); r('#d62828', 21, 44, 8, 5);
      r('#111111', 10, 48, 10, 4); r('#111111', 20, 48, 10, 4);
    });

    // El Gruñón (villano original): sombrero torcido, abrigo morado, ojos amarillos
    this.lienzo('grunon', 56, 72, (c) => {
      const r = (col, x, y, w, h) => D.rect(c, col, x, y, w, h);
      D.poly(c, '#1b1b2f', [12, 22, 42, 22, 34, 8, 47, 1, 27, 5]);
      r('#7b2cbf', 13, 17, 28, 4);
      r('#9aa5b1', 16, 21, 24, 19);
      r('#ffd60a', 19, 26, 7, 4); r('#ffd60a', 30, 26, 7, 4); r('#d00000', 23, 27, 2, 2); r('#d00000', 31, 27, 2, 2);
      D.poly(c, '#111111', [17, 22, 27, 25, 27, 27, 17, 24]); D.poly(c, '#111111', [39, 22, 29, 25, 29, 27, 39, 24]);
      r('#6c757d', 27, 29, 3, 5);
      r('#3a0ca3', 21, 35, 14, 2); r('#3a0ca3', 20, 36, 2, 2); r('#3a0ca3', 34, 36, 2, 2);
      r('#ffffff', 24, 35, 2, 2); r('#ffffff', 30, 35, 2, 2);
      D.poly(c, '#5a189a', [12, 40, 44, 40, 51, 66, 5, 66]);
      r('#240046', 5, 63, 46, 4); r('#240046', 27, 40, 2, 24);
      D.circ(c, '#ffd60a', 31, 48, 2); D.circ(c, '#ffd60a', 31, 56, 2);
      r('#5a189a', 3, 42, 9, 17); r('#5a189a', 44, 42, 9, 17);
      r('#9aa5b1', 3, 58, 9, 5); r('#9aa5b1', 44, 58, 9, 5);
      r('#240046', 15, 66, 9, 4); r('#240046', 32, 66, 9, 4);
      r('#111111', 11, 69, 13, 3); r('#111111', 32, 69, 13, 3);
    });

    // Reno (mirando a la derecha)
    this.lienzo('reno', 64, 56, (c) => {
      c.strokeStyle = '#d4a373'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(48, 12); c.lineTo(44, 2); c.moveTo(46, 7); c.lineTo(40, 4);
      c.moveTo(54, 12); c.lineTo(58, 2); c.moveTo(56, 7); c.lineTo(62, 5); c.stroke();
      D.elip(c, '#8b5a2b', 28, 30, 20, 11);
      D.poly(c, '#8b5a2b', [40, 26, 46, 12, 54, 14, 48, 30]);
      D.elip(c, '#8b5a2b', 52, 16, 8, 6);
      D.circ(c, '#ff1e1e', 60, 17, 3.5); D.brillo(c, 60, 17, 7, 'rgba(255,60,60,0.8)');
      D.circ(c, '#000000', 52, 14, 1.5);
      D.rect(c, '#6f4518', 14, 36, 4, 16); D.rect(c, '#6f4518', 22, 36, 4, 16);
      D.rect(c, '#6f4518', 34, 36, 4, 16); D.rect(c, '#6f4518', 40, 36, 4, 16);
      D.elip(c, '#f5ebe0', 28, 35, 12, 4);
      D.rect(c, '#c1121f', 40, 22, 8, 4); D.circ(c, '#ffd60a', 44, 27, 2);
    });

    // Trineo
    this.lienzo('trineo', 150, 80, (c) => {
      D.elip(c, '#7f5539', 30, 16, 20, 15); D.rect(c, '#d4a373', 24, 2, 12, 4);
      dibujarRegalo(c, 38, 2, 18, 18, '#3a86ff');
      c.fillStyle = D.lineal(c, 0, 18, 0, 58, [[0, '#e63946'], [1, '#9d0208']]);
      c.beginPath(); c.moveTo(8, 22); c.lineTo(112, 22); c.quadraticCurveTo(128, 8, 140, 14);
      c.quadraticCurveTo(132, 22, 124, 54); c.lineTo(20, 56); c.quadraticCurveTo(6, 44, 8, 22); c.fill();
      c.strokeStyle = '#ffd60a'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(10, 26); c.lineTo(112, 26); c.quadraticCurveTo(126, 14, 136, 16); c.stroke();
      c.lineWidth = 4;
      c.beginPath(); c.moveTo(6, 72); c.lineTo(128, 72); c.quadraticCurveTo(146, 72, 142, 58); c.stroke();
      D.rect(c, '#ffd60a', 30, 54, 4, 18); D.rect(c, '#ffd60a', 100, 54, 4, 18);
    });
  }

  // ---------- MAPA ----------
  mapa() {
    this.lienzo('suelo_mapa', 256, 256, (c) => {
      D.rect(c, '#dbe7f5', 0, 0, 256, 256);
      const r = aleatorio(21);
      for (let i = 0; i < 26; i++) {
        c.fillStyle = D.radial(c, 0, 0, 1, [[0, '#fff'], [1, '#fff']]);
        D.elip(c, 'rgba(255,255,255,0.45)', r() * 256, r() * 256, 10 + r() * 30, 5 + r() * 14);
      }
      for (let i = 0; i < 260; i++) D.circ(c, r() > 0.5 ? '#c8d7ea' : '#eef5ff', r() * 256, r() * 256, 0.8 + r() * 1.8);
      for (let i = 0; i < 14; i++) D.circ(c, '#ffffff', r() * 256, r() * 256, 1);
    });

    this.lienzo('pino', 72, 112, (c) => dibujarPino(c, 0, 0, 72, 112, { semilla: 5 }));
    this.lienzo('pino_chico', 50, 78, (c) => dibujarPino(c, 0, 0, 50, 78, { semilla: 8, claro: '#40916c' }));
    this.lienzo('pino_grande', 100, 156, (c) => dibujarPino(c, 0, 0, 100, 156, { semilla: 13, oscuro: '#0f2e20' }));
    this.lienzo('pino_luces', 76, 118, (c) => dibujarPino(c, 0, 0, 76, 118, { semilla: 17, luces: 5 }));

    // Taller de juguetes
    this.lienzo('z_taller', 220, 180, (c) => {
      D.elip(c, 'rgba(40,60,100,0.25)', 110, 174, 104, 8);
      c.fillStyle = D.lineal(c, 0, 72, 0, 176, [[0, '#ae2012'], [1, '#6a040f']]);
      c.fillRect(30, 72, 160, 102);
      for (let y = 80; y < 172; y += 12) D.rect(c, 'rgba(0,0,0,0.18)', 30, y, 160, 2);
      [[46, 100], [140, 100]].forEach(([x, y]) => {
        D.rect(c, '#3d2b1f', x - 4, y - 4, 42, 38);
        c.fillStyle = D.radial(c, x + 17, y + 15, 30, [[0, '#fff3b0'], [1, '#f4a261']]);
        c.fillRect(x, y, 34, 30);
        D.rect(c, '#3d2b1f', x + 15, y, 4, 30); D.rect(c, '#3d2b1f', x, y + 13, 34, 4);
        D.rect(c, '#ffffff', x - 5, y + 30, 44, 5);
      });
      D.rect(c, '#5e3a1f', 94, 114, 32, 60); D.rect(c, '#4a2c1a', 94, 114, 32, 4);
      D.circ(c, '#ffd60a', 120, 146, 2.5);
      c.strokeStyle = '#2d6a4f'; c.lineWidth = 5; c.beginPath(); c.arc(110, 132, 8, 0, Math.PI * 2); c.stroke();
      D.circ(c, '#e63946', 110, 141, 3);
      D.rect(c, '#e9c46a', 82, 96, 56, 15); D.rect(c, '#7f5539', 82, 96, 56, 2);
      c.fillStyle = '#5e3a1f'; c.font = 'bold 11px "Russo One", sans-serif'; c.textAlign = 'center'; c.fillText('TALLER', 110, 108);
      D.rect(c, '#6c584c', 148, 24, 22, 44); D.rect(c, '#ffffff', 145, 19, 28, 8);
      D.poly(c, '#3d2b1f', [14, 78, 110, 14, 206, 78]);
      D.poly(c, '#f8fbff', [8, 80, 110, 8, 212, 80, 200, 88, 175, 80, 150, 90, 125, 79, 100, 90, 75, 80, 50, 89, 25, 80]);
      const cols = ['#ff595e', '#ffca3a', '#8ac926', '#4cc9f0'];
      for (let i = 0; i < 13; i++) {
        const x = 22 + i * 14.6, y = 92 + (i % 2) * 2;
        D.brillo(c, x, y, 6, cols[i % 4]); D.circ(c, cols[i % 4], x, y, 2.4);
      }
      D.elip(c, '#ffffff', 40, 174, 28, 6); D.elip(c, '#ffffff', 182, 174, 24, 5);
    });

    // Entrada al bosque
    this.lienzo('z_bosque', 220, 190, (c) => {
      D.elip(c, 'rgba(40,60,100,0.25)', 110, 184, 104, 7);
      dibujarPino(c, -4, 6, 92, 180, { semilla: 31, luces: 3 });
      dibujarPino(c, 132, 6, 92, 180, { semilla: 37, luces: 3 });
      D.elip(c, '#b9c7da', 110, 182, 40, 7);
      D.rect(c, '#6f4518', 60, 66, 12, 118); D.rect(c, '#6f4518', 148, 66, 12, 118);
      D.rect(c, '#8b5a2b', 50, 52, 120, 28); D.rect(c, '#5e3a1f', 50, 76, 120, 4);
      c.fillStyle = '#fff3b0'; c.font = 'bold 15px "Russo One", sans-serif'; c.textAlign = 'center'; c.fillText('BOSQUE', 110, 72);
      D.elip(c, '#ffffff', 110, 51, 62, 6);
      [[66, 92], [154, 92]].forEach(([x, y]) => {
        D.brillo(c, x, y + 8, 16, 'rgba(255,210,120,0.9)');
        D.rect(c, '#2b2d42', x - 5, y, 10, 14); D.rect(c, '#ffe8a3', x - 3, y + 3, 6, 8);
      });
    });

    // Árbol gigante
    this.lienzo('z_arbol', 200, 250, (c) => {
      D.elip(c, 'rgba(40,60,100,0.25)', 100, 244, 90, 7);
      D.brillo(c, 100, 32, 40, 'rgba(255,214,10,0.7)');
      dibujarPino(c, 6, 30, 188, 216, { semilla: 41, luces: 7 });
      D.estrella(c, '#ffd60a', 100, 30, 20, 8);
      D.estrella(c, '#fff3b0', 100, 30, 9, 4);
      dibujarRegalo(c, 36, 222, 24, 22, '#e63946');
      dibujarRegalo(c, 64, 226, 20, 18, '#3a86ff');
      dibujarRegalo(c, 120, 224, 24, 20, '#9d4edd');
      dibujarRegalo(c, 146, 228, 18, 16, '#38b000');
    });

    // Fortaleza del Gruñón
    this.lienzo('z_fortaleza', 240, 210, (c) => {
      D.elip(c, 'rgba(40,40,80,0.35)', 120, 204, 115, 8);
      c.fillStyle = D.lineal(c, 0, 40, 0, 206, [[0, '#4a4e69'], [1, '#22223b']]);
      c.fillRect(8, 52, 54, 152); c.fillRect(178, 52, 54, 152);
      c.fillStyle = D.lineal(c, 0, 90, 0, 206, [[0, '#3c3f58'], [1, '#1b1b2f']]);
      c.fillRect(40, 90, 160, 114);
      c.fillStyle = 'rgba(0,0,0,0.25)';
      for (let y = 96; y < 200; y += 12) for (let x = 40 + ((y / 12) % 2) * 10; x < 200; x += 20) c.fillRect(x, y, 18, 1.5);
      for (let x = 40; x < 200; x += 20) D.rect(c, '#3c3f58', x, 80, 12, 12);
      for (let x = 8; x < 62; x += 16) D.rect(c, '#4a4e69', x, 42, 10, 12);
      for (let x = 178; x < 232; x += 16) D.rect(c, '#4a4e69', x, 42, 10, 12);
      D.poly(c, '#5a189a', [2, 44, 35, 0, 68, 44]); D.poly(c, '#5a189a', [172, 44, 205, 0, 238, 44]);
      D.poly(c, '#f3f8ff', [24, 14, 35, 0, 46, 14, 40, 12, 35, 16, 30, 12]);
      D.poly(c, '#f3f8ff', [194, 14, 205, 0, 216, 14, 210, 12, 205, 16, 200, 12]);
      [[35, 100], [205, 100], [35, 150], [205, 150], [90, 118], [150, 118]].forEach(([x, y]) => {
        D.brillo(c, x, y, 16, 'rgba(199,125,255,0.9)');
        D.rect(c, '#e0aaff', x - 5, y - 8, 10, 16); D.rect(c, '#240046', x - 1, y - 8, 2, 16);
      });
      c.fillStyle = '#0b0b14'; c.beginPath(); c.moveTo(94, 206); c.lineTo(94, 165);
      c.arc(120, 165, 26, Math.PI, 0); c.lineTo(146, 206); c.closePath(); c.fill();
      c.strokeStyle = '#6c757d'; c.lineWidth = 3;
      for (let x = 100; x <= 140; x += 10) { c.beginPath(); c.moveTo(x, 150); c.lineTo(x, 206); c.stroke(); }
      for (let x = 42; x < 200; x += 9) D.poly(c, '#caf0f8', [x, 92, x + 6, 92, x + 3, 100 + (x % 7)]);
      D.rect(c, '#adb5bd', 34, 0, 2, 10);
      D.elip(c, '#ffffff', 30, 205, 26, 5); D.elip(c, '#ffffff', 210, 205, 26, 5);
    });

    // Cabaña de inicio
    this.lienzo('cabana', 150, 120, (c) => {
      D.elip(c, 'rgba(40,60,100,0.25)', 75, 115, 70, 6);
      for (let y = 52; y < 114; y += 10) {
        c.fillStyle = D.lineal(c, 0, y, 0, y + 10, [[0, '#a47148'], [1, '#6f4518']]);
        c.fillRect(18, y, 114, 10);
        D.circ(c, '#d4a373', 18, y + 5, 5); D.circ(c, '#d4a373', 132, y + 5, 5);
      }
      D.rect(c, '#3d2b1f', 62, 76, 26, 38);
      D.rect(c, '#3d2b1f', 96, 66, 26, 22);
      c.fillStyle = D.radial(c, 109, 77, 16, [[0, '#fff3b0'], [1, '#f4a261']]); c.fillRect(99, 69, 20, 16);
      D.rect(c, '#6c584c', 100, 14, 16, 30); D.rect(c, '#ffffff', 97, 10, 22, 6);
      D.poly(c, '#3d2b1f', [6, 56, 75, 12, 144, 56]);
      D.poly(c, '#f8fbff', [2, 58, 75, 6, 148, 58, 136, 64, 112, 56, 90, 66, 65, 56, 40, 66, 16, 57]);
      D.elip(c, '#ffffff', 30, 115, 22, 5); D.elip(c, '#ffffff', 124, 115, 20, 5);
    });

    // Farol
    this.lienzo('farol', 22, 70, (c) => {
      D.rect(c, '#1f2937', 9, 18, 4, 48); D.rect(c, '#1f2937', 5, 64, 12, 6);
      D.rect(c, '#1f2937', 3, 6, 16, 14);
      c.fillStyle = D.radial(c, 11, 13, 9, [[0, '#ffffff'], [1, '#ffd27a']]); c.fillRect(5, 8, 12, 10);
      D.poly(c, '#1f2937', [1, 7, 11, 0, 21, 7]); D.poly(c, '#ffffff', [4, 6, 11, 1, 18, 6]);
    });

    // Puerta con candado (vista desde arriba, vertical)
    this.lienzo('puerta', 44, 150, (c) => {
      D.rect(c, '#4a2c1a', 6, 0, 32, 12); D.rect(c, '#4a2c1a', 6, 138, 32, 12);
      c.fillStyle = D.lineal(c, 10, 0, 34, 0, [[0, '#8b5a2b'], [1, '#6f4518']]); c.fillRect(10, 10, 24, 130);
      for (let y = 14; y < 138; y += 16) D.rect(c, 'rgba(0,0,0,0.25)', 10, y, 24, 2);
      D.rect(c, '#343a40', 8, 34, 28, 5); D.rect(c, '#343a40', 8, 110, 28, 5);
      D.elip(c, '#ffffff', 22, 3, 17, 5); D.elip(c, '#ffffff', 22, 141, 17, 5);
    });
    this.lienzo('candado', 30, 36, (c) => {
      c.strokeStyle = '#ced4da'; c.lineWidth = 4;
      c.beginPath(); c.arc(15, 14, 8, Math.PI, 0); c.lineTo(23, 18); c.moveTo(7, 14); c.lineTo(7, 18); c.stroke();
      c.fillStyle = D.lineal(c, 0, 16, 0, 34, [[0, '#ffe066'], [1, '#c99700']]); c.fillRect(3, 16, 24, 19);
      D.circ(c, '#3d2b1f', 15, 23, 3); D.rect(c, '#3d2b1f', 14, 24, 2, 6);
    });
  }

  // ---------- NIVELES ----------
  niveles() {
    COLORES.forEach((col, i) => this.lienzo('regalo_' + i, 44, 48, (c) => dibujarRegalo(c, 1, 0, 42, 48, col.css)));

    this.lienzo('llave', 46, 24, (c) => {
      const oro = D.lineal(c, 0, 0, 46, 24, [[0, '#fff3b0'], [0.5, '#ffd60a'], [1, '#b08800']]);
      c.strokeStyle = oro; c.lineWidth = 5; c.beginPath(); c.arc(11, 12, 7, 0, Math.PI * 2); c.stroke();
      c.fillStyle = oro; c.fillRect(18, 9.5, 26, 5); c.fillRect(34, 14, 4, 7); c.fillRect(40, 14, 4, 5);
    });

    this.lienzo('cinta', 64, 40, (c) => {
      D.rect(c, '#2b2d42', 0, 0, 64, 40);
      for (let i = 0; i < 4; i++) D.rect(c, '#4a4e69', i * 16, 0, 8, 40);
      D.rect(c, '#8d99ae', 0, 0, 64, 3);
    });

    this.lienzo('saco', 150, 130, (c) => {
      c.fillStyle = D.lineal(c, 0, 30, 150, 130, [[0, '#c08552'], [1, '#7f5539']]);
      c.beginPath(); c.moveTo(28, 36); c.quadraticCurveTo(0, 126, 42, 128); c.lineTo(108, 128);
      c.quadraticCurveTo(150, 126, 122, 36); c.quadraticCurveTo(75, 50, 28, 36); c.fill();
      D.elip(c, '#4a2c1a', 75, 38, 47, 11);
      dibujarRegalo(c, 46, 14, 26, 26, '#ffffff'); dibujarRegalo(c, 76, 8, 28, 30, '#ffe5ec');
      D.elip(c, '#7f5539', 75, 44, 49, 7);
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.setLineDash([5, 5]); c.lineWidth = 2;
      c.beginPath(); c.moveTo(30, 110); c.quadraticCurveTo(75, 120, 120, 110); c.stroke(); c.setLineDash([]);
    });

    // Objetos de la pared del taller (uno esconde la llave)
    this.lienzo('d_reloj', 72, 96, (c) => {
      D.rect(c, '#5e3a1f', 26, 56, 20, 40); D.circ(c, '#ffd60a', 36, 86, 6);
      D.circ(c, '#7f5539', 36, 34, 30); D.circ(c, '#fdf0d5', 36, 34, 24);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; D.circ(c, '#3d2b1f', 36 + Math.cos(a) * 20, 34 + Math.sin(a) * 20, 1.5); }
      c.strokeStyle = '#3d2b1f'; c.lineWidth = 3; c.beginPath(); c.moveTo(36, 34); c.lineTo(36, 18); c.moveTo(36, 34); c.lineTo(48, 38); c.stroke();
      D.elip(c, '#2d6a4f', 24, 6, 10, 5); D.elip(c, '#2d6a4f', 46, 6, 10, 5);
      D.circ(c, '#e63946', 34, 7, 3); D.circ(c, '#e63946', 39, 5, 3);
    });
    this.lienzo('d_cuadro', 96, 76, (c) => {
      D.rect(c, '#b08968', 0, 0, 96, 76); D.rect(c, '#7f5539', 4, 4, 88, 68);
      c.fillStyle = D.lineal(c, 0, 8, 0, 68, [[0, '#0b1026'], [1, '#3a5189']]); c.fillRect(8, 8, 80, 60);
      D.poly(c, '#e8f1ff', [8, 68, 40, 26, 64, 52, 74, 40, 88, 68]);
      D.circ(c, '#fff6d5', 72, 20, 7);
      dibujarPino(c, 20, 40, 18, 28, { semilla: 4 });
    });
    this.lienzo('d_calcetin', 58, 84, (c) => {
      D.poly(c, '#d62828', [10, 16, 42, 16, 42, 52, 54, 62, 52, 80, 22, 80, 10, 66]);
      D.rect(c, '#38b000', 10, 30, 32, 5); D.rect(c, '#38b000', 10, 44, 32, 5);
      D.elip(c, '#ffffff', 46, 74, 8, 6); D.rect(c, '#ffffff', 6, 2, 40, 16);
      D.circ(c, '#ffffff', 10, 4, 4);
    });
    this.lienzo('d_caja', 96, 66, (c) => {
      c.strokeStyle = '#343a40'; c.lineWidth = 5; c.beginPath(); c.arc(48, 22, 16, Math.PI, 0); c.stroke();
      c.fillStyle = D.lineal(c, 0, 20, 0, 66, [[0, '#e63946'], [1, '#9d0208']]); c.fillRect(4, 20, 88, 44);
      D.rect(c, '#6a040f', 4, 32, 88, 3); D.rect(c, '#ffd60a', 42, 28, 12, 10);
      c.fillStyle = '#ffffff'; c.font = 'bold 10px "Russo One", sans-serif'; c.textAlign = 'center'; c.fillText('HERRAMIENTAS', 48, 54);
    });

    // Bosque helado
    this.lienzo('munieco', 48, 70, (c) => {
      const bola = (x, y, r) => {
        c.fillStyle = D.radial(c, x - r * 0.3, y - r * 0.3, r * 1.4, [[0, '#ffffff'], [0.7, '#e3ecf7'], [1, '#aabbd4']]);
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      };
      bola(24, 54, 15); bola(24, 32, 11.5); bola(24, 16, 8.5);
      D.rect(c, '#1b1b1b', 16, 0, 16, 9); D.rect(c, '#1b1b1b', 12, 8, 24, 3); D.rect(c, '#c1121f', 16, 6, 16, 2);
      D.circ(c, '#111', 21, 14, 1.5); D.circ(c, '#111', 27, 14, 1.5);
      D.poly(c, '#f77f00', [24, 16, 34, 18, 24, 19]);
      D.rect(c, '#c1121f', 14, 22, 20, 4); D.rect(c, '#c1121f', 26, 24, 4, 9);
      D.circ(c, '#333', 24, 31, 1.6); D.circ(c, '#333', 24, 37, 1.6); D.circ(c, '#333', 24, 50, 1.8);
      c.strokeStyle = '#6f4518'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(13, 31); c.lineTo(2, 22); c.moveTo(35, 31); c.lineTo(46, 22); c.stroke();
    });
    this.lienzo('hielo', 76, 16, (c) => {
      D.elip(c, 'rgba(144,224,239,0.95)', 38, 8, 37, 7);
      D.elip(c, 'rgba(202,240,248,0.9)', 34, 7, 28, 4);
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(18, 6); c.lineTo(30, 4); c.moveTo(42, 9); c.lineTo(56, 6); c.stroke();
    });
    this.lienzo('tronco_colgante', 60, 300, (c) => {
      c.strokeStyle = '#5c4033'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(14, 0); c.lineTo(14, 250); c.moveTo(46, 0); c.lineTo(46, 250); c.stroke();
      c.fillStyle = D.lineal(c, 0, 246, 0, 266, [[0, '#8b5a2b'], [1, '#4a2c1a']]); c.fillRect(2, 248, 56, 18);
      D.elip(c, '#d4a373', 3, 257, 3, 9); D.elip(c, '#ffffff', 30, 248, 30, 5);
      for (let x = 4; x < 56; x += 8) D.poly(c, '#caf0f8', [x, 265, x + 7, 265, x + 3.5, 274 + ((x * 7) % 24)]);
    });

    // Árbol gigante
    this.lienzo('rama', 156, 30, (c) => {
      c.fillStyle = D.lineal(c, 0, 4, 0, 30, [[0, '#2d6a4f'], [1, '#123524']]);
      c.beginPath(); c.moveTo(2, 12); c.quadraticCurveTo(78, 2, 154, 12);
      for (let x = 154; x >= 2; x -= 8) c.lineTo(x - 4, 22 + ((x / 8) % 2) * 6);
      c.closePath(); c.fill();
      c.fillStyle = '#f3f8ff'; c.beginPath(); c.moveTo(4, 12); c.quadraticCurveTo(78, -1, 152, 12);
      for (let x = 150; x >= 6; x -= 12) c.lineTo(x - 6, 13 + ((x / 12) % 2) * 4);
      c.closePath(); c.fill();
      D.circ(c, '#e63946', 40, 26, 3.5); D.circ(c, '#ffd60a', 100, 27, 3.5); D.circ(c, '#4cc9f0', 128, 25, 3);
    });
    this.lienzo('follaje', 170, 130, (c) => {
      const r = aleatorio(77);
      for (let i = 0; i < 26; i++) {
        const x = 20 + r() * 130, y = 18 + r() * 95;
        D.elip(c, i % 3 ? '#1b4332' : '#2d6a4f', x, y, 22 + r() * 18, 14 + r() * 10);
      }
      for (let i = 0; i < 8; i++) D.elip(c, '#f3f8ff', 20 + r() * 130, 15 + r() * 40, 14, 4);
      ['#e63946', '#ffd60a', '#4cc9f0'].forEach((col, i) => D.circ(c, col, 40 + i * 40, 70 + (i % 2) * 20, 5));
    });
    this.lienzo('bola', 26, 32, (c) => {
      D.rect(c, '#ffd60a', 10, 0, 6, 6);
      c.fillStyle = D.radial(c, 9, 13, 16, [[0, '#ffffff'], [0.4, '#dddddd'], [1, '#777777']]);
      c.beginPath(); c.arc(13, 18, 12, 0, Math.PI * 2); c.fill();
      D.elip(c, 'rgba(255,255,255,0.9)', 9, 13, 3, 4);
    });
    this.lienzo('estrella_grande', 110, 110, (c) => {
      D.brillo(c, 55, 55, 55, 'rgba(255,214,10,0.8)');
      D.estrella(c, '#ffb703', 55, 55, 36, 15);
      D.estrella(c, '#ffe066', 55, 53, 26, 11);
      D.estrella(c, '#fff8d6', 55, 52, 12, 5);
    });

    // Fortaleza
    this.lienzo('bolanieve', 20, 20, (c) => {
      c.fillStyle = D.radial(c, 7, 7, 12, [[0, '#ffffff'], [0.7, '#e3ecf7'], [1, '#9fb3d0']]);
      c.beginPath(); c.arc(10, 10, 9, 0, Math.PI * 2); c.fill();
    });
    this.lienzo('carbon', 24, 22, (c) => {
      D.brillo(c, 12, 11, 12, 'rgba(255,120,0,0.6)');
      D.poly(c, '#1c1c1c', [4, 8, 10, 2, 19, 4, 22, 12, 16, 20, 6, 18]);
      c.strokeStyle = '#ff7b00'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(8, 9); c.lineTo(13, 12); c.lineTo(17, 9); c.moveTo(12, 12); c.lineTo(11, 17); c.stroke();
    });
    this.lienzo('jaula', 100, 130, (c) => {
      const metal = D.lineal(c, 0, 0, 100, 0, [[0, '#6c757d'], [0.5, '#e9ecef'], [1, '#6c757d']]);
      c.strokeStyle = metal; c.lineWidth = 4;
      for (let x = 8; x <= 92; x += 12) { c.beginPath(); c.moveTo(x, 30); c.lineTo(x, 120); c.stroke(); }
      c.beginPath(); c.arc(50, 34, 44, Math.PI, 0); c.stroke();
      c.fillStyle = metal; c.fillRect(4, 28, 92, 6);
      D.rect(c, '#343a40', 0, 118, 100, 12);
      c.strokeStyle = '#adb5bd'; c.lineWidth = 3; c.beginPath(); c.arc(50, 0, 8, 0, Math.PI); c.stroke();
      c.fillStyle = D.lineal(c, 0, 100, 0, 116, [[0, '#ffe066'], [1, '#c99700']]); c.fillRect(42, 101, 16, 14);
      D.circ(c, '#3d2b1f', 50, 107, 2);
    });
  }

  // ---------- FONDOS ----------
  fondos() {
    this.lienzo('cielo', 960, 540, (c) => {
      c.fillStyle = D.lineal(c, 0, 0, 0, 540, [[0, '#030616'], [0.55, '#14224d'], [1, '#3a5189']]);
      c.fillRect(0, 0, 960, 540);
      // aurora boreal
      c.globalCompositeOperation = 'lighter';
      [['#2ec4b6', 95], ['#80ffdb', 135], ['#7b2cbf', 170]].forEach(([col, y], i) => {
        c.strokeStyle = col; c.globalAlpha = 0.06;
        for (let k = 0; k < 7; k++) {
          c.lineWidth = 46 - k * 6;
          c.beginPath(); c.moveTo(-20, y + k * 3);
          c.bezierCurveTo(260, y - 80 + i * 25, 620, y + 90, 980, y - 35);
          c.stroke();
        }
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      const r = aleatorio(7);
      for (let i = 0; i < 240; i++) {
        const t = r();
        c.fillStyle = `rgba(255,255,255,${0.3 + t * 0.7})`;
        const s = t > 0.92 ? 2 : 1;
        c.fillRect(r() * 960, r() * 400, s, s);
      }
    });

    this.lienzo('luna', 150, 150, (c) => {
      D.brillo(c, 75, 75, 75, 'rgba(255,246,213,0.55)');
      c.fillStyle = D.radial(c, 66, 66, 40, [[0, '#fffdf0'], [1, '#f1e4b3']]);
      c.beginPath(); c.arc(75, 75, 34, 0, Math.PI * 2); c.fill();
      D.circ(c, 'rgba(200,185,140,0.45)', 64, 66, 7); D.circ(c, 'rgba(200,185,140,0.4)', 86, 84, 5); D.circ(c, 'rgba(200,185,140,0.35)', 80, 60, 3);
    });

    this.lienzo('montanas', 960, 220, (c) => {
      const r = aleatorio(11);
      const capa = (color, picos, altoMin, altoMax) => {
        const datos = [];
        for (let i = 0; i < picos; i++) datos.push({ x: (i + 0.5) * (960 / picos) + (r() - 0.5) * 50, h: altoMin + r() * (altoMax - altoMin), w: 110 + r() * 80 });
        [-960, 0, 960].forEach((dx) => datos.forEach((p) => {
          const x = p.x + dx;
          D.poly(c, color, [x - p.w, 220, x, 220 - p.h, x + p.w, 220]);
          const k = 0.32;
          D.poly(c, '#e8f1ff', [x, 220 - p.h, x + p.w * k, 220 - p.h * (1 - k), x + p.w * k * 0.5, 220 - p.h * (1 - k) + 8,
            x, 220 - p.h * (1 - k) - 2, x - p.w * k * 0.5, 220 - p.h * (1 - k) + 6, x - p.w * k, 220 - p.h * (1 - k)]);
        }));
      };
      capa('#2c3e70', 7, 110, 190);
      capa('#22325d', 9, 70, 130);
    });

    const bosque = (clave, w, h, color, nieve, paso, altoMin, altoMax, semilla) => this.lienzo(clave, w, h, (c) => {
      const r = aleatorio(semilla);
      const arboles = [];
      for (let x = 0; x < w; x += paso + r() * paso * 0.6) arboles.push({ x, alto: altoMin + r() * (altoMax - altoMin) });
      [-w, 0, w].forEach((dx) => arboles.forEach((a) => {
        const aw = a.alto * 0.55;
        dibujarPino(c, a.x + dx - aw / 2, h - a.alto, aw, a.alto, { oscuro: color, claro: color, tronco: color, colorNieve: nieve, semilla: Math.floor(a.x) + 1 });
      }));
      D.rect(c, color, 0, h - 16, w, 16);
    });
    bosque('bosque_lejos', 960, 260, '#1b2a4a', '#8ea6cf', 30, 120, 220, 5);
    bosque('bosque_cerca', 960, 300, '#0d1b2a', '#d7e3f4', 70, 170, 290, 9);

    this.lienzo('suelo_nieve', 64, 80, (c) => {
      c.fillStyle = D.lineal(c, 0, 0, 0, 80, [[0, '#f4f8ff'], [0.3, '#dbe7f5'], [1, '#9fb3d0']]);
      c.fillRect(0, 0, 64, 80);
      D.rect(c, '#ffffff', 0, 0, 64, 4);
      const r = aleatorio(3);
      for (let i = 0; i < 18; i++) D.circ(c, 'rgba(255,255,255,0.9)', r() * 64, 6 + r() * 70, 0.8 + r());
    });

    this.lienzo('pared_madera', 128, 128, (c) => {
      const tonos = ['#6f4518', '#7f5539', '#8b5a2b', '#704214'];
      for (let i = 0; i < 4; i++) {
        D.rect(c, tonos[i], i * 32, 0, 32, 128);
        D.rect(c, 'rgba(0,0,0,0.3)', i * 32, 0, 2, 128);
        D.rect(c, 'rgba(0,0,0,0.12)', i * 32 + 10, 0, 1, 128);
        D.rect(c, 'rgba(255,255,255,0.06)', i * 32 + 20, 0, 1, 128);
        D.circ(c, '#3d2b1f', i * 32 + 6, 10, 1.5); D.circ(c, '#3d2b1f', i * 32 + 6, 118, 1.5);
      }
      D.elip(c, 'rgba(0,0,0,0.2)', 50, 70, 4, 7);
    });

    this.lienzo('vineta', 960, 540, (c) => {
      c.fillStyle = D.radial(c, 480, 270, 560, [[0, 'rgba(0,0,0,0)'], [0.62, 'rgba(0,0,0,0)'], [1, 'rgba(3,8,30,0.6)']]);
      c.fillRect(0, 0, 960, 540);
    });
  }

  // ---------- DELTAX, LOBOS Y FOGATAS ----------
  deltax() {
    const NAR = '#ff7a00', NAR_OSC = '#d35400', NAR_CLA = '#ffa040';
    const logo = (c, x, y, s, color = '#ffffff') => {
      c.strokeStyle = color; c.lineWidth = Math.max(2, s * 0.22);
      c.beginPath(); c.moveTo(x, y - s * 0.6); c.lineTo(x + s * 0.6, y + s * 0.45); c.lineTo(x - s * 0.6, y + s * 0.45); c.closePath(); c.stroke();
    };
    const textoDeltaX = (c, x, y, tam, color = '#ffffff') => {
      c.fillStyle = color; c.font = `bold ${tam}px "Russo One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('DeltaX', x, y);
    };

    // Camión DeltaX (de lado, mirando a la izquierda). 'camion_der' es el mismo
    // camión mirando a la derecha, con el texto escrito al derecho.
    const dibujarCamion = (c, conTexto) => {
      D.elip(c, 'rgba(20,30,60,0.3)', 95, 98, 88, 6);
      // caja de carga
      c.fillStyle = D.lineal(c, 0, 8, 0, 76, [[0, NAR_CLA], [0.5, NAR], [1, NAR_OSC]]);
      c.fillRect(62, 10, 124, 66);
      D.rect(c, '#ffffff', 62, 56, 124, 6);
      D.rect(c, 'rgba(0,0,0,0.15)', 62, 10, 124, 3);
      if (conTexto) { logo(c, 84, 34, 18); textoDeltaX(c, 136, 34, 21); }
      D.rect(c, '#ffffff', 60, 4, 128, 7);           // nieve arriba
      D.rect(c, '#c0c0c0', 180, 12, 4, 62);          // puerta trasera
      // cabina
      c.fillStyle = D.lineal(c, 0, 28, 0, 78, [[0, NAR_CLA], [1, NAR_OSC]]);
      c.beginPath(); c.moveTo(60, 28); c.lineTo(26, 28); c.lineTo(10, 50); c.lineTo(6, 78); c.lineTo(60, 78); c.closePath(); c.fill();
      D.poly(c, '#a8dcff', [54, 33, 29, 33, 17, 50, 54, 50]);
      D.poly(c, 'rgba(255,255,255,0.6)', [40, 35, 34, 35, 26, 47, 32, 47]);
      D.rect(c, '#ffffff', 24, 26, 36, 4);
      D.rect(c, NAR_OSC, 44, 54, 2, 20);
      D.brillo(c, 6, 64, 12, 'rgba(255,240,150,0.9)'); D.rect(c, '#fff3b0', 4, 60, 6, 8);
      D.rect(c, '#495057', 2, 72, 22, 6);
      // chasis y ruedas
      D.rect(c, '#2b2d42', 4, 76, 182, 8);
      [[34, 86], [132, 86], [162, 86]].forEach(([x, y]) => {
        D.circ(c, '#1b1b1b', x, y, 13); D.circ(c, '#adb5bd', x, y, 6); D.circ(c, '#495057', x, y, 2.5);
      });
    };
    this.lienzo('camion', 190, 104, (c) => dibujarCamion(c, true));
    this.lienzo('camion_der', 190, 104, (c) => {
      c.save(); c.translate(190, 0); c.scale(-1, 1);
      dibujarCamion(c, false);
      c.restore();
      logo(c, 28, 34, 18);
      textoDeltaX(c, 82, 34, 21);
    });

    // Depósito DeltaX (zona segura en el mapa)
    this.lienzo('deposito', 250, 190, (c) => {
      D.elip(c, 'rgba(40,60,100,0.25)', 125, 184, 120, 7);
      c.fillStyle = D.lineal(c, 0, 70, 0, 184, [[0, '#f1f3f5'], [1, '#ced4da']]); c.fillRect(18, 70, 214, 112);
      D.poly(c, NAR, [8, 76, 125, 26, 242, 76]);
      D.poly(c, '#f8fbff', [4, 78, 125, 20, 246, 78, 232, 85, 205, 77, 175, 87, 145, 76, 115, 87, 85, 77, 55, 87, 25, 78]);
      D.rect(c, NAR, 18, 96, 214, 10);
      // portón
      D.rect(c, '#6c757d', 60, 112, 130, 70);
      for (let y = 116; y < 182; y += 9) D.rect(c, '#868e96', 60, y, 130, 4);
      // letrero
      D.rect(c, NAR, 70, 54, 110, 34); D.rect(c, '#ffffff', 70, 54, 110, 3);
      logo(c, 88, 72, 14); textoDeltaX(c, 136, 72, 17);
      // ventanas
      [[30, 116], [200, 116]].forEach(([x, y]) => {
        c.fillStyle = D.radial(c, x + 10, y + 10, 18, [[0, '#fff3b0'], [1, '#f4a261']]); c.fillRect(x, y, 20, 22);
        D.rect(c, '#495057', x + 9, y, 2, 22);
      });
      D.elip(c, '#ffffff', 30, 184, 26, 5); D.elip(c, '#ffffff', 222, 184, 26, 5);
    });

    // Caja de progreso
    this.lienzo('paquete', 34, 30, (c) => {
      c.fillStyle = D.lineal(c, 0, 0, 34, 30, [[0, '#d4a373'], [1, '#a47148']]); c.fillRect(1, 2, 32, 27);
      D.rect(c, NAR, 14, 2, 6, 27); D.rect(c, NAR, 1, 12, 32, 5);
      logo(c, 26, 23, 6, '#7f5539');
    });

    // Lobo (de lado, mirando a la derecha)
    this.lienzo('lobo', 64, 44, (c) => {
      D.poly(c, '#495057', [4, 18, 14, 12, 18, 20, 10, 26]);                  // cola
      c.fillStyle = D.lineal(c, 0, 10, 0, 36, [[0, '#868e96'], [1, '#495057']]);
      c.beginPath(); c.ellipse(30, 23, 18, 10, 0, 0, Math.PI * 2); c.fill();
      D.elip(c, '#ced4da', 32, 28, 12, 4);
      D.poly(c, '#6c757d', [42, 16, 54, 12, 62, 18, 58, 24, 46, 26]);        // cabeza
      D.poly(c, '#495057', [44, 14, 46, 4, 51, 12]); D.poly(c, '#495057', [50, 13, 54, 4, 56, 13]);
      D.circ(c, '#ffd60a', 53, 16, 1.8); D.circ(c, '#000000', 62, 19, 1.5);
      D.poly(c, '#ffffff', [56, 22, 58, 25, 59, 22]);
      ['#495057', '#343a40'].forEach((col, k) => {
        D.rect(c, col, 16 + k * 4, 30, 4, 12); D.rect(c, col, 38 + k * 4, 30, 4, 12);
      });
    });

    // Fogata (zona segura)
    this.lienzo('fogata', 64, 48, (c) => {
      D.elip(c, 'rgba(40,60,100,0.3)', 32, 42, 30, 6);
      c.strokeStyle = '#5c3a21'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(12, 40); c.lineTo(50, 28); c.moveTo(52, 40); c.lineTo(14, 28); c.stroke();
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        D.circ(c, i % 2 ? '#868e96' : '#adb5bd', 32 + Math.cos(a) * -28, 40 + Math.sin(a) * -6, 5);
      }
      D.poly(c, '#ff7b00', [20, 32, 32, 4, 44, 32]); D.poly(c, '#ffd60a', [26, 32, 32, 14, 38, 32]);
    });

    this.lienzo('pincel', 256, 256, (c) => {
      c.fillStyle = D.radial(c, 128, 128, 128, [[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(0, 0, 256, 256);
    });
    this.lienzo('flecha', 44, 30, (c) => {
      D.poly(c, NAR_OSC, [0, 6, 26, 6, 26, 0, 44, 15, 26, 30, 26, 24, 0, 24]);
      D.poly(c, '#ffffff', [4, 10, 30, 10, 30, 6, 38, 15, 30, 24, 30, 20, 4, 20]);
    });
  }

  // ---------- VARIOS ----------
  varios() {
    this.lienzo('copo', 16, 16, (c) => D.brillo(c, 8, 8, 8, 'rgba(255,255,255,1)'));
    this.lienzo('brillo', 128, 128, (c) => {
      c.fillStyle = D.radial(c, 64, 64, 64, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(0, 0, 128, 128);
    });
    this.lienzo('linea', 60, 3, (c) => {
      c.fillStyle = D.lineal(c, 0, 0, 60, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(0, 0, 60, 3);
    });
    this.lienzo('chispa', 14, 14, (c) => D.estrella(c, '#ffffff', 7, 7, 7, 1.6, 4));
    this.lienzo('particula', 8, 8, (c) => D.rect(c, '#ffffff', 0, 0, 8, 8));
    this.lienzo('corazon', 28, 26, (c) => {
      D.circ(c, '#e63946', 7, 8, 7); D.circ(c, '#e63946', 21, 8, 7); D.poly(c, '#e63946', [0, 10, 28, 10, 14, 26]);
      D.circ(c, 'rgba(255,255,255,0.6)', 6, 6, 2.5);
    });
    this.lienzo('estrella', 40, 40, (c) => {
      D.estrella(c, '#b08800', 20, 21, 20, 8.5);
      D.estrella(c, '#ffd60a', 20, 20, 18, 7.5);
      D.estrella(c, '#fff3b0', 18, 17, 6, 2.5);
    });
  }
}
