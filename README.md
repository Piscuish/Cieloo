# Para Cielo

Cortometraje romántico interactivo en pixel art (Vite + TypeScript + Canvas). Funciona en el móvil y se adapta al escritorio. Todos los recursos son locales y no hay llamadas a APIs en tiempo de ejecución.

## Uso

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build de producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
```

`dist/` es estático: se puede abrir desde cualquier hosting. **No se ha publicado nada.** Publicarlo requiere tu autorización.

## Pruebas

```bash
npm test                                # Vitest: contrato de escenas, máquina de estados, rutas, regalos
npx playwright install chromium         # solo la primera vez
npm run e2e                             # flujo completo de ambas rutas + capturas en 4 tamaños
```

Las capturas se guardan en `docs/capturas/<tamaño>/`.

## Previsualizar una escena (solo en desarrollo)

Abre una escena concreta con un estado simulado:

`http://localhost:5173/?scene=06-regalos&route=hablar&gifts=flores,carta`

- `&motion=full` o `&motion=reduced` fuerzan el movimiento completo o reducido.
- `&nopanel` oculta el panel lateral de escenas.

El código de la previsualización se carga con `import()` solo cuando `import.meta.env.DEV` es verdadero, así que no se incluye en `dist/`.

## Arquitectura

```
src/
  core/          orquestador, máquina de estados (flow.ts), estado en memoria, eventos tipados,
                 bucle único, lienzo pixel-perfect, motor (cámara, partículas, sprites, stage)
  scenes/        01-bienvenida … 07-columpio  (cada una: index.ts, scene.ts, *.module.css, assets/, __tests__/, README.md)
    06-regalos/{flores,carta}   submódulos de regalo independientes
  characters/    Sergio, Cielo y pareja (hojas de sprites + composición por capas)
  (archivo/       escenas 07-farolillos, 08-muelle y 09-bote desconectadas desde la v1.4)
  environments/  jardín y lago por capas (paralaje) + utilería (corazón, farolillos, medusas, luna)
  transitions/   fundidos entre escenas
  ui/            botones, caja de diálogo con texto progresivo, modal accesible
  audio/         servicio Web Audio (mute, fundidos, atenuación) + MP3 generados con ElevenLabs
  config/        TEXTOS, tiempos, mapa de audio y paleta: todo lo editable
tools/art/       generadores Python del pixel art (python tools/art/<script>.py)
tools/audio/     manifiesto de ElevenLabs y procesado (normalización, bucles)
```

**Contrato de escena:** `mount(ctx) → enter() → exit() → dispose()`. El contexto limpia automáticamente los temporizadores, los listeners, los bucles y los lienzos que registra cada escena. Una escena nunca importa a otra: termina con `ctx.complete({ route?, transition? })` y es `core/flow.ts` quien decide la siguiente.

**Modificar una escena:** cambia solo su carpeta y sus pruebas. Cambiar `src/core/types.ts` es cambiar el contrato: hay que justificarlo en `ESTADO.md` y pasar la regresión completa (`npm test && npm run e2e`).

## Textos

Todos los textos visibles están en `src/config/texts.ts`. Cada bloque lleva un `estado`:

- `'encargo'`: texto literal del encargo.
- `'provisional'`: pendiente de tu aprobación. **La carta es provisional.**

## Arte regenerable

```bash
python tools/art/build_characters.py   # Sergio, Cielo, pareja
python tools/art/environments.py       # jardín, lago, utilería
python tools/art/gifts.py              # caja, flores, carta
python tools/art/swing_dawn.py         # final: amanecer, árbol, columpio y pareja de espaldas
```
