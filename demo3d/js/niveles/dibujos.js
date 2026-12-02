// Tarjetas ilustradas (SVG) para explicar un nivel con dibujos en vez de texto.
// Cada tarjeta: una escena pequeña, las flechas con la que hay que pulsar
// iluminada, un título corto y una frase.

const FLECHA = '<path d="M12 4l7 9h-4.5v7h-5v-7H5z" fill="currentColor"/>';
const GIRO = { arriba: 0, der: 90, abajo: 180, izq: -90 };

function tecla(dir, encendidas) {
  return `<span class="mp-tecla${encendidas.includes(dir) ? ' on' : ''}"><svg viewBox="0 0 24 24" style="transform:rotate(${GIRO[dir]}deg)">${FLECHA}</svg></span>`;
}
function miniPad(encendidas = []) {
  return `<div class="mini-pad"><div>${tecla('arriba', encendidas)}</div><div>${tecla('izq', encendidas)}${tecla('abajo', encendidas)}${tecla('der', encendidas)}</div></div>`;
}

// Pista de hielo en perspectiva con tres carriles
const PISTA = `
  <rect width="160" height="100" fill="#dfe9f7"/>
  <polygon points="52,6 108,6 150,96 10,96" fill="#bfe0f7"/>
  <polygon points="52,6 108,6 150,96 10,96" fill="none" stroke="#fff" stroke-width="2.5"/>
  <line x1="70.7" y1="6" x2="56.7" y2="96" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/>
  <line x1="89.3" y1="6" x2="103.3" y2="96" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/>`;

// El operador visto de espaldas, con patines
function operador(x, y = 78, { agachado = false, salto = 0 } = {}) {
  const dy = -salto, alto = agachado ? 0.62 : 1;
  const sombra = `<ellipse cx="${x}" cy="${y + 13}" rx="${9 - salto * 0.15}" ry="2.6" fill="rgba(30,60,100,0.3)"/>`;
  return `${sombra}<g transform="translate(${x} ${y + dy}) scale(1 ${alto}) translate(0 ${agachado ? 8 : 0})">
    <rect x="-6" y="2" width="4.5" height="9" rx="1.5" fill="#1d3557"/><rect x="1.5" y="2" width="4.5" height="9" rx="1.5" fill="#1d3557"/>
    <rect x="-7" y="11" width="6" height="1.6" fill="#cfd8e3"/><rect x="1" y="11" width="6" height="1.6" fill="#cfd8e3"/>
    <rect x="-8" y="-10" width="16" height="13" rx="3" fill="#3a6fd8"/>
    <rect x="-11" y="-9" width="4" height="9" rx="2" fill="#2f5bb5"/><rect x="7" y="-9" width="4" height="9" rx="2" fill="#2f5bb5"/>
    <circle cx="0" cy="-15" r="6.5" fill="#3b2416"/>
    <path d="M-7 -16 a7 7 0 0 1 14 0 z" fill="#d9c08a"/>
  </g>`;
}

function cono(x, y, e = 1) {
  return `<g transform="translate(${x} ${y}) scale(${e})"><rect x="-8" y="10" width="16" height="3" fill="#222"/>
    <polygon points="0,-12 7,10 -7,10" fill="#ff7a00"/><polygon points="-3.2,-2 3.2,-2 4.4,2 -4.4,2" fill="#fff"/></g>`;
}

const ESCENAS = {
  esquivar: () => `${PISTA}${cono(80, 40, 1.05)}${cono(62, 22, 0.7)}
    <path d="M78 86 Q66 84 60 80" fill="none" stroke="#3a86ff" stroke-width="2.5" stroke-dasharray="3 3"/>
    <polygon points="56,77 63,78 59,84" fill="#3a86ff"/>${operador(57)}`,
  saltar: () => {
    let barras = '';
    for (let i = 0; i < 9; i++) barras += `<rect x="${28 + i * 11.6}" y="52" width="11.6" height="6" fill="${i % 2 ? '#fff' : '#d62839'}"/>`;
    return `${PISTA}<rect x="27" y="52" width="2.5" height="12" fill="#222"/><rect x="131" y="52" width="2.5" height="12" fill="#222"/>${barras}
      ${operador(80, 78, { salto: 22 })}`;
  },
  agacharse: () => `${PISTA}<line x1="36" y1="0" x2="36" y2="40" stroke="#3d2b1f" stroke-width="1.5"/><line x1="124" y1="0" x2="124" y2="40" stroke="#3d2b1f" stroke-width="1.5"/>
    <rect x="30" y="40" width="100" height="9" rx="4.5" fill="#7a4a22"/><rect x="31" y="38" width="98" height="3" rx="1.5" fill="#fff"/>
    <path d="M40 49 l2 6 l2 -6 M60 49 l2 7 l2 -7 M80 49 l2 5 l2 -5 M100 49 l2 7 l2 -7 M118 49 l2 6 l2 -6" fill="#caf0f8"/>
    ${operador(80, 80, { agachado: true })}`,
  llave: () => `${PISTA}<polygon points="68,74 92,74 89,56 71,56" fill="#3a86ff"/><polygon points="76,70 84,70 80,60" fill="#fff"/>
    <circle cx="80" cy="30" r="12" fill="rgba(255,210,63,0.35)"/>
    <g transform="translate(80 30) rotate(-20)"><circle cx="-7" cy="0" r="4.5" fill="none" stroke="#ffc83d" stroke-width="2.6"/><rect x="-3" y="-1.3" width="13" height="2.6" fill="#ffc83d"/><rect x="6" y="1" width="2" height="3.5" fill="#ffc83d"/><rect x="9" y="1" width="2" height="2.5" fill="#ffc83d"/></g>
    ${operador(80, 80, { salto: 8 })}`,
  ritmo: () => `<rect width="160" height="100" fill="#0e1a3a"/>
    <circle cx="80" cy="44" r="34" fill="none" stroke="#7cf7ff" stroke-width="2" opacity="0.35"/>
    <circle cx="80" cy="44" r="25" fill="none" stroke="#7cf7ff" stroke-width="2.5" opacity="0.7"/>
    <rect x="64" y="28" width="32" height="32" rx="7" fill="#2b8cff" stroke="#7cf7ff" stroke-width="2.5"/>
    <g transform="translate(68 32) scale(1)"><path d="M12 4l7 9h-4.5v7h-5v-7H5z" transform="scale(1)" fill="#fff"/></g>
    ${[56, 80, 104].map((x) => `<path transform="translate(${x} 88)" d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z" fill="#ffd23f"/>`).join('')}`,
  regalos: () => `${PISTA}<g transform="translate(103 44)"><rect x="-9" y="-8" width="18" height="15" rx="2" fill="#e63946"/><rect x="-1.6" y="-8" width="3.2" height="15" fill="#ffd23f"/><rect x="-9" y="-2" width="18" height="3" fill="#ffd23f"/><circle cx="-3" cy="-10" r="3" fill="none" stroke="#ffd23f" stroke-width="2"/><circle cx="3" cy="-10" r="3" fill="none" stroke="#ffd23f" stroke-width="2"/></g>
    <path transform="translate(118 26)" d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill="#ffd23f"/>${operador(103)}`,
};

// tarjetas: [{ escena, teclas: ['izq','der'] }] — solo dibujos, sin texto
export function tarjetasIntro(tarjetas) {
  return tarjetas.map((t) => `<div class="tarjeta-intro">
    <svg class="escena-intro" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice">${ESCENAS[t.escena]()}</svg>
    ${t.teclas ? miniPad(t.teclas) : ''}
  </div>`).join('');
}
