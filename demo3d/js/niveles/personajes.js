// Personajes de la historia hechos con piezas: Papá Noel y el Gruñón.
// Los dos miden lo mismo que antes (unos 2.3 de alto) y tienen el origen a sus pies.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });

function armador(g) {
  return (geo, material, x, y, z, rx = 0, ry = 0, rz = 0, padre = g) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    padre.add(m);
    return m;
  };
}

// ---------------- Papá Noel ----------------
export function crearSanta() {
  const g = new THREE.Group();
  const add = armador(g);
  const rojo = mat(0xc8102e, { roughness: 0.65 });
  const rojoOscuro = mat(0x9b0d22);
  const piel = mat(0xf6c9a0, { roughness: 0.6 });
  const pelo = mat(0xf8f9fa, { roughness: 0.95, flatShading: true });
  const negro = mat(0x1b1b1b, { roughness: 0.45 });
  const oro = mat(0xffc83d, { metalness: 0.7, roughness: 0.3 });

  // botas con borde de piel
  [-0.2, 0.2].forEach((x) => {
    add(new RoundedBoxGeometry(0.26, 0.22, 0.4, 2, 0.08), negro, x, 0.11, 0.05);
    add(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 12), rojoOscuro, x, 0.36, 0);
    add(new THREE.TorusGeometry(0.13, 0.05, 8, 16), pelo, x, 0.26, 0, Math.PI / 2);
  });
  // barriga y chaqueta
  const barriga = add(new THREE.SphereGeometry(0.56, 22, 18), rojo, 0, 0.92, 0);
  barriga.scale.set(1, 1.05, 0.92);
  add(new THREE.TorusGeometry(0.5, 0.09, 10, 28), pelo, 0, 0.5, 0, Math.PI / 2);   // borde de piel abajo
  add(new RoundedBoxGeometry(0.14, 0.42, 0.08, 2, 0.04), pelo, 0, 0.62, 0.5, 0.25);  // franja de piel al frente
  add(new THREE.TorusGeometry(0.53, 0.06, 8, 28), negro, 0, 0.82, 0, Math.PI / 2);  // cinturón
  add(new RoundedBoxGeometry(0.24, 0.18, 0.06, 2, 0.02), oro, 0, 0.82, 0.53);
  add(new RoundedBoxGeometry(0.13, 0.08, 0.07, 2, 0.02), negro, 0, 0.82, 0.54);
  // hombros y brazos con guantes
  [-1, 1].forEach((s) => {
    add(new THREE.SphereGeometry(0.2, 12, 10), rojo, s * 0.44, 1.28, 0);
    add(new THREE.CapsuleGeometry(0.13, 0.42, 4, 10), rojo, s * 0.6, 1.04, 0.06, 0.2, 0, s * 0.35);
    add(new THREE.TorusGeometry(0.13, 0.05, 8, 14), pelo, s * 0.7, 0.82, 0.12, Math.PI / 2 - 0.2, 0, s * 0.35);
    add(new THREE.SphereGeometry(0.12, 10, 8), negro, s * 0.73, 0.73, 0.14);
  });
  // cabeza
  const cara = new THREE.Group();
  cara.position.set(0, 1.62, 0.02);
  g.add(cara);
  const addC = (geo, m, x, y, z, rx, ry, rz) => add(geo, m, x, y, z, rx, ry, rz, cara);
  addC(new THREE.SphereGeometry(0.31, 20, 16), piel, 0, 0, 0);
  // barba esponjosa: muchas bolitas
  const bolas = [[0, -0.26, 0.2, 0.2], [-0.17, -0.2, 0.17, 0.16], [0.17, -0.2, 0.17, 0.16], [-0.25, -0.05, 0.1, 0.13], [0.25, -0.05, 0.1, 0.13],
    [-0.1, -0.4, 0.17, 0.15], [0.1, -0.4, 0.17, 0.15], [0, -0.52, 0.13, 0.13], [-0.2, -0.33, 0.08, 0.13], [0.2, -0.33, 0.08, 0.13]];
  bolas.forEach(([x, y, z, r]) => addC(new THREE.IcosahedronGeometry(r * 1.3, 1), pelo, x * 1.25, y * 1.3 - 0.02, z + 0.06));
  // bigote
  [-1, 1].forEach((s) => addC(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8), pelo, s * 0.1, -0.07, 0.29, 0, 0, s * 1.25));
  // nariz, mejillas, ojos, cejas, lentes
  addC(new THREE.SphereGeometry(0.075, 12, 10), mat(0xe8836f), 0, 0.0, 0.32);
  [-1, 1].forEach((s) => {
    addC(new THREE.SphereGeometry(0.07, 10, 8), mat(0xf28b82), s * 0.17, -0.03, 0.25);
    addC(new THREE.SphereGeometry(0.04, 8, 6), negro, s * 0.11, 0.09, 0.28);
    addC(new THREE.SphereGeometry(0.012, 6, 4), mat(0xffffff), s * 0.11 + 0.012, 0.105, 0.315);
    addC(new THREE.CapsuleGeometry(0.025, 0.1, 4, 6), pelo, s * 0.12, 0.17, 0.27, 0, 0, Math.PI / 2 + s * 0.15);
    addC(new THREE.TorusGeometry(0.065, 0.012, 6, 16), oro, s * 0.11, 0.09, 0.3);
  });
  addC(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 4), oro, 0, 0.09, 0.31, 0, 0, Math.PI / 2);
  // gorro caído con pompón
  addC(new THREE.TorusGeometry(0.3, 0.075, 10, 24), pelo, 0, 0.2, -0.01, Math.PI / 2 - 0.12);
  const gorro = new THREE.Group();
  gorro.position.set(0, 0.24, -0.02);
  gorro.rotation.set(-0.25, 0, -0.35);
  cara.add(gorro);
  add(new THREE.ConeGeometry(0.29, 0.42, 18), rojo, 0, 0.2, 0, 0, 0, 0, gorro);
  const punta = add(new THREE.ConeGeometry(0.13, 0.32, 12), rojo, 0.12, 0.42, 0, 0, 0, -1.1, gorro);
  add(new THREE.IcosahedronGeometry(0.09, 1), pelo, 0.28, 0.46, 0, 0, 0, 0, gorro);
  punta.userData.gorro = true;
  g.userData.cara = cara;
  return g;
}

