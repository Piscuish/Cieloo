# 08-muelle · Muelle

Caminan de la orilla (prado continuo con talud de tierra) al muelle; Sergio baja primero al bote y se sienta, luego Cielo frente a él. La superficie del agua se dibuja por delante: pilotes y casco quedan sumergidos. El casco tapa las piernas; el bote se balancea al subir.

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts`
- `layout.ts — geometría de bancos`
- `muelle.module.css`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments (Lago, muelle, bote), characters, audio (pasos, subir al bote)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=08-muelle` (solo en desarrollo).
