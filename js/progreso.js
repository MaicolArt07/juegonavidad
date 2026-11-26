// Zonas del mapa. Cada una tiene su edificio, su entrada y la puerta (con candado)
// que la separa de la zona anterior. Para agregar un nivel: crea su escena en
// js/scenes/, agrégala aquí, en main.js y en index.html.
const NIVELES = [
  {
    id: 'taller', nombre: 'Taller de Juguetes', mecanica: 'Ordenar regalos por color',
    escena: 'Taller', textura: 'z_taller', x: 230, y: 640, entrada: [250, 672],
    pista: 'Pista: algún objeto de la pared del taller esconde algo. ¡Haz click en ellos!',
  },
  {
    id: 'bosque', nombre: 'Bosque Helado', mecanica: 'Correr, saltar y esquivar',
    escena: 'Bosque', textura: 'z_bosque', x: 880, y: 380, entrada: [880, 412], puerta: 620,
    pista: 'Pista: la llave flota en el aire en algún momento de la carrera. ¡Salta para tomarla!',
  },
  {
    id: 'arbol', nombre: 'Árbol Gigante', mecanica: 'Escalar',
    escena: 'Arbol', textura: 'z_arbol', x: 1270, y: 640, entrada: [1290, 672], puerta: 1120,
    pista: 'Pista: a media altura hay una rama escondida detrás de las hojas.',
  },
  {
    id: 'fortaleza', nombre: 'Fortaleza del Gruñón', mecanica: 'Jefe final',
    escena: 'Fortaleza', textura: 'z_fortaleza', x: 1820, y: 330, entrada: [1820, 362], puerta: 1600,
    pista: 'Pista: el Gruñón tiene la llave de la jaula. ¡Derrótalo!',
  },
];

// 5 detrás de árboles + 1 en medio del lago + 4 perdidos en el bosque oscuro
const TOTAL_REGALOS = 10;

// Todo lo que se guarda en el navegador (localStorage)
const Progreso = {
  clave: 'operacionNochebuena_v1',
  datos: null,

  base() {
    return {
      estrellas: {}, llaves: {}, regalos: [], puertasVistas: [], explorado: [],
      historiaVista: false, completo: false, silencio: false,
    };
  },

  cargar() {
    this.datos = this.base();
    try {
      const guardado = JSON.parse(localStorage.getItem(this.clave));
      if (guardado) Object.assign(this.datos, guardado);
    } catch (e) { /* sin almacenamiento: se juega igual */ }
  },

  guardar() {
    try { localStorage.setItem(this.clave, JSON.stringify(this.datos)); } catch (e) { }
  },

  estrellas(id) { return this.datos.estrellas[id] || 0; },

  registrar(id, cantidad) {
    if (cantidad > this.estrellas(id)) {
      this.datos.estrellas[id] = cantidad;
      this.guardar();
    }
  },

  tieneLlave(id) { return !!this.datos.llaves[id]; },

  registrarLlave(id) {
    this.datos.llaves[id] = true;
    this.guardar();
  },

  // Una zona se abre con la llave de la zona anterior
  desbloqueado(indice) {
    if (indice <= 0) return true;
    if (indice >= NIVELES.length) return false;
    return this.tieneLlave(NIVELES[indice - 1].id);
  },

  totalEstrellas() { return NIVELES.reduce((s, n) => s + this.estrellas(n.id), 0); },

  reiniciar() {
    const silencio = this.datos.silencio;
    this.datos = this.base();
    this.datos.silencio = silencio;
    this.guardar();
  },
};
