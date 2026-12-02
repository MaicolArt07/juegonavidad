// Operación Nochebuena — demo 3D con Three.js
// Modelos 3D: Kenney (CC0). El lobo, la fogata y el camión DeltaX están modelados aquí con código.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NivelTaller } from './niveles/taller.js';
import { NivelBosque } from './niveles/bosque.js';
import { NivelArbol } from './niveles/arbol.js';
import { NivelFortaleza } from './niveles/fortaleza.js';
import { crearSanta, crearGrunon, crearRegalito } from './niveles/personajes.js';
import { Cine } from './cine.js';
import { CasaInterior } from './niveles/casa.js';
import { MapaMundo } from './niveles/mundo.js';
import { crearLlave } from './niveles/base.js';

const $ = (id) => document.getElementById(id);
const desbloqueadoBase = Progreso.desbloqueado.bind(Progreso);
Progreso.desbloqueado = (i) => (i === 0 ? Progreso.tieneLlave('pueblo') || Progreso.estrellas('taller') > 0 : desbloqueadoBase(i));
const esTactil = matchMedia('(pointer: coarse)').matches;
const azar = (a, b) => a + Math.random() * (b - a);
const limitar = THREE.MathUtils.clamp;

// Números al azar repetibles (el bosque sale igual cada vez)
function semilla(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

const Radio = {
  mostrar(texto, ms = 4200) {
    const el = $('radio');
    el.querySelector('.radio-texto').textContent = texto;
    el.classList.add('visible');
    clearTimeout(this.t);
    this.t = setTimeout(() => el.classList.remove('visible'), ms);
  },
};
const sonar = (n) => { try { Sonido.efecto(n); } catch (e) { /* sin audio */ } };

// Música de fondo: piezas CC0 de OpenGameArt (ver audio/musica/LICENCIAS.txt)
const pista = (n, vol) => ({ archivo: new URL(`../../audio/musica/${n}.mp3`, import.meta.url).href, vol });
Sonido.pistas = {
  mapa: pista('mapa', 0.7), pueblo: pista('pueblo', 0.75), casa: pista('casa', 0.7),
  taller: pista('taller', 0.45), bosque: pista('bosque', 0.6), arbol: pista('arbol', 0.6), fortaleza: pista('fortaleza', 0.6),
};
Sonido.temaPedido = 'mapa';
const TEMAS = { mundo: 'mapa', casa: 'casa', 0: 'taller', 1: 'bosque', 2: 'arbol', 3: 'fortaleza' };
const musica = (nombre) => { try { Sonido.tema(nombre); } catch (e) { /* sin audio */ } };

// =================== RENDER ===================
const renderer = new THREE.WebGLRenderer({ canvas: $('lienzo'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;

const escena = new THREE.Scene();
escena.fog = new THREE.FogExp2(0x1b2a4e, 0.022);
const camara = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 500);
camara.position.set(20, 10, 20);

const composer = new EffectComposer(renderer);
const pasoRender = new RenderPass(escena, camara);
composer.addPass(pasoRender);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.55, 0.8);
composer.addPass(bloom);
composer.addPass(new OutputPass());

addEventListener('resize', () => {
  nivelActual?.redimensionar();
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

// =================== LUCES ===================
const hemiMapa = new THREE.HemisphereLight(0x9fb8ff, 0x2a3350, 0.9);
escena.add(hemiMapa);
const luna = new THREE.DirectionalLight(0xc4d4ff, 1.7);
luna.castShadow = true;
luna.shadow.mapSize.set(esTactil ? 1024 : 2048, esTactil ? 1024 : 2048);
Object.assign(luna.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
luna.shadow.bias = -0.0004;
luna.shadow.normalBias = 0.03;
escena.add(luna, luna.target);
const DIR_LUNA = new THREE.Vector3(-30, 45, -25);
// Base de la luz de la luna para alinear la sombra a sus píxeles (evita el parpadeo de sombras)
const ejeLuz = DIR_LUNA.clone().normalize();
const ejeDer = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), ejeLuz).normalize();
const ejeArr = new THREE.Vector3().crossVectors(ejeLuz, ejeDer);
function sombraEstable(p) {
  const texel = (luna.shadow.camera.right - luna.shadow.camera.left) / luna.shadow.mapSize.x;
  const a = Math.round(p.dot(ejeDer) / texel) * texel;
  const b = Math.round(p.dot(ejeArr) / texel) * texel;
  return new THREE.Vector3().addScaledVector(ejeDer, a).addScaledVector(ejeArr, b).addScaledVector(ejeLuz, p.dot(ejeLuz));
}

// Texturas pintadas en canvas
function texturaCanvas(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const texBrillo = texturaCanvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});
function brillo(color, escala) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrillo, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(escala);
  return s;
}

// =================== CIELO ===================
const cielo = new THREE.Group();
escena.add(cielo);
cielo.add(new THREE.Mesh(
  new THREE.SphereGeometry(320, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { arriba: { value: new THREE.Color(0x02050f) }, horizonte: { value: new THREE.Color(0x2c4178) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 arriba; uniform vec3 horizonte; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.5, 0.0, 1.0); gl_FragColor = vec4(mix(horizonte, arriba, pow(h, 0.6)), 1.0); }',
  }),
));
{
  const n = 1800, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(azar(-1, 1), azar(0.08, 1), azar(-1, 1)).normalize().multiplyScalar(300);
    pos.set([v.x, v.y, v.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  cielo.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false })));
}
const lunaVisible = brillo(0xfff2cf, 70);
lunaVisible.material.fog = false;
lunaVisible.position.copy(DIR_LUNA).normalize().multiplyScalar(260);
cielo.add(lunaVisible);
const discoLuna = new THREE.Sprite(new THREE.SpriteMaterial({
  map: texturaCanvas(128, 128, (c) => {
    const g = c.createRadialGradient(56, 56, 4, 64, 64, 46);
    g.addColorStop(0, '#fffdf2'); g.addColorStop(1, '#efe2b4');
    c.fillStyle = g; c.beginPath(); c.arc(64, 64, 44, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(190,175,130,0.45)';
    [[50, 52, 8], [76, 78, 6], [72, 46, 4]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); });
  }), fog: false, depthWrite: false, transparent: true,
}));
discoLuna.scale.setScalar(22);
discoLuna.position.copy(lunaVisible.position);
cielo.add(discoLuna);

