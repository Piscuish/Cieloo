# 07-farolillos · Farolillos

Caminan de la mano por el prado del lago; sueltan farolillos de papel con luz cálida; la cámara sube con ellos; estrella fugaz; siguen hacia el muelle. Sin minijuegos.

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts`
- `farolillos.module.css`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments (Lago, farolillos), characters (pareja, Sergio, Cielo), audio (farolillo, estrella, música farolillos, ambiente lago)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=07-farolillos` (solo en desarrollo).
