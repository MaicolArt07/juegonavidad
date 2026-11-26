// Configuración principal de Phaser
const config = {
  type: Phaser.AUTO,
  parent: 'juego',
  width: 960,
  height: 540,
  backgroundColor: '#030616',
  audio: { noAudio: true }, // el sonido lo hace js/sonido.js
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false }, // pon debug: true para ver las cajas de colisión
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    BootScene, MenuScene, HistoriaScene, MapaScene,
    TallerScene, BosqueScene, ArbolScene, FortalezaScene,
    ResultadoScene, FinalScene,
  ],
};

Progreso.cargar();

document.getElementById('btnSonido').addEventListener('click', (e) => {
  e.stopPropagation();
  Sonido.iniciar();
  Sonido.alternar();
});
Sonido.aplicarSilencio();

// Espera a que carguen las fuentes para que los textos se vean bien
let juegoIniciado = false;
function iniciarJuego() {
  if (juegoIniciado) return;
  juegoIniciado = true;
  window.juego = new Phaser.Game(config);
}
if (document.fonts && document.fonts.load) {
  Promise.all([
    document.fonts.load('20px "Russo One"'),
    document.fonts.load('bold 40px "Mountains of Christmas"'),
  ]).then(iniciarJuego, iniciarJuego);
  setTimeout(iniciarJuego, 3000); // por si no hay internet para las fuentes
} else {
  iniciarJuego();
}
