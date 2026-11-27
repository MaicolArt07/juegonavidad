# juegonavidad — Operación Nochebuena

Juego navideño en **3D** para el navegador, hecho con **JavaScript, HTML, CSS** y **[Three.js](https://threejs.org/)**.

Eres el **operador del taller del Polo Norte**. El Gruñón secuestró a Papá Noel. Recorre el pueblo nevado, recupera los regalos perdidos, esquiva a los lobos del bosque y cuidado con el lago congelado.

**Jugar en línea:** https://maicolart07.github.io/juegonavidad/

> Los niveles (Taller, Bosque, Árbol Gigante y Fortaleza) se están pasando a 3D. Mientras tanto, la versión 2D anterior sigue disponible en `clasico.html`.

## Juego 3D (principal)

- `index.html`: página del juego 3D.
- `demo3d/js/demo.js`: todo el mundo 3D (terreno, personaje, lobos, camión DeltaX, hielo, minimapa).
- `demo3d/assets/`: modelos 3D de **Kenney** (licencia CC0, libre para cualquier uso).
- Se abre por el enlace de arriba o con un servidor local; con doble clic al archivo no carga los modelos.

## Versión 2D clásica

### Cómo jugar la versión 2D

1. Descarga o clona el repositorio.
2. Abre `clasico.html` con doble clic. Necesita internet para cargar Phaser y las fuentes.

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
