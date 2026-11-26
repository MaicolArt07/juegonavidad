# juegonavidad — Operación Nochebuena 🎄

Juego navideño para el navegador, hecho con **JavaScript, HTML, CSS** y la librería **[Phaser 3](https://phaser.io/)**.

Eres el **operador del taller del Polo Norte**. El Gruñón secuestró a Papá Noel y cerró los caminos con candados. Recorre el mapa, supera cada zona, encuentra las **llaves escondidas** y ¡salva la Navidad!

## Cómo jugar

1. Descarga o clona el repositorio.
2. Abre `index.html` con doble clic. Necesita internet para cargar Phaser y las fuentes.

### Controles

| Acción | Teclado | Mouse / toque |
|---|---|---|
| Caminar por el mapa | Flechas o WASD | Clic donde quieras ir |
| Entrar a una zona | ENTER | Clic en el edificio |
| Saltar / lanzar | Espacio o ↑ | Clic |
| Salir del agua helada | Alternar ← → rápido | Tocar izquierda y derecha |
| Volver al mapa | ESC | — |

## Zonas

| Zona | Minijuego | Llave escondida |
|---|---|---|
| Taller de Juguetes | Presiona la letra de cada regalo para enviarlo a su saco | En un objeto de la pared (teclas 1-4) |
| Bosque Helado | Corre y salta obstáculos | Flota en el aire durante la carrera |
| Árbol Gigante | Escala las ramas hasta la estrella | En una rama oculta tras las hojas |
| Fortaleza del Gruñón | Jefe final: lanza bolas de nieve | El Gruñón la suelta al perder |

## Peligros del mapa

- **Oscuridad:** las zonas sin explorar están oscuras y se iluminan mientras caminas.
- **Lago congelado:** si te quedas quieto sobre el hielo, se rompe.
- **Lobos:** si te ven, te persiguen. Corre a una zona segura: fogatas, cabañas, entradas o el Centro DeltaX.
- **Regalos perdidos:** hay 10 escondidos por el mapa.

Al ganar cada misión, el camión **DeltaX** llega a recoger tu progreso.

## Estructura

```
index.html            Página del juego
css/estilos.css       Estilos (mensajes de radio, botón de sonido)
js/progreso.js        Lista de zonas y guardado del progreso
js/sonido.js          Música y efectos (Web Audio)
js/utilidades.js      Funciones compartidas (HUD, botones, camión DeltaX)
js/main.js            Configuración de Phaser
js/scenes/            Una escena por pantalla o nivel
```

Todos los dibujos se generan con código en `js/scenes/Boot.js` y todos los sonidos en `js/sonido.js`, así que el juego no usa imágenes ni audios externos.
