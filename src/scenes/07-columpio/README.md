# 07-columpio · Final definitivo: columpio al amanecer

Fondo romántico animado que puede quedarse abierto durante horas: no termina, no vuelve al inicio y no tiene botones (solo el control de audio global).

**Composición**
- La cámara está fija detrás de la pareja. Sergio y Cielo, de espaldas, están sentados juntos en un columpio de madera que cuelga de la rama de un gran árbol.
- Él la rodea con el brazo por los hombros, por encima de su melena; ella apoya la cabeza en su hombro.
- Delante se ve un amanecer: sol en el valle entre montañas, nubes iluminadas desde abajo, bosque y lago con reflejos dorados. La ladera tiene flores.
- Los textos «Cielo y Sergio» y «Estoy feliz de haberte conocido.» aparecen despacio arriba, sobre la copa, y se quedan visibles.

**Animación**
- Todo depende solo del tiempo, con bucles independientes de distinta duración (`LOOPS` en `scene.ts`).
- **Columpio:** se balancea en un ciclo de 7,4 s. La pareja y el asiento comparten el mismo desplazamiento y las cuerdas siguen atadas a la rama.
- **Respiración:** 5,2 s para Sergio y 4,4 s para Cielo.
- **Ropa y pelo:** melena de Cielo (6 fotogramas), mechones de Sergio y la falda.
- **Vegetación:** racimos de la copa, brotes de la rama, flores y hierba.
- **Cielo:** nubes y pájaros.
- **Lago:** ondas y destellos.
- **Partículas:** pétalos y motas de luz en cantidad fija, sin piscinas que crezcan.
- El sol no sube: el amanecer se mantiene.

**Adaptación**
- `layout.ts` coloca rama, tronco, copa y asiento según el tamaño de la vista.
- En móvil horizontal el columpio sube y la copa se recoge para no tapar el sol.

## Archivos

- `index.ts`: entrada pública (`SceneDefinition`).
- `scene.ts`: dibujo y bucles.
- `layout.ts`: composición adaptable (pura y probada).
- `columpio.module.css`: textos.
- `assets/`: arte generado por `tools/art/swing_dawn.py`.
  - `sky.png`, `mountains.png`, `lake.png`, `hill.png`;
  - `dawn.png/json`: sol, nubes, árbol, columpio, pareja de espaldas por capas, flores, hierba, pétalos, pájaros y brotes.
- `__tests__/scene.test.ts`.

## Dependencias

- core (contrato y motor)
- config: `texts.columpio`, `timings.columpio`, `audio.music.columpio`, `audio.ambience.amanecer`

No usa ni carga los entornos de jardín o lago ni las escenas archivadas. Vista previa en desarrollo: `?scene=07-columpio`.
