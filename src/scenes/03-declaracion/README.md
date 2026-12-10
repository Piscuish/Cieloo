# 03-declaracion · Declaración

Texto literal del encargo en 6 fragmentos (config/texts.ts) con expresión y gesto sincronizados, boca animada mientras escribe. Avance por toque/Enter; «Ver el mensaje completo» abre un diálogo accesible.

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts`
- `gestures.ts — gesto → pose`
- `declaracion.module.css`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments (Jardín), characters (Sergio), ui (Typewriter, dialogueBox, modal)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=03-declaracion` (solo en desarrollo).
