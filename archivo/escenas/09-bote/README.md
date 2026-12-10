# 09-bote · Final en el bote

Bucle permanente: el bote navega (estela y balanceo), se miran y se inclinan; medusas bioluminiscentes a varias profundidades; luna creciente arriba a la izquierda, horizonte naranja, isla y montañas con reflejos; la cámara se aleja. Texto exacto «Cielo y Sergio» / «Estoy feliz de haberte conocido». Sin cierre automático.

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts`
- `jellies.ts — medusas`
- `bote.module.css`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments (Lago, medusas, bote), characters, audio (música final, ambiente lago)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=09-bote` (solo en desarrollo).
