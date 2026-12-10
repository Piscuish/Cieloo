# Archivo (desconectado del recorrido)

Desde la versión 1.4 el final de «Para Cielo» es la escena `src/scenes/07-columpio`. Aquí se conservan, sin compilar ni cargar, los módulos y el audio del final anterior por si se quieren reutilizar.

## Contenido

- `escenas/07-farolillos`, `escenas/08-muelle` y `escenas/09-bote`: copias exactas del código, README y pruebas de la versión 1.3.
- `audio/music/m4-farolillos.mp3` y `m5-final.mp3`.
- `audio/sfx/farolillo.mp3`, `pasos-muelle.mp3`, `subir-bote.mp3` y `lago-final.mp3`.

El entorno compartido «lago» (`src/environments`, sprites del bote, muelle e isla) sigue en `src/environments`. Solo se carga si alguna escena llama a `environments.load('lake')`, y ninguna escena activa lo hace.

## Volver a conectarlas

Habría que hacer cuatro cosas:

1. Mover las carpetas a `src/scenes/`.
2. Añadir sus ids a `SCENE_IDS` en `src/core/types.ts` y al registro `src/scenes/index.ts`.
3. Encadenarlas en `src/core/flow.ts`.
4. Restaurar en `src/config` sus textos (`farolillos`, `muelle`, `final`), tiempos (`farolillos`, `muelle`, `bote`) y sonidos (`farolillos`, `final`, `lago`, `farolillo`, `pasos`, `subirBote`). Están en el historial de la versión 1.3, por ejemplo en `entrega_v13`.