// Aurora boreal
const auroraMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float t; varying vec2 vUv;
    void main(){
      float onda = sin(vUv.x * 11.0 + t * 0.5) * 0.08 + sin(vUv.x * 4.0 - t * 0.27) * 0.12;
      float y = vUv.y - 0.45 - onda;
      float banda = exp(-y * y * 26.0) + 0.5 * exp(-(y - 0.18) * (y - 0.18) * 60.0);
      float bordes = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
      vec3 col = mix(vec3(0.15, 1.0, 0.65), vec3(0.55, 0.35, 1.0), vUv.x + y * 0.8);
      float a = banda * bordes * 0.42;
      gl_FragColor = vec4(col * a, a);
    }`,
});
[[0, 70, -200, 0.1], [-110, 85, -150, 0.7]].forEach(([x, y, z, r]) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(320, 90), auroraMat);
  m.position.set(x, y, z);
  m.rotation.y = r;
  cielo.add(m);
});

// =================== TERRENO ===================
function alturaSuelo(x, z) {
  const d = Math.hypot(x, z);
  const lomas = (Math.sin(x * 0.13) * Math.cos(z * 0.11) * 0.6 + Math.sin(x * 0.05 + z * 0.07) * 0.8) * THREE.MathUtils.smoothstep(d, 24, 42);
  const montanas = THREE.MathUtils.smoothstep(d, 55, 95) * (10 + Math.sin(Math.atan2(z, x) * 7) * 4);
  return lomas + montanas;
}
{
  const g = new THREE.PlaneGeometry(260, 260, 200, 200);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, alturaSuelo(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const suelo = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe9f0fb, roughness: 0.92 }));
  suelo.receiveShadow = true;
  suelo.name = 'suelo';
  escena.add(suelo);
}
const suelo = escena.getObjectByName('suelo');

// Cintas (caminos) que siguen una curva sobre el terreno
function cinta(curva, ancho, color, cerrada = false) {
  const N = 260, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const p = curva.getPointAt(cerrada ? u % 1 : u);
    const t = curva.getTangentAt(cerrada ? u % 1 : u);
    const nx = -t.z, nz = t.x, l = Math.hypot(nx, nz) || 1;
    for (const s of [-1, 1]) {
      const x = p.x + (nx / l) * s * ancho / 2, z = p.z + (nz / l) * s * ancho / 2;
      pos.push(x, alturaSuelo(x, z) + 0.035, z);
    }
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true;
  escena.add(m);
  return m;
}
const curva = (pts, cerrada = false) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), cerrada);

const CAMINOS = [
  curva([[-12, 8.5], [-9, 6.5], [-6, 4.8], [-4.4, 2.6]]),
  curva([[2.6, 4.4], [6, 9], [10, 14], [14, 20], [17, 28]]),
];
const CARRETERA = curva([[0, -17], [13, -16], [19, -4], [18, 10], [9, 18], [-4, 19], [-17, 17], [-21, 4], [-20, -12], [-10, -18]], true);
// Límite del mapa (cerca) y salidas cerradas por obras
const CERCA_R = 44;
const SALIDAS = [
  { pts: [[17, 28], [19.5, 32.5], [22, 36.5], [24.5, 40.5], [27.5, 46]], barrera: [21, 35], nivel: 1 },
  { pts: [[19, -4], [26, -5.5], [33, -6.5], [40, -7.5], [47, -8.5]], barrera: [32, -6.4], nivel: 2 },
  { pts: [[-21, 4], [-28, 5], [-34, 6], [-40, 6.5], [-47, 7]], barrera: [-33, 5.9], nivel: 3 },
  { pts: [[0, -17], [0, -23], [0, -30], [0, -37], [0, -46]], barrera: [0, -29.5], obras: true },
];
SALIDAS.forEach((s) => { s.curva = curva(s.pts); });
const PARADA = { x: -8.5, z: 12, rumbo: 2.53 }; // donde el camión DeltaX te espera

CAMINOS.forEach((c) => cinta(c, 1.5, 0xc7d3e6));
SALIDAS.forEach((s) => cinta(s.curva, 2.2, 0xb5c1d6));
cinta(CARRETERA, 2.8, 0xb5c1d6, true);
// Puntos de muestra para alejar los árboles de los caminos
const muestrasCamino = [];
CAMINOS.forEach((c) => c.getSpacedPoints(60).forEach((p) => muestrasCamino.push([p.x, p.z, 1.9])));
SALIDAS.forEach((s) => s.curva.getSpacedPoints(40).forEach((p) => muestrasCamino.push([p.x, p.z, 2.4])));
muestrasCamino.push([PARADA.x, PARADA.z, 3.4], [PARADA.x - 2.6, PARADA.z + 0.6, 1.5]);
CARRETERA.getSpacedPoints(160).forEach((p) => muestrasCamino.push([p.x, p.z, 2.6]));

// Plaza
{
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(5.6, 64), new THREE.MeshStandardMaterial({ color: 0xc9d5e8, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.04;
  plaza.receiveShadow = true;
  escena.add(plaza);
  const borde = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.9, 64), new THREE.MeshStandardMaterial({ color: 0x8f9bb3, roughness: 0.8 }));
  borde.rotation.x = -Math.PI / 2;
  borde.position.y = 0.05;
  escena.add(borde);
}

// Lago congelado
const LAGO = { x: -12, z: -7, r: 5 };
{
  const y = alturaSuelo(LAGO.x, LAGO.z) + 0.05;
  const hielo = new THREE.Mesh(new THREE.CircleGeometry(LAGO.r, 72), new THREE.MeshPhysicalMaterial({
    color: 0x9cd3f5, roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04,
  }));
  hielo.rotation.x = -Math.PI / 2;
  hielo.position.set(LAGO.x, y, LAGO.z);
  hielo.receiveShadow = true;
  escena.add(hielo);
  const orilla = new THREE.Mesh(new THREE.RingGeometry(LAGO.r, LAGO.r + 0.7, 72), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
  orilla.rotation.x = -Math.PI / 2;
  orilla.position.set(LAGO.x, y + 0.01, LAGO.z);
  escena.add(orilla);
}

// =================== CARGA DE MODELOS ===================
const MODELOS = {
  arbolA: 'navidad/tree-snow-a', arbolB: 'navidad/tree-snow-b', arbolC: 'navidad/tree-snow-c', arbol: 'navidad/tree',
  arbolDecorado: 'navidad/tree-decorated-snow', muneco: 'navidad/snowman-hat',
  regaloA: 'navidad/present-a-cube', regaloB: 'navidad/present-b-round', regaloC: 'navidad/present-a-rectangle', regaloD: 'navidad/present-b-cube',
  farol: 'navidad/lantern', trineo: 'navidad/sled', reno: 'navidad/reindeer', rocaG: 'navidad/rocks-large', rocaM: 'navidad/rocks-medium',
  monton: 'navidad/snow-pile', banca: 'navidad/bench', baston: 'navidad/candy-cane-red',
  pared: 'navidad/cabin-wall', puerta: 'navidad/cabin-doorway', ventana: 'navidad/cabin-window-a', paredCorona: 'navidad/cabin-wall-wreath',
  techo: 'navidad/cabin-roof-snow', techoChimenea: 'navidad/cabin-roof-snow-chimney',
  operador: 'personajes/character-worker',
  calcetin: 'navidad/sock-red-cane', cascanueces: 'navidad/nutcracker', farolColgante: 'navidad/lantern-hanging',
  guirnalda: 'navidad/lights-colored', corona: 'navidad/wreath-decorated',
};
const recursos = {};
const manager = new THREE.LoadingManager();
manager.onProgress = (url, cargados, total) => { $('barraCarga').style.width = `${(cargados / total) * 100}%`; };
const cargador = new GLTFLoader(manager);

function preparar(obj) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}
function poner(clave, x, z, { rot = 0, escala = 1, dy = 0 } = {}) {
  const o = preparar(recursos[clave].scene.clone(true));
  o.position.set(x, alturaSuelo(x, z) + dy, z);
  o.rotation.y = rot;
  o.scale.setScalar(escala);
  escena.add(o);
  return o;
}

// Obstáculos para no atravesar cosas
const cabanas = [];
const obstaculos = []; // círculos {x, z, r}
const cajas = [];      // rectángulos {minX, maxX, minZ, maxZ}

// Muchos árboles iguales en una sola pieza (rápido)
function bosque(clave, lista) {
  if (!lista.length) return;
  const modelo = recursos[clave].scene;
  modelo.updateMatrixWorld(true);
  modelo.traverse((m) => {
    if (!m.isMesh) return;
    const inst = new THREE.InstancedMesh(m.geometry, m.material, lista.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    lista.forEach((p, i) => {
      const M = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x, alturaSuelo(p.x, p.z) - 0.05, p.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.rot, 0)),
        new THREE.Vector3(p.s, p.s, p.s),
      );
      inst.setMatrixAt(i, M.multiply(m.matrixWorld));
    });
    escena.add(inst);
  });
}

// Cabaña armada con piezas modulares (2 de ancho x "fondo" de largo)
function cabana(x, z, { fondo = 2, escala = 1.6, rot = 0, corona = false, chimenea = true } = {}) {
  const exterior = new THREE.Group();
  const g = new THREE.Group();
  exterior.add(g);
  const pieza = (k, px, py, pz, r) => { const o = preparar(recursos[k].scene.clone(true)); o.position.set(px, py, pz); o.rotation.y = r; g.add(o); };
  pieza('puerta', 0, 0, fondo - 1, 0);
  pieza(corona ? 'paredCorona' : 'ventana', 1, 0, fondo - 1, 0);
  pieza('pared', 0, 0, 0, Math.PI);
  pieza('ventana', 1, 0, 0, Math.PI);
  for (let j = 0; j < fondo; j++) {
    pieza(j % 2 ? 'pared' : 'ventana', 1, 0, j, Math.PI / 2);
    pieza(j % 2 ? 'ventana' : 'pared', 0, 0, j, -Math.PI / 2);
    pieza('techo', 0, 1 + j * 0.006, j, Math.PI);
    pieza(chimenea && j === 0 ? 'techoChimenea' : 'techo', 1, 1.003 + j * 0.006, j, 0);
  }
  g.position.set(-0.5, 0, -(fondo - 1) / 2);
  exterior.scale.setScalar(escala);
  exterior.rotation.y = rot;
  exterior.position.set(x, alturaSuelo(x, z) - 0.02, z);
  escena.add(exterior);
  // materiales propios para poder volverla transparente si tapa al jugador
  const mats = [];
  exterior.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    mats.push(o.material);
  });
  cabanas.push({ x, z, radio: Math.max(fondo, 2) * escala * 0.75, mats, opacidad: 1, transparente: false });
  // luz cálida dentro (se ve por las ventanas)
  const luz = new THREE.PointLight(0xffb36b, 6, 6 * escala, 2);
  luz.position.set(0, 0.55, 0);
  exterior.add(luz);
  // colisión
  const girada = Math.abs(Math.sin(rot)) > 0.5;
  const hx = (girada ? fondo / 2 : 1) * escala + 0.15, hz = (girada ? 1 : fondo / 2) * escala + 0.15;
  cajas.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz });
  return exterior;
}

// Cartel de texto flotante
function cartel(texto, x, y, z, color = '#ffe3a3') {
  const t = texturaCanvas(1024, 192, (c, w, h) => {
    c.font = '600 92px Cinzel, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 18;
    c.fillStyle = color;
    c.fillText(texto, w / 2, h / 2);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(3.8, 0.72, 1);
  s.position.set(x, y, z);
  escena.add(s);
  carteles.push(s);
  return s;
}
const carteles = [];

// =================== ELEMENTOS PROPIOS ===================
const farolesLuz = [];
function farol(x, z, conLuz = true) {
  const f = poner('farol', x, z, { escala: 1.25 });
  const b = brillo(0xffc46b, 1.3);
  b.position.set(x, f.position.y + 1.85, z);
  escena.add(b);
  if (conLuz) {
    const l = new THREE.PointLight(0xffb45e, 9, 9, 2);
    l.position.set(x, f.position.y + 1.8, z);
    escena.add(l);
    farolesLuz.push(l);
  }
  obstaculos.push({ x, z, r: 0.25 });
}

// Fogata: zona segura
const FOGATA = { x: 7.2, z: 11.8, r: 3.4 };
let fuego;
function crearFogata() {
  const { x, z } = FOGATA, y = alturaSuelo(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const madera = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1, 8), madera);
    tronco.rotation.z = Math.PI / 2;
    tronco.rotation.y = (i / 4) * Math.PI;
    tronco.position.y = 0.12;
    tronco.castShadow = true;
    g.add(tronco);
  }
  const piedra = new THREE.MeshStandardMaterial({ color: 0x8a93a6, roughness: 0.85, flatShading: true });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16), piedra);
    p.position.set(Math.cos(a) * 0.7, 0.08, Math.sin(a) * 0.7);
    p.castShadow = true;
    g.add(p);
  }
  const llamaMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const l1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 10), llamaMat(0xff7a1a));
  const l2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 10), llamaMat(0xffd54a));
  l1.position.y = 0.55; l2.position.y = 0.45;
  g.add(l1, l2);
  const luz = new THREE.PointLight(0xff8a3d, 22, 14, 2);
  luz.position.y = 0.9;
  g.add(luz);
  const b = brillo(0xff9a40, 3);
  b.position.y = 0.7;
  g.add(b);
  escena.add(g);
  obstaculos.push({ x, z, r: 0.75 });
  // anillo que marca la zona segura
  const anillo = new THREE.Mesh(new THREE.RingGeometry(FOGATA.r - 0.08, FOGATA.r, 64), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.35 }));
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.set(x, y + 0.06, z);
  escena.add(anillo);
  fuego = { l1, l2, luz };
}

// Lobo (modelado con formas suaves)
function crearLobo() {
  const g = new THREE.Group();
  const pelaje = new THREE.MeshStandardMaterial({ color: 0x6b7384, roughness: 0.85, flatShading: true });
  const claro = new THREE.MeshStandardMaterial({ color: 0xb4bcc9, roughness: 0.85, flatShading: true });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.7 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, padre = g) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; padre.add(m); return m;
  };
  add(new THREE.CapsuleGeometry(0.2, 0.55, 4, 10), pelaje, 0, 0.55, -0.02, Math.PI / 2);
  add(new THREE.SphereGeometry(0.23, 12, 10), claro, 0, 0.58, 0.28).scale.set(0.95, 1.05, 1);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 0.8, 0.5); g.add(cabeza);
  add(new THREE.SphereGeometry(0.17, 12, 10), pelaje, 0, 0, 0, 0, 0, 0, cabeza);
  add(new THREE.ConeGeometry(0.085, 0.26, 10), claro, 0, -0.04, 0.18, Math.PI / 2, 0, 0, cabeza);
  add(new THREE.SphereGeometry(0.035, 8, 6), oscuro, 0, -0.03, 0.31, 0, 0, 0, cabeza);
  add(new THREE.ConeGeometry(0.06, 0.16, 6), pelaje, -0.09, 0.16, -0.03, -0.2, 0, -0.25, cabeza);
  add(new THREE.ConeGeometry(0.06, 0.16, 6), pelaje, 0.09, 0.16, -0.03, -0.2, 0, 0.25, cabeza);
  const ojoMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  add(new THREE.SphereGeometry(0.028, 8, 6), ojoMat, -0.07, 0.04, 0.13, 0, 0, 0, cabeza);
  add(new THREE.SphereGeometry(0.028, 8, 6), ojoMat, 0.07, 0.04, 0.13, 0, 0, 0, cabeza);
  const cola = add(new THREE.ConeGeometry(0.08, 0.5, 8), pelaje, 0, 0.62, -0.48, -2.1);
  const patas = [];
  [[-0.11, 0.25], [0.11, 0.25], [-0.11, -0.3], [0.11, -0.3]].forEach(([px, pz]) => {
    const pivote = new THREE.Group(); pivote.position.set(px, 0.44, pz); g.add(pivote);
    add(new THREE.CylinderGeometry(0.05, 0.04, 0.44, 7), pelaje, 0, -0.22, 0, 0, 0, 0, pivote);
    patas.push(pivote);
  });
  g.scale.setScalar(1.25);
  return { grupo: g, patas, cola, cabeza };
}

// Camión DeltaX (modelado aquí, colores naranja)
function crearCamion() {
  const g = new THREE.Group();
  // un poco de brillo propio para que se vea naranja incluso de noche
  const naranja = new THREE.MeshStandardMaterial({ color: 0xff7a00, roughness: 0.4, metalness: 0.1, emissive: 0xff5a00, emissiveIntensity: 0.22 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.6, metalness: 0.3 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf4f6fb, roughness: 0.7 });
  const vidrio = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.08, metalness: 0.2, clearcoat: 1 });
  const logo = texturaCanvas(512, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9a2e'); gr.addColorStop(1, '#e65c00');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.78, w, h * 0.07);
    c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(105, 70); c.lineTo(155, 160); c.lineTo(55, 160); c.closePath(); c.stroke();
    c.font = '800 96px Montserrat, sans-serif'; c.fillStyle = '#ffffff'; c.textBaseline = 'middle';
    c.fillText('DeltaX', 185, 120);
  });
  const caraLogo = new THREE.MeshStandardMaterial({ map: logo, roughness: 0.4, emissive: 0xffffff, emissiveMap: logo, emissiveIntensity: 0.25 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const redondeada = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 4, r);
  add(new THREE.BoxGeometry(1.3, 0.26, 3.9), oscuro, 0, 0.5, 0);
  // caja de carga redondeada + paneles con el logo a los lados
  add(redondeada(1.5, 1.45, 2.6), naranja, 0, 1.35, -0.55);
  [0.752, -0.752].forEach((x) => {
    const panel = add(new THREE.PlaneGeometry(2.3, 1.15), caraLogo, x, 1.35, -0.55);
    panel.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
    panel.castShadow = false;
  });
  add(redondeada(1.46, 0.1, 2.56, 0.04), blanco, 0, 2.1, -0.55);
  add(redondeada(1.5, 1.15, 1.05, 0.14), naranja, 0, 1.12, 1.3);
  add(redondeada(1.4, 0.08, 0.95, 0.03), blanco, 0, 1.71, 1.3);
  add(new THREE.BoxGeometry(1.3, 0.48, 0.05), vidrio, 0, 1.38, 1.83);
  add(new THREE.BoxGeometry(0.05, 0.4, 0.6), vidrio, 0.76, 1.38, 1.35);
  add(new THREE.BoxGeometry(0.05, 0.4, 0.6), vidrio, -0.76, 1.38, 1.35);
  add(new THREE.BoxGeometry(1.56, 0.2, 0.16), oscuro, 0, 0.62, 1.9);
  const faroMat = new THREE.MeshBasicMaterial({ color: 0xfff4c2 });
  add(new THREE.BoxGeometry(0.28, 0.16, 0.05), faroMat, 0.5, 0.82, 1.84);
  add(new THREE.BoxGeometry(0.28, 0.16, 0.05), faroMat, -0.5, 0.82, 1.84);
  const rojo = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  add(new THREE.BoxGeometry(0.2, 0.14, 0.04), rojo, 0.55, 0.75, -1.87);
  add(new THREE.BoxGeometry(0.2, 0.14, 0.04), rojo, -0.55, 0.75, -1.87);
  const ruedas = [];
  [[0.72, 1.2], [-0.72, 1.2], [0.72, -1.25], [-0.72, -1.25]].forEach(([x, z]) => {
    const r = add(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 18), oscuro, x, 0.34, z);
    r.rotation.z = Math.PI / 2;
    ruedas.push(r);
  });
  const foco = new THREE.SpotLight(0xfff0c8, 40, 22, 0.55, 0.6, 1.5);
  foco.position.set(0, 0.9, 1.9);
  foco.target.position.set(0, 0, 8);
  g.add(foco, foco.target);
  [0.5, -0.5].forEach((x) => { const b = brillo(0xfff0c0, 1.1); b.position.set(x, 0.82, 1.95); g.add(b); });
  g.scale.setScalar(0.85);
  return { grupo: g, ruedas };
}

// Nieve que cae
function crearNieve() {
  const n = esTactil ? 1500 : 3500, pos = new Float32Array(n * 3), vel = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos.set([azar(-30, 30), azar(0, 22), azar(-30, 30)], i * 3); vel[i] = azar(0.6, 1.6); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.11, map: texBrillo, transparent: true, depthWrite: false, color: 0xffffff, opacity: 0.95 }));
  escena.add(p);
  return { p, pos, vel, n };
}

// Explosión de chispas
const estallidos = [];
function estallido(pos, color = 0xffd23f) {
  const n = 40, arr = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) {
    arr.set([pos.x, pos.y, pos.z], i * 3);
    vel.push(new THREE.Vector3(azar(-1, 1), azar(0.5, 2.2), azar(-1, 1)).multiplyScalar(2.2));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.22, map: texBrillo, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  escena.add(p);
  estallidos.push({ p, vel, vida: 1 });
}

// Cerca de madera que marca hasta dónde llega el mapa
function crearCerca() {
  const madera = new THREE.MeshStandardMaterial({ color: 0x6f4a2a, roughness: 0.9 });
  const nieveMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 });
  const huecos = SALIDAS.map((s) => {
    const ultimo = s.pts[s.pts.length - 1];
    return Math.atan2(ultimo[1], ultimo[0]);
  });
  const paso = 2.2, total = Math.round((Math.PI * 2 * CERCA_R) / paso);
  const postes = [], tramos = [];
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2;
    const cerca = huecos.some((h) => Math.abs(Math.atan2(Math.sin(a - h), Math.cos(a - h))) < 2.2 / CERCA_R);
    if (cerca) continue;
    const x = Math.cos(a) * CERCA_R, z = Math.sin(a) * CERCA_R;
    postes.push({ x, z, y: alturaSuelo(x, z) });
    const a2 = ((i + 1) / total) * Math.PI * 2;
    if (!huecos.some((h) => Math.abs(Math.atan2(Math.sin(a2 - h), Math.cos(a2 - h))) < 2.2 / CERCA_R)) {
      const x2 = Math.cos(a2) * CERCA_R, z2 = Math.sin(a2) * CERCA_R;
      tramos.push({ x: (x + x2) / 2, z: (z + z2) / 2, ang: Math.atan2(z2 - z, x2 - x), largo: Math.hypot(x2 - x, z2 - z) });
    }
  }
  const instancias = (geo, mat, lista, matriz) => {
    const m = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((it, i) => m.setMatrixAt(i, matriz(it)));
    m.castShadow = true; m.receiveShadow = true;
    escena.add(m);
  };
  const M = (x, y, z, ry, sx = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, 1, 1));
  instancias(new THREE.BoxGeometry(0.22, 1.5, 0.22), madera, postes, (p) => M(p.x, p.y + 0.7, p.z, 0));
  instancias(new THREE.BoxGeometry(0.28, 0.1, 0.28), nieveMat, postes, (p) => M(p.x, p.y + 1.48, p.z, 0));
  [0.55, 1.1].forEach((h) => instancias(new THREE.BoxGeometry(1, 0.12, 0.08), madera, tramos,
    (t) => M(t.x, alturaSuelo(t.x, t.z) + h, t.z, -t.ang, t.largo)));
  instancias(new THREE.BoxGeometry(1, 0.06, 0.12), nieveMat, tramos, (t) => M(t.x, alturaSuelo(t.x, t.z) + 1.19, t.z, -t.ang, t.largo));
}

// Barrera de obras con cartel "En construcción — Siga su camino"
const barreras = [];
const texRayas = texturaCanvas(256, 64, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ff6a00';
  for (let x = -h; x < w + h; x += 48) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 24, h); c.lineTo(x + 24 + h, 0); c.lineTo(x + h, 0); c.closePath(); c.fill(); }
});
const texObras = texturaCanvas(512, 256, (c, w, h) => {
  c.fillStyle = '#ffb000'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#1b1b1b'; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20);
  c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.textBaseline = 'middle';
  // ícono: obrero con pala (dibujado, sin emojis)
  c.beginPath(); c.arc(70, 92, 18, 0, Math.PI * 2); c.fill();
  c.lineWidth = 12; c.lineCap = 'round';
  c.beginPath(); c.moveTo(70, 112); c.lineTo(62, 165); c.moveTo(66, 125); c.lineTo(100, 150); c.moveTo(62, 165); c.lineTo(45, 200); c.moveTo(62, 165); c.lineTo(84, 200); c.stroke();
  c.beginPath(); c.moveTo(100, 150); c.lineTo(118, 196); c.stroke();
  c.beginPath(); c.moveTo(108, 190); c.lineTo(130, 205); c.lineTo(122, 214); c.closePath(); c.fill();
  c.font = '800 54px Montserrat, sans-serif'; c.fillText('EN CONSTRUCCIÓN', 300, 100);
  c.font = '600 40px Montserrat, sans-serif'; c.fillText('Siga su camino', 300, 170);
});
function crearBarrera(x, z, angulo, { tex = texObras, mensaje = null } = {}) {
  const g = new THREE.Group();
  g.position.set(x, alturaSuelo(x, z), z);
  g.rotation.y = angulo;
  const gris = new THREE.MeshStandardMaterial({ color: 0x3a3f4b, roughness: 0.6 });
  const rayas = new THREE.MeshStandardMaterial({ map: texRayas, roughness: 0.5, emissive: 0xffffff, emissiveMap: texRayas, emissiveIntensity: 0.15 });
  const naranja = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.5, emissive: 0xff4a00, emissiveIntensity: 0.25 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  [-1.25, 1.25].forEach((px) => add(new THREE.BoxGeometry(0.1, 1.25, 0.1), gris, px, 0.62, 0));
  [0.55, 1.0].forEach((py) => add(new THREE.BoxGeometry(2.7, 0.3, 0.07), rayas, 0, py, 0));
  // conos
  [[-1.9, 0.5], [1.9, 0.5], [-0.6, 0.9], [0.7, 0.85]].forEach(([px, pz]) => {
    add(new THREE.ConeGeometry(0.2, 0.55, 16), naranja, px, 0.28, pz);
    add(new THREE.CylinderGeometry(0.115, 0.14, 0.09, 16), blanco, px, 0.3, pz);
  });
  // cartel
  add(new THREE.BoxGeometry(0.08, 1.9, 0.08), gris, 2.6, 0.95, -0.2);
  const cartelObras = add(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide }), 2.6, 1.55, -0.16);
  cartelObras.castShadow = false;
  // luces de aviso que parpadean
  const luces = [-1.25, 1.25].map((px) => {
    const foco = add(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb000 }), px, 1.32, 0);
    const b = brillo(0xffa000, 0.9); b.position.set(px, 1.32, 0); g.add(b);
    return { foco, b };
  });
  escena.add(g);
  // colisión a lo ancho del camino
  const obs = [];
  for (let k = -2.2; k <= 2.2; k += 0.45) {
    const o = { x: x + Math.cos(angulo) * k, z: z - Math.sin(angulo) * k, r: 0.35 };
    obstaculos.push(o); obs.push(o);
  }
  const b = { x, z, luces, avisado: false, g, obs, mensaje };
  barreras.push(b);
  return b;
}

// Cartel rojo de camino cerrado con candado
function texCandado(texto) {
  return texturaCanvas(512, 256, (c, w, h) => {
    c.fillStyle = '#b5121b'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffffff'; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = '#ffd23f'; c.lineWidth = 12; c.beginPath(); c.arc(82, 100, 26, Math.PI, 0); c.stroke();
    c.fillStyle = '#ffd23f'; c.fillRect(46, 100, 72, 64);
    c.fillStyle = '#b5121b'; c.beginPath(); c.arc(82, 125, 9, 0, Math.PI * 2); c.fill(); c.fillRect(78, 127, 8, 22);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 60px Montserrat, sans-serif'; c.fillText('CERRADO', 316, 92);
    c.font = '600 24px Montserrat, sans-serif'; c.fillText(texto, 316, 168);
  });
}

// =================== CONSTRUIR EL MUNDO ===================
const ZONAS_SEGURAS = [{ x: 0, z: 0, r: 6.2, nombre: 'la plaza' }, FOGATA, { x: -12, z: 7.5, r: 3, nombre: 'tu cabaña' }];
FOGATA.nombre = 'la fogata';
let operador, mezclador, acciones = {}, animActual = null;
let camion, nieve, lobos = [], regalos = [];
const totalRegalos = 6;
let recogidos = 0;

function construirMundo() {
  // Plaza central
  const arbolPlaza = poner('arbolDecorado', 0, 0, { escala: 2.6 });
  obstaculos.push({ x: 0, z: 0, r: 1.25 });
  const estrella = brillo(0xffd86b, 3.5);
  estrella.position.set(0, arbolPlaza.position.y + 5.75, 0);
  escena.add(estrella);
  const luzArbol = new THREE.PointLight(0xffc870, 16, 14, 2);
  luzArbol.position.set(0, 4.5, 0);
  escena.add(luzArbol);
  ['regaloA', 'regaloB', 'regaloC', 'regaloD', 'regaloA', 'regaloC', 'regaloB', 'regaloD'].forEach((k, i) => {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    poner(k, Math.cos(a) * 2.05, Math.sin(a) * 2.05, { rot: a * 2, escala: 1.4 });
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    poner('banca', Math.cos(a) * 4.3, Math.sin(a) * 4.3, { rot: -a - Math.PI / 2, escala: 1.3 });
    obstaculos.push({ x: Math.cos(a) * 4.3, z: Math.sin(a) * 4.3, r: 0.55 });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    farol(Math.cos(a) * 5.9, Math.sin(a) * 5.9, i % 2 === 0);
  }
  poner('muneco', 3.2, 6.2, { rot: -0.6, escala: 1.6 }); obstaculos.push({ x: 3.2, z: 6.2, r: 0.6 });
  poner('trineo', -3.5, -6.5, { rot: 0.8, escala: 1.6 });
  poner('reno', -4.8, -7.2, { rot: 0.9, escala: 1.6 }); obstaculos.push({ x: -4.8, z: -7.2, r: 0.6 });
  poner('reno', -2.5, -8.4, { rot: 0.5, escala: 1.6 }); obstaculos.push({ x: -2.5, z: -8.4, r: 0.6 });
  [[-6.5, 2], [6, 3.5], [-2, -5.5]].forEach(([x, z]) => poner('baston', x, z, { escala: 2.2, rot: azar(0, 6) }));

  // Cabañas
  cabana(-15, 6, { fondo: 2, escala: 1.7, rot: Math.PI / 2 });
  cartel('Tu cabaña', -15, 4.4, 6, '#ffffff');
  cabana(-18, -1, { fondo: 2, escala: 1.5, rot: Math.PI / 2 });

  // Faroles a lo largo de los caminos
  CAMINOS.forEach((c, ci) => {
    const pts = c.getSpacedPoints(Math.max(2, Math.round(c.getLength() / 5)));
    pts.forEach((p, i) => {
      if (i === 0) return;
      const t = c.getTangentAt(i / (pts.length - 1));
      const lado = i % 2 ? 1 : -1;
      farol(p.x - t.z * 1.3 * lado, p.z + t.x * 1.3 * lado, false);
    });
  });

  crearFogata();
  crearCerca();
  SALIDAS.forEach((s) => {
    const [bx, bz] = s.barrera;
    let mejorU = 0, dm = Infinity;
    for (let u = 0; u <= 1; u += 0.01) { const p = s.curva.getPointAt(u); const d = Math.hypot(p.x - bx, p.z - bz); if (d < dm) { dm = d; mejorU = u; } }
    const t = s.curva.getTangentAt(mejorU);
    s.angulo = Math.atan2(t.x, t.z);
    crearBarrera(bx, bz, s.angulo);
  });
  prepararZonas();

  // Rocas y montones de nieve
  const r = semilla(77);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 26 + r() * 26;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (muestrasCamino.some(([px, pz, w]) => Math.hypot(px - x, pz - z) < w + 2)) continue;
    poner(r() > 0.5 ? 'rocaG' : 'rocaM', x, z, { rot: r() * 6, escala: 0.8 + r() * 1.4 });
    obstaculos.push({ x, z, r: 1.4 });
  }
  for (let i = 0; i < 40; i++) {
    const x = (r() - 0.5) * 60, z = (r() - 0.5) * 60;
    if (Math.hypot(x, z) < 7) continue;
    poner('monton', x, z, { rot: r() * 6, escala: 1 + r() * 1.5, dy: -0.02 });
  }
  // Montañas de fondo
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + r() * 0.1, d = 78 + r() * 20;
    poner('rocaG', Math.cos(a) * d, Math.sin(a) * d, { rot: r() * 6, escala: 5 + r() * 6, dy: -1 });
  }

  // Bosque
  const listas = { arbolA: [], arbolB: [], arbolC: [], arbol: [], arbolDecorado: [] };
  const claves = ['arbolA', 'arbolB', 'arbolC', 'arbolA', 'arbolB', 'arbol'];
  let intentos = 0, puestos = 0;
  while (puestos < 620 && intentos < 9000) {
    intentos++;
    const x = (r() - 0.5) * 150, z = (r() - 0.5) * 150, d = Math.hypot(x, z);
    if (d < 8.5 || d > 75) continue;
    if (muestrasCamino.some(([px, pz, w]) => Math.hypot(px - x, pz - z) < w + 0.6)) continue;
    if (Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 1.5) continue;
    if (Math.hypot(x - FOGATA.x, z - FOGATA.z) < FOGATA.r + 0.5) continue;
    if (cajas.some((c) => x > c.minX - 1.6 && x < c.maxX + 1.6 && z > c.minZ - 1.6 && z < c.maxZ + 1.6)) continue;
    const s = d < 20 ? 1.2 + r() * 0.6 : 1.4 + r() * 1.1;
    const clave = r() < 0.05 ? 'arbolDecorado' : claves[Math.floor(r() * claves.length)];
    listas[clave].push({ x, z, s, rot: r() * Math.PI * 2 });
    if (d < 60) obstaculos.push({ x, z, r: 0.33 * s });
    puestos++;
  }
  Object.entries(listas).forEach(([k, l]) => bosque(k, l));

  // Operador (personaje animado)
  const gOp = recursos.operador;
  operador = preparar(gOp.scene);
  operador.scale.setScalar(1.2);
  operador.position.set(-11, alturaSuelo(-11, 8.5), 8.5);
  operador.rotation.y = Math.PI * 0.8;
  escena.add(operador);
  mezclador = new THREE.AnimationMixer(operador);
  ['idle', 'walk', 'sprint', 'pick-up', 'emote-yes'].forEach((n) => {
    const clip = THREE.AnimationClip.findByName(gOp.animations, n);
    if (clip) acciones[n] = mezclador.clipAction(clip);
  });
  ['pick-up', 'emote-yes'].forEach((n) => { if (acciones[n]) { acciones[n].setLoop(THREE.LoopOnce); acciones[n].clampWhenFinished = true; } });
  animar('idle');

  // Camión DeltaX
  camion = crearCamion();
  camion.v = 0;
  camion.grupo.position.set(PARADA.x, alturaSuelo(PARADA.x, PARADA.z), PARADA.z);
  camion.grupo.rotation.y = PARADA.rumbo;
  crearParada();
  crearGuia();
  escena.add(camion.grupo);

  // Lobos
  [[17, 30], [27, 13], [-7, 27], [-26, 18]].forEach(([x, z]) => {
    const l = crearLobo();
    l.grupo.position.set(x, alturaSuelo(x, z), z);
    l.casa = new THREE.Vector3(x, 0, z);
    l.estado = 'pasear';
    l.destino = null;
    l.timer = 0;
    l.fase = Math.random() * 10;
    escena.add(l.grupo);
    lobos.push(l);
  });

  // Regalos perdidos
  const colores = [0xff4d5e, 0x49e07a, 0x4da3ff, 0xc77dff, 0xffd23f, 0xff8a3d];
  [[14, 24], [LAGO.x, LAGO.z], [22, -5], [-8, 25], [-3, -14], [13.5, -12]].forEach(([x, z], i) => {
    const k = ['regaloA', 'regaloB', 'regaloC', 'regaloD', 'regaloA', 'regaloB'][i];
    const o = poner(k, x, z, { escala: 1.7 });
    const b = brillo(colores[i], 2.2);
    b.position.set(x, o.position.y + 0.6, z);
    escena.add(b);
    regalos.push({ o, b, x, z, y0: o.position.y });
  });

  nieve = crearNieve();
}

function animar(nombre, fundido = 0.25) {
  const a = acciones[nombre];
  if (!a || animActual === a) return;
  a.reset().fadeIn(fundido).play();
  if (animActual) animActual.fadeOut(fundido);
  animActual = a;
}

// =================== CONTROLES ===================
const teclas = {};
addEventListener('keydown', (e) => {
  teclas[e.code] = true;
  if (e.code === 'Enter' && modo === 'jugando' && zonaCerca) { if (conduciendo) bajarCamion(); entrarNivel(zonaCerca.indice); }
  if (e.code === 'KeyE' && modo === 'jugando' && !e.repeat) { if (conduciendo) bajarCamion(); else subirCamion(); }
  if (e.code === 'KeyV' && modo === 'jugando' && !e.repeat) cambiarVista(1);
  if (e.code === 'Escape' && modo === 'nivel' && $('resultado').classList.contains('oculto')) volverAlMapa();
  if (e.code === 'KeyM' && modo === 'jugando' && !e.repeat) irAlMundo();
  if (!e.repeat && hielo.estado === 'hundido') {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') pulsarHielo('L');
    if (e.code === 'ArrowRight' || e.code === 'KeyD') pulsarHielo('R');
  }
});
addEventListener('keyup', (e) => { teclas[e.code] = false; });
addEventListener('blur', () => Object.keys(teclas).forEach((k) => { teclas[k] = false; }));

let joy = { x: 0, z: 0 }, joyId = null;
const joyEl = $('joystick'), palanca = $('palanca');
function moverJoy(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const max = r.width / 2 - 12, d = Math.hypot(dx, dy);
  if (d > max) { dx *= max / d; dy *= max / d; }
  palanca.style.transform = `translate(${dx}px, ${dy}px)`;
  joy = { x: dx / max, z: dy / max };
}
joyEl.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joyEl.setPointerCapture(e.pointerId); moverJoy(e); objetivo = null; });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) moverJoy(e); });
['pointerup', 'pointercancel'].forEach((t) => joyEl.addEventListener(t, (e) => {
  if (e.pointerId !== joyId) return;
  joyId = null; joy = { x: 0, z: 0 }; palanca.style.transform = '';
}));

// Click / toque en el suelo para caminar
let objetivo = null;
const rayo = new THREE.Raycaster();
$('lienzo').addEventListener('pointerdown', (e) => {
  if (modo !== 'jugando') return;
  if (vista().relativa) { arrastre = { x: e.clientX, id: e.pointerId }; return; }
  rayo.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camara);
  const hit = rayo.intersectObject(suelo)[0];
  if (hit) objetivo = hit.point.clone();
});

// =================== LÓGICA ===================
addEventListener('pointermove', (e) => {
  if (!arrastre || e.pointerId !== arrastre.id || modo !== 'jugando') return;
  rumbo -= (e.clientX - arrastre.x) * 0.006;
  arrastre.x = e.clientX;
});
['pointerup', 'pointercancel'].forEach((ev) => addEventListener(ev, (e) => { if (arrastre && e.pointerId === arrastre.id) arrastre = null; }));
addEventListener('wheel', (e) => {
  if (modo !== 'jugando') return;
  zoomVista = limitar(zoomVista * (e.deltaY > 0 ? 1.1 : 0.9), 0.55, 1.9);
}, { passive: true });
let modo = 'carga';

// ---- Cámaras: primera, segunda, tercera persona y vista alejada ----
const VISTAS = [
  { id: 'alejada', nombre: 'Tercera persona alejada', relativa: false },
  { id: 'primera', nombre: 'Primera persona', relativa: true },
  { id: 'segunda', nombre: 'Segunda persona', relativa: true },
  { id: 'tercera', nombre: 'Tercera persona', relativa: true },
  { id: 'clasica', nombre: 'Vista clásica', relativa: false },
];
let vistaIdx = 0;
let rumbo = 0;          // hacia dónde mira el operador en las vistas que giran con él
let zoomVista = 1;      // rueda del mouse
const vista = () => VISTAS[vistaIdx];
function cambiarVista(paso = 1) {
  vistaIdx = (vistaIdx + paso + VISTAS.length) % VISTAS.length;
  rumbo = operador ? operador.rotation.y : 0;
  objetivo = null;
  zoomVista = 1;
  saltarCamara = true; // la cámara salta a la nueva vista en vez de atravesar al personaje
  const v = vista();
  $('nombreVista').textContent = v.nombre;
  $('btnVista').classList.add('cambio');
  setTimeout(() => $('btnVista').classList.remove('cambio'), 350);
  // en la vista alejada la sombra cubre más terreno
  const r = v.id === 'alejada' ? 42 : 26;
  Object.assign(luna.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
  luna.shadow.camera.updateProjectionMatrix();
  try { Sonido.efecto('click'); } catch (e) { /* sin audio */ }
}
let arrastre = null;
let saltarCamara = false;
// Si hay árboles u objetos entre el operador y la cámara, la cámara se acerca
function distanciaLibre(p, dx, dz, maxima) {
  let libre = maxima;
  for (const o of obstaculos) {
    const ox = o.x - p.x, oz = o.z - p.z;
    const t = ox * dx + oz * dz;            // qué tan lejos está sobre la línea de la cámara
    if (t < 0.3 || t > libre + 1) continue;
    const perp = Math.abs(ox * dz - oz * dx); // qué tan al costado
    const radio = o.r * 1.9 + 0.35;          // la copa del árbol es más ancha que el tronco
    if (perp < radio) libre = Math.min(libre, Math.max(1.3, t - radio));
  }
  return libre;
}
Object.assign(luna.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42 }); // vista inicial: alejada
luna.shadow.camera.updateProjectionMatrix();
let pasoTimer = 0, bocinaTimer = 0, atrapando = false, avisoLobo = false;
const vel = new THREE.Vector3();

function enZonaSegura(x, z) { return ZONAS_SEGURAS.find((s) => Math.hypot(x - s.x, z - s.z) < s.r); }

function resolverColisiones(p, radio) {
  for (const o of obstaculos) {
    const dx = p.x - o.x, dz = p.z - o.z, m = o.r + radio;
    if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
    const d = Math.hypot(dx, dz);
    if (d < m && d > 1e-4) { p.x = o.x + (dx / d) * m; p.z = o.z + (dz / d) * m; }
  }
  for (const c of cajas) {
    const cx = limitar(p.x, c.minX, c.maxX), cz = limitar(p.z, c.minZ, c.maxZ);
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d < radio) {
      if (d > 1e-4) { p.x = cx + (dx / d) * radio; p.z = cz + (dz / d) * radio; }
      else {
        const opciones = [[c.minX - radio, p.z, p.x - c.minX], [c.maxX + radio, p.z, c.maxX - p.x], [p.x, c.minZ - radio, p.z - c.minZ], [p.x, c.maxZ + radio, c.maxZ - p.z]];
        const mejor = opciones.sort((a, b) => a[2] - b[2])[0];
        p.x = mejor[0]; p.z = mejor[1];
      }
    }
  }
  if (camion && !conduciendo) {
    const cp = camion.grupo.position, dx = p.x - cp.x, dz = p.z - cp.z, d = Math.hypot(dx, dz);
    if (d < 1.7 + radio && d > 1e-4) { p.x = cp.x + (dx / d) * (1.7 + radio); p.z = cp.z + (dz / d) * (1.7 + radio); }
  }
  const d = Math.hypot(p.x, p.z), limite = CERCA_R - 0.6;
  if (d > limite) { p.x *= limite / d; p.z *= limite / d; }
}

function actualizarOperador(dt) {
  let dx = 0, dz = 0;
  let correr = teclas.ShiftLeft || teclas.ShiftRight;
  if (vista().relativa) {
    let giro = (teclas.KeyA || teclas.ArrowLeft ? 1 : 0) - (teclas.KeyD || teclas.ArrowRight ? 1 : 0);
    let avance = (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0);
    if (Math.hypot(joy.x, joy.z) > 0.15) { giro = -joy.x; avance = -joy.z; correr = Math.hypot(joy.x, joy.z) > 0.92; }
    if (vista().id === 'segunda') giro = -giro; // de frente, izquierda y derecha se ven al revés
    rumbo += giro * 2.4 * dt;
    dx = Math.sin(rumbo) * avance;
    dz = Math.cos(rumbo) * avance;
  } else {
    if (teclas.KeyA || teclas.ArrowLeft) dx -= 1;
    if (teclas.KeyD || teclas.ArrowRight) dx += 1;
    if (teclas.KeyW || teclas.ArrowUp) dz -= 1;
    if (teclas.KeyS || teclas.ArrowDown) dz += 1;
    if (Math.hypot(joy.x, joy.z) > 0.15) { dx = joy.x; dz = joy.z; correr = Math.hypot(joy.x, joy.z) > 0.92; }
  }
  if (dx || dz) objetivo = null;
  else if (objetivo) {
    const ox = objetivo.x - operador.position.x, oz = objetivo.z - operador.position.z, d = Math.hypot(ox, oz);
    if (d < 0.25) objetivo = null; else { dx = ox / d; dz = oz / d; correr = d > 6; }
  }
  if (atrapando) { dx = 0; dz = 0; }
  const largo = Math.hypot(dx, dz);
  const velMax = correr ? 4.8 : 2.7;
  const sobreHielo = enLago(operador.position.x, operador.position.z);
  if (largo > 0.01) {
    const n = Math.min(1, largo);
    const tx = (dx / largo) * velMax * n, tz = (dz / largo) * velMax * n;
    if (sobreHielo) {
      // sobre el hielo se patina: la velocidad cambia de a poco
      const f = Math.min(1, dt * 2.5);
      vel.x += (tx - vel.x) * f; vel.z += (tz - vel.z) * f;
    } else { vel.x = tx; vel.z = tz; }
    if (!vista().relativa) {
      const angulo = Math.atan2(tx, tz);
      let diff = angulo - operador.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      operador.rotation.y += diff * Math.min(1, dt * 12);
    }
  } else {
    vel.multiplyScalar(Math.max(0, 1 - dt * (sobreHielo ? 1.3 : 12)));
  }
  const p = operador.position;
  const antes = p.clone();
  p.x += vel.x * dt; p.z += vel.z * dt;
  resolverColisiones(p, 0.35);
  p.y = alturaSuelo(p.x, p.z);
  if (objetivo && p.distanceTo(antes) < 0.002 && largo > 0) objetivo = null;
  if (vista().relativa) operador.rotation.y = rumbo;
  revisarGrietas(dt, enLago(p.x, p.z));
  if (hielo.estado !== 'normal') return;

  const rapidez = vel.length();
  if (rapidez > 3.6) animar('sprint'); else if (rapidez > 0.4) animar('walk'); else if (animActual !== acciones['pick-up'] && animActual !== acciones['emote-yes']) animar('idle');
  if (acciones.walk) acciones.walk.timeScale = 1.1;
  pasoTimer -= dt;
  if (rapidez > 0.4 && pasoTimer <= 0) { sonar('pisada'); pasoTimer = rapidez > 3.6 ? 0.26 : 0.4; }
}

function actualizarLobos(dt, t) {
  const p = operador.position;
  const segura = enZonaSegura(p.x, p.z);
  let persigue = false;
  for (const l of lobos) {
    const g = l.grupo, d = Math.hypot(g.position.x - p.x, g.position.z - p.z);
    l.timer -= dt;
    let tx = g.position.x, tz = g.position.z, v = 0;
    if (l.estado === 'pasear') {
      if (!l.destino || l.timer <= 0 || Math.hypot(g.position.x - l.destino.x, g.position.z - l.destino.z) < 0.4) {
        l.destino = { x: l.casa.x + azar(-5, 5), z: l.casa.z + azar(-5, 5) };
        l.timer = azar(2.5, 5);
      }
      tx = l.destino.x; tz = l.destino.z; v = 1.1;
      if (modo === 'jugando' && !segura && !atrapando && !conduciendo && hielo.estado === 'normal' && d < 8) {
        l.estado = 'alerta'; l.timer = 0.6; sonar('aullido');
        if (!avisoLobo) { avisoLobo = true; Radio.mostrar('¡Un lobo te vio! Corre (Shift) hasta la fogata o la plaza: ahí no entran.'); }
      }
    } else if (l.estado === 'alerta') {
      tx = p.x; tz = p.z; v = 0.001;
      if (l.timer <= 0) { l.estado = 'perseguir'; l.timer = 7; sonar('grunido'); }
    } else if (l.estado === 'perseguir') {
      tx = p.x; tz = p.z; v = d < 2.5 ? 5.4 : 4.1; persigue = true;
      if (segura || l.timer <= 0 || d > 16 || atrapando || conduciendo || hielo.estado !== 'normal') l.estado = 'volver';
      else if (d < 0.75) atrapado();
    } else if (l.estado === 'volver') {
      tx = l.casa.x; tz = l.casa.z; v = 2.2;
      if (Math.hypot(g.position.x - tx, g.position.z - tz) < 1) { l.estado = 'pasear'; l.timer = 0; }
    }
    // no entran a zonas seguras
    const z = enZonaSegura(g.position.x, g.position.z);
    if (z) {
      const a = Math.atan2(g.position.z - z.z, g.position.x - z.x);
      tx = g.position.x + Math.cos(a) * 3; tz = g.position.z + Math.sin(a) * 3; v = Math.max(v, 3);
      if (l.estado === 'perseguir') l.estado = 'volver';
    }
    const ddx = tx - g.position.x, ddz = tz - g.position.z, dd = Math.hypot(ddx, ddz);
    if (dd > 0.05 && v > 0) {
      const ang = Math.atan2(ddx, ddz);
      let diff = Math.atan2(Math.sin(ang - g.rotation.y), Math.cos(ang - g.rotation.y));
      g.rotation.y += diff * Math.min(1, dt * 8);
      if (v > 0.01) { g.position.x += (ddx / dd) * v * dt; g.position.z += (ddz / dd) * v * dt; }
    }
    const dl = Math.hypot(g.position.x, g.position.z);
    if (dl > CERCA_R - 1) { g.position.x *= (CERCA_R - 1) / dl; g.position.z *= (CERCA_R - 1) / dl; }
    g.position.y = alturaSuelo(g.position.x, g.position.z);
    // animación de patas y cola
    const ritmo = v > 3 ? 16 : v > 0.5 ? 8 : 0;
    l.fase += dt * ritmo;
    l.patas.forEach((pt, i) => { pt.rotation.x = ritmo ? Math.sin(l.fase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.6 : 0; });
    l.cola.rotation.y = Math.sin(t * 6 + l.fase) * 0.25;
    l.cabeza.rotation.x = l.estado === 'alerta' ? -0.3 : 0;
  }
  $('alertaLobo').classList.toggle('oculto', !persigue);
}

function atrapado() {
  if (atrapando) return;
  atrapando = true;
  sonar('golpe'); sonar('grunido');
  destello('rgba(180,0,20,0.45)');
  setTimeout(() => {
    const destino = ZONAS_SEGURAS.reduce((a, b) => (Math.hypot(b.x - operador.position.x, b.z - operador.position.z) < Math.hypot(a.x - operador.position.x, a.z - operador.position.z) ? b : a));
    operador.position.set(destino.x + 1.5, 0, destino.z + 1.5);
    operador.position.y = alturaSuelo(operador.position.x, operador.position.z);
    lobos.forEach((l) => { l.estado = 'volver'; });
    atrapando = false;
    if (mision.activa) {
      mision.vidas--;
      dibujarVidasPueblo();
      if (mision.vidas <= 0) { perderMision('Los lobos te atraparon tres veces.'); return; }
      Radio.mostrar(`¡Un lobo te atrapó! Te quedan ${mision.vidas} ${mision.vidas === 1 ? 'vida' : 'vidas'}. Despertaste en ${destino.nombre}.`);
      return;
    }
    Radio.mostrar(`¡Un lobo te atrapó! Despertaste en ${destino.nombre}. Cuando te vean, corre con Shift.`);
  }, 900);
}

function actualizarRegalos(dt, t) {
  for (const r of regalos.slice()) {
    r.o.rotation.y += dt * 1.2;
    r.o.position.y = r.y0 + 0.15 + Math.sin(t * 2.5 + r.x) * 0.12;
    r.b.material.opacity = 0.6 + Math.sin(t * 4 + r.z) * 0.3;
    if (modo === 'jugando' && Math.hypot(r.x - operador.position.x, r.z - operador.position.z) < 1) {
      regalos.splice(regalos.indexOf(r), 1);
      escena.remove(r.o, r.b);
      recogidos++;
      $('textoRegalos').textContent = `${recogidos} / ${totalRegalos}`;
      estallido(new THREE.Vector3(r.x, r.y0 + 0.6, r.z));
      sonar('regalo');
      if (acciones['pick-up']) { animar('pick-up', 0.1); setTimeout(() => animar('idle'), 700); }
      Radio.mostrar(recogidos === totalRegalos ? '¡Encontraste todos los regalos perdidos! Excelente trabajo, operador.' : `¡Regalo recuperado! Van ${recogidos} de ${totalRegalos}.`);
    }
  }
}

// =================== CAMIÓN DeltaX: te espera y lo manejas ===================
let conduciendo = false, motorCamion = null, avisoCamion = false;
let haz = null, flechaGuia = null, destino = null, guiaTimer = 0;

function crearParada() {
  const px = PARADA.x - 2.6, pz = PARADA.z + 0.6, y = alturaSuelo(px, pz);
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 10), new THREE.MeshStandardMaterial({ color: 0x3a3f4b, metalness: 0.5, roughness: 0.4 }));
  poste.position.set(px, y + 1.3, pz); poste.castShadow = true;
  escena.add(poste);
  const placa = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.7, 0.1, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0xff7a00, emissive: 0xff5a00, emissiveIntensity: 0.45 }));
  placa.position.set(px, y + 2.45, pz); placa.castShadow = true;
  escena.add(placa);
  cartel('Parada DeltaX', px, y + 3.35, pz, '#ffa040');
  obstaculos.push({ x: px, z: pz, r: 0.2 });
  const anillo = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.7, 48), new THREE.MeshBasicMaterial({ color: 0xff7a00, transparent: true, opacity: 0.4, depthWrite: false }));
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.set(PARADA.x, alturaSuelo(PARADA.x, PARADA.z) + 0.06, PARADA.z);
  escena.add(anillo);
}

// Haz de luz en el siguiente puesto y flecha que apunta hacia él
function crearGuia() {
  haz = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 60, 24, 1, true), new THREE.MeshBasicMaterial({
    color: 0xffd23f, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  }));
  haz.visible = false;
  escena.add(haz);
  flechaGuia = new THREE.Group();
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
  punta.rotation.x = Math.PI / 2; // apunta hacia adelante (+z)
  flechaGuia.add(punta);
  flechaGuia.visible = false;
  escena.add(flechaGuia);
}

// El siguiente puesto: la primera zona abierta que todavía no tiene su llave (o la Fortaleza si falta rescatar a Papá Noel)
function siguientePuesto() {
  for (let i = 0; i < NIVELES.length; i++) {
    if (!Progreso.desbloqueado(i)) continue;
    const hecho = i < NIVELES.length - 1 ? Progreso.tieneLlave(NIVELES[i].id) : Progreso.datos.completo;
    if (!hecho) return ZONAS.find((z) => z.indice === i) || null;
  }
  return null;
}

function actualizarGuia(dt, t) {
  guiaTimer -= dt;
  if (guiaTimer <= 0) { guiaTimer = 0.5; destino = mision.activa ? (mision.tieneLlave || tormenta.activa ? ZONA_CASA : null) : tormenta.activa ? ZONA_CASA : siguientePuesto(); }
  if (mision.activa && !destino && modo === 'jugando') {
    haz.visible = false; flechaGuia.visible = false;
    $('rutaInfo').classList.remove('oculto');
    $('rutaTexto').textContent = 'Misión: encuentra la llave escondida en el pueblo';
    return;
  }
  if (!destino || modo !== 'jugando') {
    haz.visible = false; flechaGuia.visible = false;
    $('rutaInfo').classList.add('oculto');
    return;
  }
  const desde = conduciendo ? camion.grupo.position : operador.position;
  haz.visible = true;
  haz.position.set(destino.x, alturaSuelo(destino.x, destino.z) + 30, destino.z);
  haz.material.opacity = 0.13 + Math.sin(t * 3) * 0.05;
  const dx = destino.x - desde.x, dz = destino.z - desde.z, d = Math.hypot(dx, dz);
  flechaGuia.visible = d > 4.5 && vista().id !== 'primera';
  flechaGuia.position.set(desde.x, desde.y + (conduciendo ? 2.9 : 2.0) + Math.sin(t * 4) * 0.08, desde.z);
  flechaGuia.rotation.y = Math.atan2(dx, dz);
  $('rutaInfo').classList.remove('oculto');
  $('rutaTexto').textContent = destino.indice === 'casa' ? (mision.tieneLlave ? `¡Corre a tu cabaña con la llave! · ${Math.round(d)} m` : `Refugio: tu cabaña · ${Math.round(d)} m`) : `Siguiente puesto: ${NIVELES[destino.indice].nombre} · ${Math.round(d)} m`;
}

function subirCamion() {
  if (conduciendo || modo !== 'jugando' || hielo.estado !== 'normal') return;
  if (camion.grupo.position.distanceTo(operador.position) > 3.8) return;
  conduciendo = true;
  objetivo = null; vel.set(0, 0, 0);
  operador.visible = false;
  camion.v = 0;
  saltarCamara = true;
  try { motorCamion = Sonido.motor(); } catch (e) { motorCamion = null; }
  sonar('portazo');
  $('btnCamionTexto').textContent = 'Bajar del camión';
  if (!avisoCamion) {
    avisoCamion = true;
    Radio.mostrar('¡Arriba, operador! W o flecha arriba para acelerar, S para frenar, A y D para girar. Sigue la luz dorada hasta el siguiente puesto.', 6500);
  }
}

function bajarCamion() {
  if (!conduciendo) return;
  conduciendo = false;
  motorCamion?.detener(); motorCamion = null;
  sonar('portazo');
  const g = camion.grupo, r = g.rotation.y;
  const lx = g.position.x + Math.cos(r) * 2.4, lz = g.position.z - Math.sin(r) * 2.4; // se baja por el costado
  operador.position.set(lx, alturaSuelo(lx, lz), lz);
  resolverColisiones(operador.position, 0.35);
  operador.position.y = alturaSuelo(operador.position.x, operador.position.z);
  operador.rotation.y = r; rumbo = r;
  operador.visible = vista().id !== 'primera';
  camion.v = 0;
  saltarCamara = true;
  $('btnCamionTexto').textContent = 'Subir al camión';
}

function actualizarConduccion(dt) {
  const g = camion.grupo;
  let acel = (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0);
  let giro = (teclas.KeyA || teclas.ArrowLeft ? 1 : 0) - (teclas.KeyD || teclas.ArrowRight ? 1 : 0);
  if (Math.hypot(joy.x, joy.z) > 0.15) { acel = -joy.z; giro = -joy.x; }
  if (acel > 0) camion.v += (camion.v < 0 ? 16 : 7) * acel * dt;
  else if (acel < 0) camion.v += (camion.v > 0 ? 16 : 5) * acel * dt;
  else camion.v *= Math.max(0, 1 - dt * 1.3);
  camion.v = limitar(camion.v, -5, 14);
  g.rotation.y += giro * 1.7 * dt * limitar(camion.v / 5, -1, 1);
  const r = g.rotation.y, p = g.position;
  p.x += Math.sin(r) * camion.v * dt;
  p.z += Math.cos(r) * camion.v * dt;
  // choques con árboles, cabañas, rocas, barreras y la cerca
  let choco = false;
  for (const o of obstaculos) {
    const dx = p.x - o.x, dz = p.z - o.z, m = o.r + 1.45;
    if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
    const d = Math.hypot(dx, dz);
    if (d < m && d > 1e-4) { p.x = o.x + (dx / d) * m; p.z = o.z + (dz / d) * m; choco = true; }
  }
  for (const c of cajas) {
    const cx = limitar(p.x, c.minX, c.maxX), cz = limitar(p.z, c.minZ, c.maxZ);
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d < 1.45) { if (d > 1e-4) { p.x = cx + (dx / d) * 1.45; p.z = cz + (dz / d) * 1.45; } choco = true; }
  }
  const dl = Math.hypot(p.x, p.z), lim = CERCA_R - 2;
  if (dl > lim) { p.x *= lim / dl; p.z *= lim / dl; choco = true; }
  if (choco) {
    if (Math.abs(camion.v) > 4) { sonar('golpe'); sacudida = 0.25; }
    camion.v *= -0.25;
  }
  p.y = alturaSuelo(p.x, p.z);
  operador.position.copy(p);      // el operador va dentro del camión
  operador.rotation.y = r;
  camion.ruedas.forEach((rueda) => { rueda.rotation.x += camion.v * dt * 3; });
  motorCamion?.velocidad(camion.v);
}

// El camión estacionado espera al operador
function actualizarCamion(dt) {
  if (conduciendo) { $('btnCamion').classList.toggle('oculto', modo !== 'jugando'); return; }
  const d = camion.grupo.position.distanceTo(operador.position);
  const cerca = modo === 'jugando' && d < 3.8 && hielo.estado === 'normal';
  $('btnCamion').classList.toggle('oculto', !cerca);
  bocinaTimer -= dt;
  if (cerca && bocinaTimer <= 0) {
    bocinaTimer = 14;
    sonar('bocina');
    Radio.mostrar('El camión DeltaX te está esperando. Presiona E (o el botón) para subir y manejar.', 3800);
  }
}

function actualizarNieve(dt, centro) {
  const { pos, vel: v, n, p } = nieve;
  for (let i = 0; i < n; i++) {
    let y = pos[i * 3 + 1] - v[i] * dt * (1 + tormenta.fuerza * 2.6);
    let x = pos[i * 3] + Math.sin(y * 0.6 + i) * dt * 0.3 + tormenta.fuerza * 9 * dt;
    if (y < 0) y += 22;
    if (x > 30) x -= 60;
    pos[i * 3] = x; pos[i * 3 + 1] = y;
  }
  p.geometry.attributes.position.needsUpdate = true;
  p.position.set(centro.x, 0, centro.z);
}

// =================== HIELO QUE SE ROMPE ===================
const hielo = { estado: 'normal', quieto: 0, etapa: 0, grieta: null, progreso: 0, ultima: null, tiempo: 0, salto: null, hundir: null, agujeros: [] };
let sacudida = 0;
const texGrieta = texturaCanvas(512, 512, (c) => {
  c.translate(256, 256);
  const r = semilla(5);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + r() * 0.3;
    c.beginPath(); c.moveTo(0, 0);
    for (let k = 1; k <= 5; k++) {
      const d = k * 46 * (0.7 + r() * 0.4), aa = a + (r() - 0.5) * 0.5;
      c.lineTo(Math.cos(aa) * d, Math.sin(aa) * d);
    }
    c.strokeStyle = 'rgba(30,100,150,0.85)'; c.lineWidth = 8; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3; c.stroke();
  }
});
const yHielo = () => alturaSuelo(LAGO.x, LAGO.z) + 0.05;
const enLago = (x, z) => Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r - 0.35;

function quitarGrieta() {
  if (hielo.grieta) { escena.remove(hielo.grieta); hielo.grieta = null; }
}

function revisarGrietas(dt, sobre) {
  if (!sobre) {
    if (hielo.quieto > 0) { hielo.quieto = 0; hielo.etapa = 0; quitarGrieta(); }
    return;
  }
  const quieto = vel.length() < 0.5;
  hielo.quieto = quieto ? hielo.quieto + dt : Math.max(0, hielo.quieto - dt * 1.5);
  const etapa = Math.min(4, Math.floor(hielo.quieto / 0.6));
  if (etapa !== hielo.etapa) {
    if (etapa > hielo.etapa) {
      if (!hielo.grieta) {
        hielo.grieta = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: texGrieta, transparent: true, depthWrite: false }));
        hielo.grieta.rotation.set(-Math.PI / 2, 0, Math.random() * 6);
        hielo.grieta.position.set(operador.position.x, yHielo() + 0.012, operador.position.z);
        escena.add(hielo.grieta);
        Radio.mostrar('¡El hielo cruje! ¡No te quedes quieto!', 1800);
      }
      sonar('grieta');
      sacudida = 0.06 * etapa;
    }
    hielo.etapa = etapa;
    if (etapa === 0) quitarGrieta();
    else { hielo.grieta.scale.setScalar(0.45 + etapa * 0.5); hielo.grieta.material.opacity = 0.35 + etapa * 0.16; }
  }
  if (hielo.quieto >= 2.4) romperHielo();
}

function romperHielo() {
  hielo.estado = 'hundido';
  hielo.quieto = 0; hielo.etapa = 0;
  objetivo = null; vel.set(0, 0, 0);
  quitarGrieta();
  const p = operador.position, y = yHielo();
  // agujero con agua y pedazos de hielo
  const g = new THREE.Group();
  g.position.set(p.x, y, p.z);
  const mats = [];
  const mat = (o) => { o.transparent = true; mats.push(o); return o; };
  const agua = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), mat(new THREE.MeshStandardMaterial({ color: 0x0a3552, roughness: 0.12, metalness: 0.3 })));
  agua.rotation.x = -Math.PI / 2; agua.position.y = 0.014;
  const borde = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.08, 40), mat(new THREE.MeshStandardMaterial({ color: 0xe9f6ff, roughness: 0.3 })));
  borde.rotation.x = -Math.PI / 2; borde.position.y = 0.02;
  g.add(agua, borde);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + azar(-0.2, 0.2);
    const t = new THREE.Mesh(new THREE.BoxGeometry(azar(0.18, 0.34), 0.06, azar(0.12, 0.22)), mat(new THREE.MeshStandardMaterial({ color: 0xcfeeff, roughness: 0.15 })));
    t.position.set(Math.cos(a) * azar(0.9, 1.2), 0.05, Math.sin(a) * azar(0.9, 1.2));
    t.rotation.set(azar(-0.4, 0.4), a, azar(-0.4, 0.4));
    t.castShadow = true;
    g.add(t);
  }
  escena.add(g);
  hielo.agujeros.push({ g, mats, vida: null });
  operador.position.y = y - 0.3;
  animar(acciones.fall ? 'fall' : 'idle', 0.1);
  sonar('chapuzon');
  estallido(new THREE.Vector3(p.x, y + 0.3, p.z), 0x9fd8ff);
  sacudida = 0.3;
  Radio.mostrar('¡El hielo se rompió! Alterna izquierda y derecha muy rápido para salir.', 3500);
  hielo.progreso = 30; hielo.ultima = null; hielo.tiempo = 6;
  $('panelHielo').classList.remove('oculto');
}

function pulsarHielo(lado) {
  if (hielo.estado !== 'hundido') return;
  const btn = $(lado === 'L' ? 'btnHieloIzq' : 'btnHieloDer');
  btn.classList.add('pulsada');
  setTimeout(() => btn.classList.remove('pulsada'), 80);
  if (lado === hielo.ultima) { hielo.progreso = Math.max(0, hielo.progreso - 3); return; }
  hielo.ultima = lado;
  hielo.progreso = Math.min(100, hielo.progreso + 8);
  try { Sonido.tono(400 + hielo.progreso * 6, 0.05, 'square', 0.08); } catch (e) { /* sin audio */ }
  operador.rotation.z = lado === 'L' ? 0.2 : -0.2;
  if (hielo.progreso >= 100) salirDelAgua();
}
['btnHieloIzq', 'btnHieloDer'].forEach((id, i) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); pulsarHielo(i ? 'R' : 'L'); }));

function terminarAgujero() {
  $('panelHielo').classList.add('oculto');
  $('frio').style.opacity = 0;
  operador.rotation.z = 0;
  const a = hielo.agujeros[hielo.agujeros.length - 1];
  if (a) a.vida = 4; // se vuelve a congelar en unos segundos
}

function puntoOrilla() {
  const a = Math.atan2(operador.position.z - LAGO.z, operador.position.x - LAGO.x);
  const x = LAGO.x + Math.cos(a) * (LAGO.r + 1.4), z = LAGO.z + Math.sin(a) * (LAGO.r + 1.4);
  return new THREE.Vector3(x, alturaSuelo(x, z), z);
}

function salirDelAgua() {
  hielo.estado = 'saliendo';
  terminarAgujero();
  const destino = puntoOrilla();
  operador.rotation.y = Math.atan2(destino.x - operador.position.x, destino.z - operador.position.z);
  hielo.salto = { desde: operador.position.clone(), hasta: destino, t: 0 };
  animar(acciones.jump ? 'jump' : 'idle', 0.1);
  sonar('salto');
  estallido(operador.position.clone().setY(yHielo() + 0.3), 0x9fd8ff);
}

function hundirse() {
  hielo.estado = 'saliendo';
  $('panelHielo').classList.add('oculto');
  sonar('chapuzon');
  hielo.hundir = { t: 0 };
}

function actualizarHielo(dt, t) {
  // pedazos que se vuelven a congelar
  for (const a of hielo.agujeros.slice()) {
    if (a.vida === null) continue;
    a.vida -= dt;
    a.mats.forEach((m) => { m.opacity = limitar(a.vida / 1.5, 0, 1); });
    if (a.vida <= 0) { escena.remove(a.g); hielo.agujeros.splice(hielo.agujeros.indexOf(a), 1); }
  }
  if (hielo.estado === 'hundido') {
    hielo.progreso = Math.max(0, hielo.progreso - 22 * dt);
    hielo.tiempo -= dt;
    const barra = $('barraHielo');
    barra.style.width = `${hielo.progreso}%`;
    barra.style.background = hielo.progreso > 70 ? '#80ffdb' : hielo.progreso > 35 ? '#4cc9f0' : '#ff6b6b';
    $('tiempoHielo').textContent = `${Math.max(0, hielo.tiempo).toFixed(1)} s`;
    $('frio').style.opacity = String(limitar(1 - hielo.tiempo / 6, 0, 1) * 0.9);
    operador.position.y = yHielo() - 0.3 + Math.sin(t * 7) * 0.03;
    operador.rotation.z *= Math.max(0, 1 - dt * 6);
    if (hielo.tiempo <= 0) hundirse();
  } else if (hielo.salto) {
    const s = hielo.salto;
    s.t += dt / 0.7;
    const k = Math.min(1, s.t);
    operador.position.lerpVectors(s.desde, s.hasta, k);
    operador.position.y += Math.sin(k * Math.PI) * 1.4;
    if (k >= 1) {
      hielo.salto = null; hielo.estado = 'normal';
      animar('idle');
      Radio.mostrar('¡Fiu! Saliste del agua helada. Sobre el hielo, no te quedes quieto.', 3000);
    }
  } else if (hielo.hundir) {
    hielo.hundir.t += dt;
    operador.position.y -= dt * 1.2;
    if (hielo.hundir.t > 0.8) {
      hielo.hundir = null;
      const destino = puntoOrilla();
      operador.position.copy(destino);
      terminarAgujero();
      hielo.estado = 'normal';
      animar('idle');
      Radio.mostrar('¡Brrr! Te hundiste y el Duende Pimiento te sacó con su caña de pescar. ¡No te quedes quieto sobre el hielo!', 5000);
    }
  }
}

// =================== MINIMAPA ===================
const mini = $('minimapa'), mctx = mini.getContext('2d');
const ESC_MINI = 168 / CERCA_R;
const aMini = (x, z) => [180 + x * ESC_MINI, 180 + z * ESC_MINI];
const lineasMini = [
  ...CAMINOS.map((c) => ({ pts: c.getSpacedPoints(40), ancho: 4 })),
  ...SALIDAS.map((s) => ({ pts: s.curva.getSpacedPoints(30), ancho: 5 })),
  { pts: CARRETERA.getSpacedPoints(120), ancho: 6 },
];
let miniTimer = 0;
function dibujarMinimapa() {
  const c = mctx;
  c.clearRect(0, 0, 360, 360);
  c.save();
  c.beginPath(); c.arc(180, 180, 178, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(12, 24, 52, 0.82)'; c.fillRect(0, 0, 360, 360);
  // caminos
  c.strokeStyle = 'rgba(205, 218, 238, 0.55)'; c.lineCap = 'round'; c.lineJoin = 'round';
  lineasMini.forEach((l) => {
    c.lineWidth = l.ancho; c.beginPath();
    l.pts.forEach((p, i) => { const [x, y] = aMini(p.x, p.z); i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.stroke();
  });
  // lago, plaza y cerca
  let [x, y] = aMini(LAGO.x, LAGO.z);
  c.fillStyle = '#7cc4ef'; c.beginPath(); c.arc(x, y, LAGO.r * ESC_MINI, 0, Math.PI * 2); c.fill();
  [x, y] = aMini(0, 0);
  c.fillStyle = 'rgba(205, 218, 238, 0.7)'; c.beginPath(); c.arc(x, y, 5.6 * ESC_MINI, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2d8a5a'; c.beginPath(); c.arc(x, y, 1.4 * ESC_MINI, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#a0703f'; c.lineWidth = 4; c.setLineDash([7, 4]);
  c.beginPath(); c.arc(180, 180, CERCA_R * ESC_MINI, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
  // cabañas
  c.fillStyle = '#c0703c';
  cajas.forEach((k) => { const [a, b] = aMini(k.minX, k.minZ); c.fillRect(a, b, (k.maxX - k.minX) * ESC_MINI, (k.maxZ - k.minZ) * ESC_MINI); });
  // fogata (zona segura)
  [x, y] = aMini(FOGATA.x, FOGATA.z);
  c.strokeStyle = 'rgba(255, 179, 71, 0.6)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, FOGATA.r * ESC_MINI, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#ff8a3d'; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill();
  // obras
  barreras.forEach((b) => {
    [x, y] = aMini(b.x, b.z);
    c.fillStyle = '#ffb000'; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 8, y + 6); c.lineTo(x - 8, y + 6); c.closePath(); c.fill();
    c.fillStyle = '#1b1b1b'; c.fillRect(x - 1.2, y - 3, 2.4, 5);
  });
  // regalos
  regalos.forEach((r) => {
    [x, y] = aMini(r.x, r.z);
    c.fillStyle = '#ffd23f'; c.fillRect(x - 4, y - 4, 8, 8);
    c.fillStyle = '#c8102e'; c.fillRect(x - 1, y - 4, 2, 8); c.fillRect(x - 4, y - 1, 8, 2);
  });
  // siguiente puesto
  if (destino) {
    [x, y] = aMini(destino.x, destino.z);
    const pulso = 7 + (performance.now() / 120) % 9;
    c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, pulso, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
  }
  // camión
  [x, y] = aMini(camion.grupo.position.x, camion.grupo.position.z);
  c.save(); c.translate(x, y); c.rotate(-camion.grupo.rotation.y);
  c.fillStyle = '#ff7a00'; c.fillRect(-4, -7, 8, 14); c.restore();
  // lobos cercanos o persiguiendo
  lobos.forEach((l) => {
    const d = l.grupo.position.distanceTo(operador.position);
    if (d > 14 && l.estado !== 'perseguir') return;
    [x, y] = aMini(l.grupo.position.x, l.grupo.position.z);
    c.fillStyle = '#ff4d5e'; c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fill();
  });
  // jugador
  [x, y] = aMini(operador.position.x, operador.position.z);
  c.save(); c.translate(x, y); c.rotate(-operador.rotation.y + Math.PI);
  c.fillStyle = '#ffffff'; c.strokeStyle = '#0b1530'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke();
  c.restore();
  c.restore();
}

// Ícono del HUD hecho con el mismo modelo 3D
function iconoModelo(clave, tam = 128) { return iconoObjeto(recursos[clave].scene.clone(true), { tam }); }
function iconoObjeto(o, { tam = 128, ancho = tam, dir = [1.1, 0.9, 1.6] } = {}) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(ancho, tam);
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xffffff, 0x667799, 2.4));
  const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(2, 3, 4); s.add(d);
  s.add(o);
  const caja = new THREE.Box3().setFromObject(o), centro = caja.getCenter(new THREE.Vector3()), t = caja.getSize(new THREE.Vector3()).length();
  const cam = new THREE.PerspectiveCamera(30, ancho / tam, 0.01, 100);
  cam.position.set(centro.x + t * dir[0], centro.y + t * dir[1], centro.z + t * dir[2]);
  cam.lookAt(centro);
  r.render(s, cam);
  const url = r.domElement.toDataURL();
  r.dispose(); r.forceContextLoss();
  return url;
}

function destello(color) {
  const flash = document.createElement('div');
  flash.style.cssText = `position:fixed;inset:0;background:${color};z-index:25;transition:opacity .9s;pointer-events:none`;
  document.body.appendChild(flash);
  setTimeout(() => { flash.style.opacity = '0'; }, 120);
  setTimeout(() => flash.remove(), 1100);
}

// =================== ZONAS DE JUEGO EN EL MAPA ===================
const ZONAS = [];
const portales = [];
const desapareciendo = [];
let zonaCerca = null;

function prepararZonas() {
  crearPuertaCasa();
}

function actualizarZona(z, animar) {
  if (Progreso.desbloqueado(z.indice)) {
    if (z.barrera) {
      quitarBarrera(z.barrera, animar);
      z.barrera = null;
      if (animar) Radio.mostrar(`¡La llave abrió el camino a: ${NIVELES[z.indice].nombre}!`, 4500);
    }
    if (!z.portal) z.portal = crearPortal(z);
  } else if (!z.barrera) {
    const previa = z.indice === 0 ? 'Pueblo Nevado' : NIVELES[z.indice - 1].nombre;
    z.barrera = crearBarrera(z.x, z.z, z.angulo, { tex: texCandado(`Necesitas la llave de: ${previa}`), mensaje: `Camino cerrado. Necesitas la llave escondida en: ${previa}.` });
  }
}

function quitarBarrera(b, animar) {
  b.obs.forEach((o) => { const i = obstaculos.indexOf(o); if (i >= 0) obstaculos.splice(i, 1); });
  barreras.splice(barreras.indexOf(b), 1);
  if (animar) {
    sonar('llave');
    estallido(new THREE.Vector3(b.x, alturaSuelo(b.x, b.z) + 1.2, b.z), 0xffd23f);
    desapareciendo.push({ g: b.g, vida: 0.7 });
  } else escena.remove(b.g);
}

// Arco de entrada a una zona con su nombre y un anillo de luz en el suelo
function crearPortal(z) {
  const y = alturaSuelo(z.x, z.z);
  const g = new THREE.Group();
  g.position.set(z.x, y, z.z);
  g.rotation.y = z.angulo;
  if (!z.taller) {
    const madera = new THREE.MeshStandardMaterial({ color: 0x6f4a2a, roughness: 0.85 });
    [-1.7, 1.7].forEach((x) => {
      const poste = new THREE.Mesh(new RoundedBoxGeometry(0.3, 3.2, 0.3, 2, 0.06), madera);
      poste.position.set(x, 1.6, 0); poste.castShadow = true; g.add(poste);
      const b = brillo(0xffc46b, 1.1); b.position.set(x, 3.35, 0); g.add(b);
    });
    const viga = new THREE.Mesh(new RoundedBoxGeometry(4.0, 0.4, 0.4, 2, 0.08), madera);
    viga.position.y = 3.15; viga.castShadow = true; g.add(viga);
    const nieve = new THREE.Mesh(new RoundedBoxGeometry(4.0, 0.12, 0.46, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0xf4f8ff }));
    nieve.position.y = 3.4; g.add(nieve);
  }
  const anillo = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7, depthWrite: false }));
  anillo.rotation.x = -Math.PI / 2; anillo.position.y = 0.07;
  g.add(anillo);
  escena.add(g);
  const nombre = z.taller ? null : cartel(NIVELES[z.indice].nombre, z.x, y + 4.2, z.z, '#ffe3a3');
  const p = { g, anillo, nombre };
  portales.push(p);
  return p;
}

function textoZona(indice) {
  const n = NIVELES[indice], e = Progreso.estrellas(n.id);
  let llave;
  if (n.id === 'fortaleza') llave = Progreso.datos.completo ? 'Papá Noel rescatado' : 'Rescata a Papá Noel';
  else llave = Progreso.tieneLlave(n.id) ? 'Llave: encontrada' : 'Llave: escondida aquí';
  return `${n.mecanica} · Estrellas ${e}/3 · ${llave}`;
}

// =================== NIVELES ===================
const CLASES = [NivelTaller, NivelBosque, NivelArbol, NivelFortaleza];
let nivelActual = null, indiceNivel = 0;
let volverA = 'mundo';          // a dónde se vuelve al salir de un nivel: 'mundo' o 'pueblo'
let primeraVezPueblo = true;
const accionesTactiles = new Set();
const ctx = {
  recursos, lienzo: $('lienzo'), esTactil, Radio, sonar, destello,
  tono: (...a) => { try { Sonido.tono(...a); } catch (e) { /* sin audio */ } },
  ejeX: () => joy.x,
  alAccion: (fn) => { accionesTactiles.add(fn); return () => accionesTactiles.delete(fn); },
  // segundos de la pista que suena (para los niveles al ritmo), o null si no suena
  tiempoMusica: (nombre) => {
    const r = Sonido.reproductores?.[nombre];
    return r && Sonido.temaActual === nombre && !r.el.paused ? r.el.currentTime : null;
  },
};
$('btnAccion').addEventListener('pointerdown', (e) => { e.preventDefault(); accionesTactiles.forEach((f) => f()); });

function fundido(medio) {
  const f = $('fundido');
  f.classList.add('activo');
  setTimeout(() => { medio(); setTimeout(() => f.classList.remove('activo'), 80); }, 380);
}

function crearNivel(indice) {
  indiceNivel = indice;
  $('radio').classList.remove('visible');
  $('avisoZona').classList.add('oculto');
  zonaCerca = null;
  const Clase = indice === 'casa' ? CasaInterior : indice === 'mundo' ? MapaMundo : CLASES[indice];
  nivelActual = new Clase(ctx, indice, (res) => terminoNivel(indice, res));
  musica(TEMAS[indice] || 'mapa');
  pasoRender.scene = nivelActual.escena;
  pasoRender.camera = nivelActual.camara;
  if (esTactil) {
    $('joystick').classList.toggle('oculto', indice < 2);
    $('btnAccion').classList.toggle('oculto', indice === 0);
  }
  modo = 'nivel';
}

function entrarNivel(indice) {
  if (nivelActual || modo !== 'jugando' || hielo.estado !== 'normal') return;
  sonar('click');
  volverA = 'pueblo';
  modo = 'transicion';
  objetivo = null; vel.set(0, 0, 0);
  $('avisoZona').classList.add('oculto');
  zonaCerca = null;
  fundido(() => { $('hud').classList.add('oculto'); crearNivel(indice); });
}

function salirNivel(despues) {
  if (!nivelActual) return;
  modo = 'transicion';
  fundido(() => {
    nivelActual.destruir();
    nivelActual = null;
    pasoRender.scene = escena;
    pasoRender.camera = camara;
    musica('pueblo');
    $('resultado').classList.add('oculto');
    $('btnAccion').classList.add('oculto');
    $('hud').classList.remove('oculto');
    if (esTactil) $('joystick').classList.remove('oculto');
    joy = { x: 0, z: 0 }; palanca.style.transform = '';
    Object.keys(teclas).forEach((k) => { teclas[k] = false; });
    modo = 'jugando';
    zonaCerca = null;
    actualizarLlavesHUD();
    ZONAS.forEach((z) => actualizarZona(z, true));
    despues?.();
  });
}

// Cambia de un nivel a otro sin pasar por el pueblo
function cambiarA(indice) {
  modo = 'transicion';
  fundido(() => {
    nivelActual?.destruir();
    nivelActual = null;
    $('resultado').classList.add('oculto');
    $('btnAccion').classList.add('oculto');
    crearNivel(indice);
  });
}

// Al salir de un nivel: al mapa de islas o al pueblo, según de dónde vino
function volverAlMapa() {
  if (!nivelActual || nivelActual.esMundo) return;
  if (volverA === 'mundo') cambiarA('mundo'); else salirNivel();
}

// Del pueblo al mapa de islas (botón Mapa o tecla M)
function irAlMundo(forzar = false) {
  if (nivelActual || (modo !== 'jugando' && !forzar) || hielo.estado !== 'normal') return;
  if (conduciendo) bajarCamion();
  salirDeMision();
  sonar('click');
  modo = 'transicion';
  objetivo = null; vel.set(0, 0, 0);
  $('avisoZona').classList.add('oculto');
  zonaCerca = null;
  Progreso.datos.nodoMundo = 'pueblo';
  fundido(() => { $('hud').classList.add('oculto'); crearNivel('mundo'); });
}

function alLlegarAlPueblo() {
  if (!primeraVezPueblo) return;
  primeraVezPueblo = false;
  camara.position.copy(operador.position).add(new THREE.Vector3(6, 10, 14));
  Radio.mostrar('Bienvenido al pueblo, operador. El camión DeltaX te espera en la parada: súbete con E y sigue la luz dorada. Con la tecla M vuelves al mapa de islas.', 7000);
}

function terminoNivel(indice, res) {
  if (indice === 'mundo') {
    if (res.ir === 'pueblo') salirNivel(iniciarMision);
    else { volverA = 'mundo'; cambiarA(res.ir); }
    return;
  }
  if (indice === 'casa') { volverAlMapa(); return; }
  const id = NIVELES[indice].id;
  const yaTenia = Progreso.tieneLlave(id);
  if (res.gano) {
    Progreso.registrar(id, res.estrellas);
    if (res.llave) Progreso.registrarLlave(id);
  }
  if (res.final) {
    Progreso.datos.completo = true;
    Progreso.guardar();
    salirNivel(mostrarFinal);
    return;
  }
  mostrarResultado(indice, res, yaTenia);
}

const ESTRELLA_SVG = '<svg viewBox="0 0 24 24" class="CLASE" style="animation-delay:RETRASOs"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor"/></svg>';
const PISTAS = [
  'Pista: uno de los adornos del estante (teclas 1 a 4) esconde la llave.',
  'Pista: la llave aparece sobre una rampa. Ponte en su carril y salta justo a tiempo.',
  'Pista: a media altura hay una rama escondida detrás de las hojas.',
  'Pista: el Gruñón tiene la llave de la jaula.',
];
function mostrarResultado(indice, res, yaTenia) {
  const n = NIVELES[indice], sig = NIVELES[indice + 1];
  $('resTitulo').textContent = res.gano ? '¡Zona superada!' : 'Inténtalo otra vez';
  $('resNivel').textContent = n.nombre;
  $('resEstrellas').innerHTML = [0, 1, 2].map((i) => ESTRELLA_SVG.replace('CLASE', res.gano && i < res.estrellas ? 'llena' : '').replace('RETRASO', (0.3 + i * 0.25).toFixed(2))).join('');
  $('resMensaje').textContent = res.mensaje || '';
  const tiene = Progreso.tieneLlave(n.id);
  $('resLlave').classList.toggle('no', !tiene);
  if (res.gano && res.llave && !yaTenia) $('resLlaveTexto').textContent = sig ? `¡Llave encontrada! Se abrió el camino a: ${sig.nombre}` : '¡Llave encontrada!';
  else if (tiene) $('resLlaveTexto').textContent = 'Ya tienes la llave de esta zona.';
  else $('resLlaveTexto').textContent = `No encontraste la llave escondida. ${PISTAS[indice]}`;
  // el camión DeltaX pasa a recoger el progreso
  $('resCamion').classList.toggle('oculto', !res.gano);
  const img = $('resCamionImg');
  img.replaceWith(img.cloneNode());
  if (res.gano) { sonar('bocina'); setTimeout(() => sonar('paquete'), 1400); }
  $('resultado').classList.remove('oculto');
}

$('btnReintentar').addEventListener('click', () => {
  $('resultado').classList.add('oculto');
  if (resultadoPueblo) { resultadoPueblo = false; fundido(() => { iniciarMision(); modo = 'jugando'; }); return; }
  fundido(() => { nivelActual?.destruir(); crearNivel(indiceNivel); });
});
$('btnVolverMapa').addEventListener('click', () => {
  if (resultadoPueblo) { resultadoPueblo = false; $('resultado').classList.add('oculto'); irAlMundo(true); return; }
  volverAlMapa();
});
$('btnSalirNivel').addEventListener('click', () => { if (modo === 'nivel') volverAlMapa(); });
$('btnEntrar').addEventListener('click', () => { if (!zonaCerca) return; if (conduciendo) bajarCamion(); entrarNivel(zonaCerca.indice); });

// Llaves en el HUD del mapa
let iconoLlaveURL = '';
function actualizarLlavesHUD() {
  $('llavesMapa').innerHTML = NIVELES.slice(0, 3).map((n) => `<img src="${iconoLlaveURL}" class="${Progreso.tieneLlave(n.id) ? 'tiene' : ''}" title="Llave: ${n.nombre}" alt="">`).join('');
}

// =================== FINAL ===================
let santaMapa = null, fuegos = false, proxFuego = 0;
function santaEnLaPlaza() {
  if (santaMapa) return;
  santaMapa = crearSanta();
  santaMapa.scale.setScalar(1.15);
  santaMapa.position.set(2.4, 0, 3.4);
  santaMapa.rotation.y = 0.6;
  escena.add(santaMapa);
  obstaculos.push({ x: 2.4, z: 3.4, r: 0.6 });
  cartel('Papá Noel', 2.4, 3.2, 3.4, '#ffffff');
  const amigo = crearGrunon();
  amigo.userData.sonreir(true);
  amigo.position.set(4.3, alturaSuelo(4.3, 2.2), 2.2);
  amigo.rotation.y = 0.2;
  const suRegalo = crearRegalito(0x2a9d8f);
  suRegalo.position.set(0.45, 1.0, 0.45);
  amigo.add(suRegalo);
  escena.add(amigo);
  obstaculos.push({ x: 4.3, z: 2.2, r: 0.6 });
  cartel('El Gruñón', 4.3, 3.4, 2.2, '#c9f2a5');
}
function mostrarFinal() {
  santaEnLaPlaza();
  fuegos = true;
  operador.position.set(0.5, alturaSuelo(0.5, 7), 7);
  $('finalDatos').textContent = `Estrellas: ${Progreso.totalEstrellas()} de ${NIVELES.length * 3} · Regalos del pueblo: ${recogidos} de ${totalRegalos}`;
  $('final').classList.remove('oculto');
  sonar('victoria');
  setTimeout(() => sonar('bocina'), 1200);
}
$('btnSeguir').addEventListener('click', () => {
  $('final').classList.add('oculto');
  Radio.mostrar('¡Feliz Navidad, operador! Puedes seguir recorriendo el Polo Norte y buscando los regalos perdidos.', 5000);
});

// =================== TORMENTA DE NIEVE ===================
const DURACION_CALMA = 210, DURACION_TORMENTA = 75;
const tormenta = { cuenta: DURACION_CALMA, activa: false, fuerza: 0, duracion: 0, frio: 100, aviso30: false, vientoT: 0, desmayado: false };
const CASA = { x: -12.4, z: 6.85 };            // puerta de tu cabaña
const ZONA_CASA = { indice: 'casa', x: CASA.x, z: CASA.z };
const colorNiebla = new THREE.Color(0x1b2a4e), colorTormenta = new THREE.Color(0x6f7fa3);

function formatoTiempo(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Anillo y cartel en la puerta de la cabaña
function crearPuertaCasa() {
  const y = alturaSuelo(CASA.x, CASA.z);
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.6, depthWrite: false }));
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.set(CASA.x, y + 0.07, CASA.z);
  escena.add(anillo);
  portales.push({ anillo });
}

function iniciarTormenta() {
  tormenta.activa = true;
  tormenta.duracion = DURACION_TORMENTA;
  guiaTimer = 0;
  sonar('viento'); sonar('aullido');
  Radio.mostrar(mision.activa && !mision.tieneLlave
    ? '¡Llegó la tormenta! Corre a tu cabaña y duerme hasta que pase: sigue la luz dorada.'
    : '¡Se acerca una tormenta de nieve! Ocúltate en tu cabaña: sigue la luz dorada.', 6000);
  $('relojTormenta').classList.add('peligro');
}

function terminarTormenta(durmiendo) {
  tormenta.activa = false;
  tormenta.cuenta = DURACION_CALMA;
  tormenta.aviso30 = false;
  guiaTimer = 0;
  $('relojTormenta').classList.remove('peligro');
  if (!durmiendo) Radio.mostrar('La tormenta pasó. ¡Ya puedes seguir explorando!', 4000);
}

function desmayo() {
  if (tormenta.desmayado) return;
  tormenta.desmayado = true;
  if (mision.activa) {
    destello('rgba(160,200,255,0.75)');
    sonar('golpe');
    perderMision('La tormenta te alcanzó y te congelaste antes de llegar a tu cabaña.');
    return;
  }
  if (conduciendo) bajarCamion();
  destello('rgba(160,200,255,0.75)');
  sonar('golpe');
  Radio.mostrar('¡Te congelaste! Un duende te encontró y te llevó a tu cabaña. Caliéntate junto a la chimenea.', 6000);
  operador.position.set(CASA.x + 0.4, alturaSuelo(CASA.x, CASA.z), CASA.z);
  tormenta.frio = 30;
  setTimeout(() => { tormenta.desmayado = false; entrarNivel('casa'); }, 700);
}

function actualizarTormenta(dt) {
  const enCasa = !!nivelActual?.esCasa;
  if (!tormenta.activa) {
    if (modo === 'jugando') {
      tormenta.cuenta -= dt;
      if (tormenta.cuenta <= 30 && !tormenta.aviso30) {
        tormenta.aviso30 = true;
        Radio.mostrar('Atención: en 30 segundos llega una tormenta de nieve. Ve pensando en volver a tu cabaña.', 5000);
      }
      if (tormenta.cuenta <= 0) iniciarTormenta();
    }
  } else if (modo === 'jugando' || enCasa) {
    tormenta.duracion -= dt;
    if (tormenta.duracion <= 0) terminarTormenta(false);
  }

  // La tormenta crece y se calma poco a poco
  tormenta.fuerza += ((tormenta.activa ? 1 : 0) - tormenta.fuerza) * Math.min(1, dt * 0.35);
  const f = tormenta.fuerza;
  escena.fog.density = 0.022 + f * 0.055;
  escena.fog.color.copy(colorNiebla).lerp(colorTormenta, f);
  hemiMapa.intensity = 0.9 - f * 0.3;
  if (f > 0.3 && modo === 'jugando') {
    tormenta.vientoT -= dt;
    if (tormenta.vientoT <= 0) { tormenta.vientoT = 2.2; sonar('viento'); }
  }

  // Calor: baja afuera durante la tormenta (más lento dentro del camión)
  if (modo === 'jugando' && tormenta.activa && hielo.estado === 'normal') {
    tormenta.frio -= dt * (conduciendo ? 1.1 : 2.3);
    if (tormenta.frio <= 0) { tormenta.frio = 0; desmayo(); }
  } else if (!tormenta.activa && !enCasa) {
    tormenta.frio = Math.min(100, tormenta.frio + dt * 6);
  }

  // Interfaz
  $('textoTormenta').textContent = tormenta.activa ? '¡Tormenta! Ve a tu cabaña' : `Tormenta en ${formatoTiempo(tormenta.cuenta)}`;
  $('contCalor').classList.toggle('oculto', !(tormenta.activa || tormenta.frio < 99.5));
  $('barraCalor').style.width = `${tormenta.frio}%`;
  $('barraCalor').style.background = tormenta.frio > 50 ? '#ffb347' : tormenta.frio > 25 ? '#ff7b00' : '#ff3b3b';
  if (modo === 'jugando' && hielo.estado === 'normal') {
    $('frio').style.opacity = String(tormenta.activa ? (1 - tormenta.frio / 100) * 0.85 : 0);
  }
}

// Lo que la cabaña puede pedirle al juego
Object.assign(ctx, {
  eje: () => joy,
  estadoTormenta: () => ({ activa: tormenta.activa, duracion: tormenta.duracion, frio: tormenta.frio, cuenta: tormenta.cuenta }),
  calentar: () => { tormenta.frio = 100; },
  regalosPueblo: () => `${recogidos} de ${totalRegalos}`,
  dormir: (alFin) => {
    const f = $('fundido');
    f.innerHTML = '<div class="zzz">Zzz...</div>';
    f.classList.add('activo');
    try { Sonido.tono(220, 1.2, 'sine', 0.06); } catch (e) { /* sin audio */ }
    setTimeout(() => {
      if (tormenta.activa) terminarTormenta(true);
      else tormenta.cuenta = DURACION_CALMA;
      tormenta.fuerza = 0;
      tormenta.frio = 100;
      Progreso.guardar();
      f.classList.remove('activo');
      setTimeout(() => { f.innerHTML = ''; }, 400);
      sonar('victoria');
      Radio.mostrar('Dormiste como un tronco. La tormenta ya pasó y recuperaste todo tu calor.', 5000);
      alFin?.();
    }, 2200);
  },
});

// =================== CICLO PRINCIPAL ===================
const reloj = new THREE.Clock();
const medidor = { tiempo: 0, cuadros: 0, revisado: false };
function ajustarCalidad(dt) {
  if (medidor.revisado || modo !== 'jugando') return;
  medidor.tiempo += dt; medidor.cuadros++;
  if (medidor.tiempo < 4) return;
  medidor.revisado = true;
  const fps = medidor.cuadros / medidor.tiempo;
  if (fps < 45) {
    renderer.setPixelRatio(1);
    composer.setPixelRatio(1);
    composer.setSize(innerWidth, innerHeight);
    if (fps < 30) bloom.enabled = false;
  }
}
const camObjetivo = new THREE.Vector3();
let anguloMenu = 0.6;

function ciclo() {
  const dt = Math.min(reloj.getDelta(), 0.05);
  ajustarCalidad(dt);
  const t = reloj.elapsedTime;
  auroraMat.uniforms.t.value = t;
  if (operador) actualizarTormenta(dt);
  if (nivelActual) {
    nivelActual.actualizar(dt, t);
    composer.render();
    requestAnimationFrame(ciclo);
    return;
  }

  if (operador) {
    if (modo === 'jugando' && hielo.estado === 'normal') { if (conduciendo) actualizarConduccion(dt); else actualizarOperador(dt); }
    actualizarGuia(dt, t);
    actualizarHielo(dt, t);
    actualizarMision(dt, t);
    mezclador.update(dt);
    // Obras: luces que parpadean y aviso al acercarse
    barreras.forEach((b, i) => {
      const encendida = Math.sin(t * 6 + i) > 0;
      b.luces.forEach((l, k) => { const on = k % 2 ? encendida : !encendida; l.foco.visible = on; l.b.visible = on; });
      if (modo !== 'jugando') return;
      const d = Math.hypot(b.x - operador.position.x, b.z - operador.position.z);
      if (d < 4.5 && !b.avisado) {
        b.avisado = true;
        Radio.mostrar(b.mensaje || 'Zona en construcción: por aquí todavía no se puede pasar. Siga su camino.', 3800);
      } else if (d > 9) b.avisado = false;
    });
    if (modo === 'jugando') {
      miniTimer -= dt;
      if (miniTimer <= 0) { dibujarMinimapa(); miniTimer = 1 / 12; }
      let cerca = null;
      ZONAS.forEach((z) => {
        if (Progreso.desbloqueado(z.indice) && Math.hypot(z.x - operador.position.x, z.z - operador.position.z) < (conduciendo ? 4.5 : 2.4)) cerca = z;
      });
      if (!cerca && !mision.activa && Math.hypot(CASA.x - operador.position.x, CASA.z - operador.position.z) < (conduciendo ? 3.6 : 2.0)) cerca = ZONA_CASA;
      if (cerca !== zonaCerca) {
        zonaCerca = cerca;
        if (cerca) {
          const esCasa = cerca.indice === 'casa';
          $('zonaNombre').textContent = esCasa ? 'Tu cabaña' : NIVELES[cerca.indice].nombre;
          $('zonaInfo').textContent = conduciendo ? 'Enter: bajar del camión y entrar' : esCasa ? 'Refugio: dormir, calentarte y descansar' : textoZona(cerca.indice);
          sonar('click');
        }
        $('avisoZona').classList.toggle('oculto', !cerca);
      }
    }
    portales.forEach((p, i) => {
      const s = 1 + Math.sin(t * 3 + i) * 0.08;
      p.anillo.scale.set(s, s, 1);
      p.anillo.material.opacity = 0.45 + Math.sin(t * 3 + i) * 0.25;
    });
    for (const d of desapareciendo.slice()) {
      d.vida -= dt;
      d.g.scale.setScalar(Math.max(0.01, d.vida / 0.7));
      if (d.vida <= 0) { escena.remove(d.g); desapareciendo.splice(desapareciendo.indexOf(d), 1); }
    }
    if (fuegos) {
      proxFuego -= dt;
      if (proxFuego <= 0) {
        proxFuego = 0.6;
        const colores = [0xff595e, 0xffca3a, 0x8ac926, 0x4cc9f0, 0xff99c8, 0xc77dff];
        estallido(new THREE.Vector3(azar(-8, 8), azar(9, 14), azar(-8, 4)), colores[Math.floor(Math.random() * colores.length)]);
        try { Sonido.tono(azar(150, 260), 0.25, 'sawtooth', 0.04, 0, 60); } catch (e) { /* sin audio */ }
      }
    }
    actualizarLobos(dt, t);
    actualizarRegalos(dt, t);
    actualizarCamion(dt);
    if (fuego) {
      const f = 1 + Math.sin(t * 17) * 0.08 + Math.sin(t * 7.3) * 0.06;
      fuego.l1.scale.set(1, f, 1); fuego.l2.scale.set(1, 2 - f, 1);
      fuego.luz.intensity = 20 + Math.sin(t * 13) * 3 + Math.sin(t * 29) * 2;
    }
    for (const e of estallidos.slice()) {
      e.vida -= dt;
      const a = e.p.geometry.attributes.position;
      e.vel.forEach((v, i) => { v.y -= 4 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); });
      a.needsUpdate = true;
      e.p.material.opacity = Math.max(0, e.vida);
      if (e.vida <= 0) { escena.remove(e.p); estallidos.splice(estallidos.indexOf(e), 1); }
    }

    // Cabañas que quedan entre la cámara y el jugador se vuelven transparentes
    if (modo === 'jugando') {
      const p = operador.position, c = camara.position;
      const sx = c.x - p.x, sz = c.z - p.z, largo2 = sx * sx + sz * sz;
      cabanas.forEach((cb) => {
        const k = limitar(((cb.x - p.x) * sx + (cb.z - p.z) * sz) / largo2, 0, 1);
        const dist = Math.hypot(p.x + sx * k - cb.x, p.z + sz * k - cb.z);
        const tapa = k > 0.05 && dist < cb.radio + 0.6;
        cb.opacidad += ((tapa ? 0.15 : 1) - cb.opacidad) * Math.min(1, dt * 8);
        const transparente = cb.opacidad < 0.985;
        if (transparente !== cb.transparente) {
          cb.transparente = transparente;
          cb.mats.forEach((m) => { m.transparent = transparente; m.depthWrite = !transparente; m.needsUpdate = true; });
          if (!transparente) cb.opacidad = 1;
        }
        if (transparente) cb.mats.forEach((m) => { m.opacity = cb.opacidad; });
      });
    }

    // Los carteles se desvanecen si la cámara pasa muy cerca
    carteles.forEach((c) => { c.material.opacity = limitar((camara.position.distanceTo(c.position) - 5) / 5, 0, 1); });

    // Cámara
    if (modo === 'cine') {
      Cine.actualizar(dt);
    } else if (modo === 'jugando') {
      if (conduciendo) {
        const cp = camion.grupo.position, r = camion.grupo.rotation.y, cx = Math.sin(r), cz = Math.cos(r);
        const dist = Math.max(4, distanciaLibre(cp, -cx, -cz, 9 * zoomVista));
        camObjetivo.set(cp.x - cx * dist, cp.y + 4.3 * zoomVista, cp.z - cz * dist);
        if (saltarCamara) { camara.position.copy(camObjetivo); saltarCamara = false; }
        else camara.position.lerp(camObjetivo, 1 - Math.exp(-dt * 5));
        camara.lookAt(cp.x + cx * 4, cp.y + 1.2, cp.z + cz * 4);
      } else {
      const p = operador.position, v = vista().id;
      const fx = Math.sin(rumbo), fz = Math.cos(rumbo);
      const mirar = new THREE.Vector3(p.x, p.y + 0.8, p.z);
      let suave = 4;
      operador.visible = v !== 'primera';
      if (v === 'primera') {
        camObjetivo.set(p.x + fx * 0.2, p.y + 1.02, p.z + fz * 0.2);
        mirar.set(p.x + fx * 6, p.y + 0.6, p.z + fz * 6);
        suave = 18;
      } else if (v === 'segunda') {
        const dist = distanciaLibre(p, fx, fz, 3.3 * zoomVista);
        camObjetivo.set(p.x + fx * dist, p.y + 1.5, p.z + fz * dist);
        mirar.set(p.x, p.y + 0.85, p.z);
        suave = 6;
      } else if (v === 'tercera') {
        const maxima = 4.4 * zoomVista;
        const dist = distanciaLibre(p, -fx, -fz, maxima);
        const cerca = 1 - dist / maxima; // 0 = lejos, 1 = muy cerca (hay un árbol detrás)
        camObjetivo.set(p.x - fx * dist, p.y + 2.3 * zoomVista + cerca * 0.8, p.z - fz * dist);
        // lejos mira un poco adelante del operador; cerca, mira al operador para no perderlo de vista
        mirar.set(p.x + fx * 1.5 * (1 - cerca), p.y + 1 - cerca * 0.4, p.z + fz * 1.5 * (1 - cerca));
        suave = 6;
      } else if (v === 'alejada') {
        camObjetivo.set(p.x, p.y + 15 * zoomVista, p.z + 13 * zoomVista);
      } else {
        camObjetivo.set(p.x, p.y + 6.2 * zoomVista, p.z + 7.6 * zoomVista);
      }
      if (saltarCamara) { camara.position.copy(camObjetivo); saltarCamara = false; }
      else camara.position.lerp(camObjetivo, 1 - Math.exp(-dt * suave));
      camara.lookAt(mirar);
      }
      if (sacudida > 0.001) {
        camara.position.x += azar(-1, 1) * sacudida;
        camara.position.y += azar(-1, 1) * sacudida;
        sacudida *= Math.max(0, 1 - dt * 6);
      }
    } else if (modo !== 'menu') {
      camara.lookAt(operador.position.x, operador.position.y + 0.8, operador.position.z);
    } else {
      anguloMenu += dt * 0.07;
      camara.position.set(Math.cos(anguloMenu) * 21, 8.5, Math.sin(anguloMenu) * 21);
      camara.lookAt(0, 2.2, 0);
    }
    const foco = modo === 'jugando' ? operador.position : new THREE.Vector3(0, 0, 0);
    const fijo = sombraEstable(foco);
    luna.position.copy(fijo).add(DIR_LUNA);
    luna.target.position.copy(fijo);
    actualizarNieve(dt, camara.position);
  }
  cielo.position.copy(camara.position);
  composer.render();
  requestAnimationFrame(ciclo);
}

// =================== INICIO ===================
async function iniciar() {
  try { await document.fonts.ready; } catch (e) { /* sigue */ }
  await Promise.all(Object.entries(MODELOS).map(async ([k, ruta]) => {
    recursos[k] = await cargador.loadAsync(new URL(`../assets/${ruta}.glb`, import.meta.url).href);
  }));
  construirMundo();
  $('iconoRegalo').src = iconoModelo('regaloA');
  iconoLlaveURL = iconoObjeto(crearLlave(), { dir: [0.15, 0.35, 1.6] });
  $('nivelLlave').src = iconoLlaveURL;
  $('resLlaveImg').src = iconoLlaveURL;
  $('resCamionImg').src = iconoObjeto(crearCamion().grupo, { tam: 112, ancho: 224, dir: [1.25, 0.32, 0.12] });
  actualizarLlavesHUD();
  if (Progreso.datos.completo) santaEnLaPlaza();
  window.__demo = { operador, lobos, camion, hielo, camara, tormenta, mision, nivel: () => nivelActual, estado: () => ({ modo, recogidos }) }; // para pruebas
  modo = 'menu';
  $('carga').classList.add('oculto');
  $('menu').classList.remove('oculto');
}

function comenzar(nivel) {
  if (modo !== 'menu') return;
  try { Sonido.iniciar(); } catch (e) { /* sin audio */ }
  $('menu').classList.add('oculto');
  volverA = 'mundo';
  const directo = typeof nivel === 'number';
  if (directo) Progreso.datos.nodoMundo = `n${nivel}`;
  modo = 'transicion';
  if (!directo && (!Progreso.datos.introVista || verHistoria)) {
    verHistoria = false;
    fundido(() => iniciarIntro(() => { modo = 'transicion'; fundido(() => crearNivel('mundo')); }));
    return;
  }
  fundido(() => crearNivel(directo ? nivel : 'mundo'));
}
let verHistoria = false;
$('btnJugar').addEventListener('click', () => comenzar());
$('btnHistoria').addEventListener('click', () => { verHistoria = true; comenzar(); });
$('btnNiveles').addEventListener('click', () => {
  $('listaNiveles').innerHTML = NIVELES.map((n, i) => {
    const e = Progreso.estrellas(n.id);
    return `<button class="tarjeta-nivel" data-i="${i}"><span class="num">${i + 1}</span><span class="txt"><b>${n.nombre}</b><small>${n.mecanica} · Estrellas ${e}/3</small></span></button>`;
  }).join('');
  $('selectorNiveles').classList.remove('oculto');
});
$('listaNiveles').addEventListener('click', (e) => {
  const b = e.target.closest('.tarjeta-nivel');
  if (!b) return;
  $('selectorNiveles').classList.add('oculto');
  comenzar(Number(b.dataset.i));
});
$('btnCerrarNiveles').addEventListener('click', () => $('selectorNiveles').classList.add('oculto'));
$('btnIntroSalir').addEventListener('click', () => { if (modo === 'nivel') volverAlMapa(); });
$('btnMundo').addEventListener('click', (e) => { e.stopPropagation(); irAlMundo(); });
$('btnCamion').addEventListener('click', (e) => { e.stopPropagation(); if (conduciendo) bajarCamion(); else subirCamion(); });
$('btnAyuda').addEventListener('click', () => $('ayuda').classList.remove('oculto'));
$('btnVista').addEventListener('click', (e) => { e.stopPropagation(); if (modo === 'jugando') cambiarVista(1); });
$('nombreVista').textContent = VISTAS[0].nombre;
$('btnCerrarAyuda').addEventListener('click', () => $('ayuda').classList.add('oculto'));
$('btnSonido').addEventListener('click', (e) => { e.stopPropagation(); try { Sonido.iniciar(); Sonido.alternar(); } catch (err) { /* sin audio */ } });
try { Sonido.aplicarSilencio(); } catch (e) { /* sin audio */ }

requestAnimationFrame(ciclo);
iniciar().catch((err) => {
  console.error(err);
  $('textoCarga').textContent = 'No se pudo cargar el juego. Revisa tu conexión y recarga la página.';
});

// =================== NIVEL 1: MISIÓN DEL PUEBLO ===================
// Encuentra la llave escondida antes de la tormenta y corre a tu cabaña
// sin que te alcancen los lobos ni el frío. Abre el Taller de Juguetes.
const DURACION_MISION = 150;
const ESCONDITES = [
  { x: -12, z: -7.5, pista: 'en medio del lago congelado. ¡No te quedes quieto sobre el hielo!' },
  { x: 13, z: -16, pista: 'en el camino del sur, cerca de las obras' },
  { x: 18.5, z: 10, pista: 'en el camino del este' },
  { x: -20, z: -12, pista: 'al oeste, a la orilla del bosque' },
  { x: 9, z: 18.5, pista: 'en el camino del sur, pasando la plaza' },
];
const mision = { activa: false, tieneLlave: false, vidas: 3, tiempo: 0, pistaDada: false, escondite: null, llave: null, y0: 0 };
let resultadoPueblo = false;
const CORAZON_SVG = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>';

function dibujarVidasPueblo() {
  $('vidasPueblo').innerHTML = [0, 1, 2].map((i) => `<span class="${i < mision.vidas ? '' : 'apagado'}">${CORAZON_SVG}</span>`).join('');
}

function iniciarMision() {
  mision.activa = true;
  mision.tieneLlave = false;
  mision.vidas = 3;
  mision.tiempo = 0;
  mision.pistaDada = false;
  mision.escondite = ESCONDITES[Math.floor(Math.random() * ESCONDITES.length)];
  if (!mision.llave) {
    mision.llave = new THREE.Group();
    const k = crearLlave();
    k.scale.setScalar(2.4);
    mision.llave.add(k, brillo(0xffd23f, 2.8));
    escena.add(mision.llave);
  }
  const e = mision.escondite;
  mision.y0 = alturaSuelo(e.x, e.z) + 1.0;
  mision.llave.position.set(e.x, mision.y0, e.z);
  mision.llave.visible = true;
  // todo empieza en calma
  if (tormenta.activa) terminarTormenta(true);
  Object.assign(tormenta, { cuenta: DURACION_MISION, aviso30: false, fuerza: 0, frio: 100, desmayado: false });
  $('frio').style.opacity = '0';
  operador.position.set(-11, alturaSuelo(-11, 8.5), 8.5);
  objetivo = null; vel.set(0, 0, 0);
  saltarCamara = true;
  lobos.forEach((l) => { l.grupo.position.set(l.casa.x, alturaSuelo(l.casa.x, l.casa.z), l.casa.z); l.estado = 'pasear'; l.timer = 0; });
  guiaTimer = 0;
  dibujarVidasPueblo();
  $('vidasPueblo').classList.remove('oculto');
  Radio.mostrar('Nivel 1 · El Gruñón escondió la llave del Taller en el pueblo. Encuéntrala antes de que llegue la tormenta y corre a tu cabaña. ¡Cuidado con los lobos!', 8000);
}

function salirDeMision() {
  mision.activa = false;
  if (mision.llave) mision.llave.visible = false;
  if (tormenta.activa) terminarTormenta(true);
  Object.assign(tormenta, { cuenta: DURACION_MISION, fuerza: 0, frio: 100, desmayado: false });
  $('frio').style.opacity = '0';
  $('vidasPueblo').classList.add('oculto');
  $('alertaLobo').classList.add('oculto');
}

function tomarLlavePueblo() {
  mision.tieneLlave = true;
  mision.llave.visible = false;
  estallido(mision.llave.position.clone(), 0xffd23f);
  sonar('llave');
  if (acciones['pick-up']) { animar('pick-up', 0.1); setTimeout(() => animar('idle'), 700); }
  if (!tormenta.activa) iniciarTormenta();
  tormenta.duracion = 999;             // la tormenta no para hasta que llegues
  const p = operador.position;
  lobos.forEach((l) => {
    if (Math.hypot(l.grupo.position.x - p.x, l.grupo.position.z - p.z) < 24) { l.estado = 'alerta'; l.timer = 0.4; }
  });
  sonar('aullido');
  guiaTimer = 0;
  Radio.mostrar('¡Tienes la llave! Pero se desató la tormenta y los lobos te olieron. ¡Corre a tu cabaña antes de congelarte! (Shift para correr)', 6500);
}

function actualizarMision(dt, t) {
  if (!mision.activa || !mision.llave) return;
  const k = mision.llave;
  if (k.visible) {
    k.children[0].rotation.y += dt * 1.6;
    k.position.y = mision.y0 + Math.sin(t * 2.4) * 0.18;
  }
  if (modo !== 'jugando') return;
  mision.tiempo += dt;
  if (!mision.tieneLlave && !mision.pistaDada && mision.tiempo > 50) {
    mision.pistaDada = true;
    Radio.mostrar(`Pimiento por radio: creo que vi brillar algo ${mision.escondite.pista}`, 6500);
  }
  const p = operador.position;
  if (!mision.tieneLlave && hielo.estado === 'normal' && Math.hypot(k.position.x - p.x, k.position.z - p.z) < 1.4) tomarLlavePueblo();
  const desde = conduciendo ? camion.grupo.position : p;
  const enPuerta = Math.hypot(CASA.x - desde.x, CASA.z - desde.z) < (conduciendo ? 3.6 : 2.0);
  if (enPuerta && mision.tieneLlave) {
    if (conduciendo) bajarCamion();
    ganarMision();
  } else if (enPuerta && tormenta.activa) {
    if (conduciendo) bajarCamion();
    dormirEnMision();
  }
}

// Sin la llave y con tormenta: entras a tu cabaña, duermes y al despertar ya pasó todo
const CALMA_TRAS_DORMIR = 100;
function dormirEnMision() {
  modo = 'transicion';
  objetivo = null; vel.set(0, 0, 0);
  sonar('puerta');
  operador.visible = false;
  ctx.dormir(() => {
    tormenta.cuenta = CALMA_TRAS_DORMIR;
    lobos.forEach((l) => { l.grupo.position.set(l.casa.x, alturaSuelo(l.casa.x, l.casa.z), l.casa.z); l.estado = 'pasear'; l.timer = 0; });
    operador.position.set(CASA.x + 1.2, alturaSuelo(CASA.x + 1.2, CASA.z + 1.4), CASA.z + 1.4);
    operador.visible = vista().id !== 'primera';
    guiaTimer = 0;
    modo = 'jugando';
    setTimeout(() => { if (mision.activa) Radio.mostrar(`Despertaste descansado y la tormenta ya pasó. Sigue buscando la llave: la próxima tormenta llega en ${formatoTiempo(CALMA_TRAS_DORMIR)}.`, 6000); }, 5200);
  });
}

function ganarMision() {
  const estrellas = 1 + (mision.vidas === 3 ? 1 : 0) + (tormenta.frio > 50 ? 1 : 0);
  const yaTenia = Progreso.tieneLlave('pueblo');
  Progreso.registrar('pueblo', estrellas);
  Progreso.registrarLlave('pueblo');
  const frio = Math.round(tormenta.frio);
  salirDeMision();
  sonar('victoria');
  ZONAS.forEach((z) => actualizarZona(z, false));
  mostrarResultadoPueblo({ gano: true, estrellas, yaTenia, mensaje: `Llegaste a tu cabaña con ${mision.vidas} de 3 vidas y ${frio}% de calor.` });
}

function perderMision(mensaje) {
  salirDeMision();
  sonar('error');
  mostrarResultadoPueblo({ gano: false, estrellas: 0, mensaje });
}

function mostrarResultadoPueblo(res) {
  modo = 'pausa';
  resultadoPueblo = true;
  objetivo = null; vel.set(0, 0, 0);
  $('avisoZona').classList.add('oculto');
  zonaCerca = null;
  $('resTitulo').textContent = res.gano ? '¡Nivel superado!' : 'Inténtalo otra vez';
  $('resNivel').textContent = 'Nivel 1 · Pueblo Nevado';
  $('resEstrellas').innerHTML = [0, 1, 2].map((i) => ESTRELLA_SVG.replace('CLASE', res.gano && i < res.estrellas ? 'llena' : '').replace('RETRASO', (0.3 + i * 0.25).toFixed(2))).join('');
  $('resMensaje').textContent = res.mensaje || '';
  $('resLlave').classList.toggle('no', !Progreso.tieneLlave('pueblo'));
  $('resLlaveTexto').textContent = res.gano
    ? (res.yaTenia ? 'Ya tenías la llave del pueblo.' : '¡Llave encontrada! Se abrió el camino al Taller de Juguetes.')
    : 'Pista: la llave brilla en la oscuridad. Búscala lejos de tu cabaña y no te quedes sin calor.';
  $('resCamion').classList.toggle('oculto', !res.gano);
  const img = $('resCamionImg');
  img.replaceWith(img.cloneNode());
  if (res.gano) { sonar('bocina'); setTimeout(() => sonar('paquete'), 1400); }
  $('resultado').classList.remove('oculto');
}

// =================== CINEMÁTICA DE INICIO ===================
// Se cuenta la historia dentro del mismo pueblo, con cámara de cine.
const SANTA_CINE = { x: -2.0, z: -5.0 };
const ESCAPE_CINE = { x: -34, z: 6 };        // camino a la fortaleza (oeste)
function iniciarIntro(alTerminar) {
  modo = 'cine';
  $('hud').classList.add('oculto');
  $('radio').classList.remove('visible');
  operador.visible = false;
  const santa = crearSanta();
  santa.scale.setScalar(1.15);
  santa.position.set(SANTA_CINE.x, alturaSuelo(SANTA_CINE.x, SANTA_CINE.z), SANTA_CINE.z);
  santa.rotation.y = 0.5;
  const grunon = crearGrunon();
  grunon.scale.setScalar(1.1);
  grunon.visible = false;
  escena.add(santa, grunon);
  const humo = brillo(0x9d4edd, 3.5);
  humo.material.opacity = 0;
  escena.add(humo);
  const trineo = new THREE.Vector3(-3.5, alturaSuelo(-3.5, -6.5) + 1, -6.5);
  const p = new THREE.Vector3();
  const mirarA = (x, y, z) => camara.lookAt(x, y, z);
  const camionVisible = camion ? camion.grupo.visible : false;
  if (camion) camion.grupo.visible = false;
  const quitar = () => { escena.remove(santa, grunon, humo); if (camion) camion.grupo.visible = camionVisible; };

  Cine.reproducir([
    { // 1. Nochebuena: Papá Noel junto a su trineo
      texto: 'Es Nochebuena en el Polo Norte. Los regalos están listos y Papá Noel prepara su trineo para el gran viaje.',
      inicio: () => musica('mapa'),
      actualizar: (dt, k, t) => {
        const a = 0.9 + k * 0.9;
        camara.position.set(trineo.x + Math.sin(a) * 7.5, trineo.y + 2.6 - k * 0.6, trineo.z + Math.cos(a) * 7.5);
        mirarA(trineo.x + 1, trineo.y, trineo.z + 0.8);
        santa.position.y = alturaSuelo(SANTA_CINE.x, SANTA_CINE.z) + Math.abs(Math.sin(t * 3)) * 0.06;
        santa.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.4;
      },
    },
    { // 2. Llega el Gruñón y se lo lleva
      texto: 'Pero el Gruñón, un viejo duende al que de niño nunca le llegó su regalo, salió de la oscuridad... ¡y se llevó a Papá Noel a su fortaleza helada!',
      duracion: 9,
      inicio: () => {
        musica('fortaleza');
        grunon.visible = true;
        grunon.position.set(-8.5, alturaSuelo(-8.5, -2.5), -2.5);
        humo.position.set(-8.5, grunon.position.y + 1.2, -2.5);
        humo.material.opacity = 1;
        estallido(new THREE.Vector3(-8.5, grunon.position.y + 1.2, -2.5), 0x9d4edd);
        destello('rgba(120,40,180,0.45)');
        sonar('jefe'); setTimeout(() => sonar('risa'), 600);
      },
      actualizar: (dt, k, t) => {
        humo.material.opacity = Math.max(0, humo.material.opacity - dt * 0.8);
        const a = Cine.facil(Math.min(1, k / 0.38));            // camina hasta Papá Noel
        const b = Cine.facil(limitar((k - 0.45) / 0.55, 0, 1)); // se lo lleva volando
        const gx = -8.5 + (SANTA_CINE.x - 0.4 + 8.5) * a, gz = -2.5 + (SANTA_CINE.z + 1.5 + 2.5) * a;
        p.set(gx + (ESCAPE_CINE.x - gx) * b, 0, gz + (ESCAPE_CINE.z - gz) * b);
        const alto = Math.sin(b * Math.PI) * 6 + b * 3;
        grunon.position.set(p.x, alturaSuelo(p.x, p.z) + alto, p.z);
        grunon.rotation.y = b > 0 ? Math.atan2(ESCAPE_CINE.x - gx, ESCAPE_CINE.z - gz) : Math.atan2(SANTA_CINE.x - gx, SANTA_CINE.z - gz);
        if (b > 0) {
          santa.position.set(p.x + 0.8, grunon.position.y + 0.3, p.z);
          santa.rotation.z = Math.sin(t * 9) * 0.25;
          if (!humo.userData.sono) { humo.userData.sono = true; sonar('risa'); destello('rgba(120,40,180,0.35)'); }
        }
        const foco = b > 0 ? grunon.position : santa.position;
        camara.position.set(4 - b, 2.6 + b * 5, -7.2);
        mirarA(foco.x, foco.y + 1, foco.z);
      },
    },
    { // 3. Candados en los caminos
      texto: 'Para que nadie lo siga, cerró los caminos con candados mágicos y escondió las llaves por todo el Polo Norte.',
      inicio: () => { santa.visible = false; grunon.visible = false; musica('mapa'); },
      actualizar: (dt, k) => {
        const a = -0.6 + k * 1.6;
        camara.position.set(Math.sin(a) * 30, 20 - k * 4, Math.cos(a) * 30);
        mirarA(0, 0, 0);
      },
    },
    { // 4. Entra el operador
      texto: 'Tú eres el operador del taller. Encuentra las llaves, cruza las islas... ¡y salva la Navidad!',
      inicio: () => {
        operador.position.set(-11, alturaSuelo(-11, 8.5), 8.5);
        rumbo = 0.6;
        operador.rotation.y = 0.6;
        operador.visible = true;
        animar('emote-yes', 0.2);
        setTimeout(() => animar('idle', 0.3), 1600);
      },
      actualizar: (dt, k) => {
        const e = Cine.facil(k);
        const o = operador.position;
        const cx = o.x + 4.2 + (1 - e) * 5, cz = o.z + 1.2 + (1 - e) * 2;
        camara.position.set(cx, Math.max(o.y + 1.7 + (1 - e) * 5, alturaSuelo(cx, cz) + 1.2), cz);
        mirarA(o.x, o.y + 1.1, o.z);
      },
    },
  ], () => {
    quitar();
    Progreso.datos.introVista = true;
    Progreso.guardar();
    alTerminar?.();
  });
}
