# 04-pregunta · Pregunta

«Cielo, ¿te gustaría ser mi novia?» con pausa musical. «Siii ♡» y «Obvio siii ♡» (rosas, con corazones animados decorativos) continúan a 05. «Prefiero hablarlo contigo» siempre visible, pero al pulsarlo no pasa nada (v1.3). Solo un clic explícito elige; nada se guarda ni se envía.

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts`
- `pregunta.module.css`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments, characters, ui (pixelButton), audio (duck, elegir)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=04-pregunta` (solo en desarrollo).
