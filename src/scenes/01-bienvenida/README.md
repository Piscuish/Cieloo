# 01-bienvenida · Bienvenida

Fondo negro, saludo gradual letra a letra, corazón que late. Al tocarlo: partículas → estrella → la estrella sale por arriba a la derecha (≈4,8 s). La música empieza solo tras el toque.

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts — lógica y dibujo`
- `bienvenida.module.css — tipografía y aparición`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments (hoja de utilería: corazón, estrella), audio (latido, partículas, estrella, música jardín)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=01-bienvenida` (solo en desarrollo).
