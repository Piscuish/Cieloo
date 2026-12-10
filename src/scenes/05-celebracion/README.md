# 05-celebracion · Respuesta

Cielo llega, abrazo (sprite de pareja con contacto correcto) y momento tierno: «Me siento muy bien cuando estoy contigo, Cielo.» con rubor y pocas partículas. (El código de la antigua ruta «hablar» se conserva, pero ya no se alcanza.)

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts`
- `celebracion.module.css`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments, characters (Sergio, Cielo, pareja), ui, audio (celebración)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=05-celebracion` (solo en desarrollo).
