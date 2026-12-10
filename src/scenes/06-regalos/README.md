# 06-regalos · Regalos

Presentación automática: el lazo se desata, la tapa se abre y salen por turnos, con partículas y sonido, el ramo (florecen rosa, peonía y tulipán y forman el ramo que Sergio entrega a Cielo) y la carta. La carta pasa a primer plano: sello, apertura y despliegue del papel crema rodeado por una corona de flores que florecen, pétalos que caen, destellos y corazones discretos. El texto es HTML por encima del lienzo (nunca queda tapado) y se desplaza dentro del papel. No se cierra sola; «Continuar» discreto → 07.

## Archivos responsables

- `index.ts — entrada pública (SceneDefinition)`
- `scene.ts — caja, línea de tiempo automática, entrega del ramo, composición`
- `gift-view.ts — contrato interno de los regalos (GiftPiece)`
- `flores/index.ts — ramo con su assets/`
- `carta/index.ts + carta.module.css + assets/{carta,deco}.* — sobre, papel y corona de flores`
- `regalos.module.css`
- `assets/box.*`
- `__tests__/scene.test.ts`

## Dependencias (interfaces compartidas estables)

- core/types (contrato `mount/enter/exit/dispose`), core/engine
- environments, characters, ui, audio (lazo, caja, florecer, sobre, música regalos)
- config (textos, tiempos y audio editables)

No importa ninguna otra escena. Para modificarla, cambia solo esta carpeta y sus pruebas; la ejecuta `npm test` y su vista previa es `?scene=06-regalos` (solo en desarrollo).
