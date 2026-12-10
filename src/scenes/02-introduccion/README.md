# 02-introduccion · Introducción

La cámara baja del cielo siguiendo a la estrella y revela el jardín. Sergio la atrapa: se convierte en el corazón; se ruboriza y lo lleva al pecho. Toque = saltar; «Toca para continuar».

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts`
- `introduccion.module.css`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments (Jardín), characters (Sergio), audio (atrapar, ambiente jardín)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=02-introduccion` (solo en desarrollo).