// ---------------- El Gruñón ----------------
// Un duende viejo de piel verde, barba larga y desordenada, orejas puntiagudas,
// gorro de dormir roto, abrigo remendado y bufanda deshilachada.
export function crearGrunon() {
  const g = new THREE.Group();
  const add = armador(g);
  const piel = mat(0x8db36a, { roughness: 0.7, flatShading: true });
  const pielOscura = mat(0x6e9150, { flatShading: true });
  const barba = mat(0xb9b8ad, { roughness: 0.95, flatShading: true });
  const abrigo = mat(0x4b3b63, { flatShading: true });
  const remiendo1 = mat(0x8a6a3c, { flatShading: true });
  const remiendo2 = mat(0x3d6b80, { flatShading: true });
  const pantalon = mat(0x3a3530);
  const zapato = mat(0x5a3d26, { flatShading: true });
  const gorroMat = mat(0x2f3e46, { flatShading: true });
  const bufanda1 = mat(0x9d2a2a, { flatShading: true });
  const bufanda2 = mat(0xd4a017, { flatShading: true });
  const negro = mat(0x14141c, { roughness: 0.5 });

  // piernas flacas y zapatos con la punta enroscada
  [-1, 1].forEach((s) => {
    add(new THREE.CapsuleGeometry(0.08, 0.36, 4, 8), pantalon, s * 0.17, 0.3, 0);
    add(new RoundedBoxGeometry(0.2, 0.14, 0.36, 2, 0.05), zapato, s * 0.17, 0.07, 0.08);
    add(new THREE.TorusGeometry(0.07, 0.03, 6, 10, Math.PI * 1.4), zapato, s * 0.17, 0.15, 0.3, 0, Math.PI / 2, 0);
  });
  // abrigo largo, un poco encorvado
  const cuerpo = new THREE.Group();
  cuerpo.position.set(0, 0.5, 0);
  cuerpo.rotation.x = 0.12;
  g.add(cuerpo);
  const addB = (geo, m, x, y, z, rx, ry, rz) => add(geo, m, x, y, z, rx, ry, rz, cuerpo);
  addB(new THREE.CylinderGeometry(0.32, 0.5, 1.05, 9), abrigo, 0, 0.5, 0);
  // borde del abrigo en picos (roto)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    addB(new THREE.ConeGeometry(0.1, 0.18, 4), abrigo, Math.sin(a) * 0.46, -0.06, Math.cos(a) * 0.46, Math.PI);
  }
  addB(new RoundedBoxGeometry(0.18, 0.16, 0.04, 1, 0.02), remiendo1, -0.2, 0.3, 0.43, -0.1, -0.35, 0.2);
  addB(new RoundedBoxGeometry(0.14, 0.14, 0.04, 1, 0.02), remiendo2, 0.22, 0.65, 0.33, -0.1, 0.4, -0.3);
  addB(new THREE.TorusGeometry(0.42, 0.035, 6, 20), remiendo1, 0, 0.35, 0, Math.PI / 2);      // cuerda de cinturón
  [0.75, 0.52].forEach((y) => addB(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), negro, 0.02, y, 0.38 - (y - 0.5) * 0.1, Math.PI / 2));
  // bufanda a rayas, con una punta larga colgando
  addB(new THREE.TorusGeometry(0.3, 0.08, 8, 18), bufanda1, 0, 0.98, 0, Math.PI / 2);
  addB(new THREE.TorusGeometry(0.3, 0.045, 8, 18), bufanda2, 0, 0.98, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) addB(new RoundedBoxGeometry(0.15, 0.13, 0.05, 1, 0.02), i % 2 ? bufanda2 : bufanda1, 0.3 + i * 0.03, 0.84 - i * 0.13, 0.28, 0.1, 0, 0.15);
  [-0.04, 0.02, 0.08].forEach((x) => addB(new THREE.BoxGeometry(0.02, 0.08, 0.02), bufanda1, 0.4 + x, 0.32, 0.29));
  // brazos largos con manos verdes y dedos huesudos
  const brazo = (s) => {
    const b = new THREE.Group();
    b.position.set(s * 0.38, 0.9, 0);
    b.rotation.z = s * 0.5;
    cuerpo.add(b);
    add(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8), abrigo, 0, -0.3, 0, 0, 0, 0, b);
    add(new THREE.ConeGeometry(0.14, 0.16, 6), abrigo, 0, -0.6, 0, Math.PI, 0, 0, b);
    add(new THREE.SphereGeometry(0.09, 10, 8), piel, 0, -0.72, 0.02, 0, 0, 0, b);
    for (let i = -1; i <= 1; i++) add(new THREE.ConeGeometry(0.025, 0.14, 5), pielOscura, i * 0.045, -0.83, 0.04, Math.PI, 0, 0, b);
    return b;
  };
  const brazoI = brazo(-1), brazoD = brazo(1);
  g.userData.brazoI = brazoI; g.userData.brazoD = brazoD;

  // cabeza
  const cara = new THREE.Group();
  cara.position.set(0, 1.78, 0.12);
  g.add(cara);
  const addC = (geo, m, x, y, z, rx, ry, rz) => add(geo, m, x, y, z, rx, ry, rz, cara);
  addC(new THREE.SphereGeometry(0.34, 16, 12), piel, 0, 0, 0).scale.set(0.95, 1.1, 0.95);
  // orejas largas y puntiagudas
  [-1, 1].forEach((s) => addC(new THREE.ConeGeometry(0.09, 0.42, 6), piel, s * 0.4, 0.06, -0.02, 0, 0, -s * 1.25));
  // nariz grande y torcida
  addC(new THREE.ConeGeometry(0.075, 0.3, 7), pielOscura, 0.02, -0.04, 0.42, Math.PI / 2 + 0.35, 0, 0.12);
  // ojos amarillos, pupilas y cejas pobladas y enojadas
  const cejas = [];
  [-1, 1].forEach((s) => {
    addC(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }), s * 0.13, 0.09, 0.28).scale.set(1.1, 0.7, 1);
    addC(new THREE.SphereGeometry(0.03, 8, 6), negro, s * 0.13, 0.09, 0.345);
    cejas.push(addC(new RoundedBoxGeometry(0.2, 0.06, 0.07, 1, 0.02), barba, s * 0.14, 0.2, 0.29, 0, 0, s * 0.45));
  });
  // boca: enojada (y una sonrisa escondida para el final)
  const enojo = addC(new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI), negro, 0, -0.2, 0.33, 0, 0, 0);
  const sonrisa = addC(new THREE.TorusGeometry(0.09, 0.02, 6, 12, Math.PI), negro, 0, -0.14, 0.33, 0, 0, Math.PI);
  sonrisa.visible = false;
  // barba larga, gris y desordenada (en picos)
  const picos = [[0, -0.45, 0.2, 0.13, 0.55, 0.05], [-0.15, -0.38, 0.17, 0.1, 0.42, -0.25], [0.15, -0.38, 0.17, 0.1, 0.42, 0.25],
    [-0.25, -0.24, 0.1, 0.08, 0.3, -0.45], [0.25, -0.24, 0.1, 0.08, 0.3, 0.45], [-0.07, -0.55, 0.16, 0.07, 0.36, -0.1], [0.08, -0.56, 0.15, 0.07, 0.38, 0.12]];
  picos.forEach(([x, y, z, r, h, rz]) => addC(new THREE.ConeGeometry(r * 1.2, h * 1.35, 5), barba, x * 1.1, y * 1.25 - 0.04, z + 0.2, Math.PI - 0.15, 0, rz));
  addC(new THREE.SphereGeometry(0.24, 8, 6), barba, 0, -0.26, 0.26).scale.set(1.25, 0.75, 0.8);
  [-1, 1].forEach((s) => addC(new THREE.CapsuleGeometry(0.04, 0.16, 4, 6), barba, s * 0.1, -0.13, 0.36, 0, 0, s * 1.1)); // bigote
  // gorro de dormir roto y caído hacia atrás, con un remiendo
  addC(new THREE.TorusGeometry(0.31, 0.05, 6, 16), gorroMat, 0, 0.22, -0.02, Math.PI / 2 - 0.15);
  const gorro = new THREE.Group();
  gorro.position.set(0, 0.26, -0.04);
  gorro.rotation.set(-0.5, 0, 0.25);
  cara.add(gorro);
  add(new THREE.ConeGeometry(0.3, 0.5, 8), gorroMat, 0, 0.22, 0, 0, 0, 0, gorro);
  add(new THREE.ConeGeometry(0.13, 0.5, 7), gorroMat, -0.05, 0.5, -0.2, -1.3, 0, 0, gorro);
  add(new RoundedBoxGeometry(0.13, 0.12, 0.03, 1, 0.01), remiendo1, 0.1, 0.18, 0.22, -0.4, 0.3, 0.2, gorro);

  g.userData.cara = cara;
  g.userData.cejas = cejas;
  // cara feliz o enojada
  g.userData.sonreir = (si) => {
    enojo.visible = !si;
    sonrisa.visible = si;
    cejas.forEach((c, i) => { c.rotation.z = (i ? 1 : -1) * (si ? -0.15 : 0.45); c.position.y = si ? 0.23 : 0.2; });
  };
  return g;
}

// Regalo pequeño (para el final)
export function crearRegalito(color = 0x2a9d8f, cinta = 0xffd23f) {
  const g = new THREE.Group();
  const add = armador(g);
  const c = mat(cinta, { metalness: 0.3, roughness: 0.4 });
  add(new RoundedBoxGeometry(0.5, 0.42, 0.5, 2, 0.04), mat(color), 0, 0.21, 0);
  add(new THREE.BoxGeometry(0.52, 0.43, 0.08), c, 0, 0.21, 0);
  add(new THREE.BoxGeometry(0.08, 0.43, 0.52), c, 0, 0.21, 0);
  [-1, 1].forEach((s) => add(new THREE.TorusGeometry(0.08, 0.025, 6, 12), c, s * 0.08, 0.47, 0, 0, 0, s * 0.6));
  return g;
}
