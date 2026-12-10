# ESTADO — Para Cielo

Fecha: 10-12-2026 · **Versión 1.4** (sin publicar)

## Versión 1.4 — nuevo final: columpio al amanecer

**Recorrido**
- Queda en `01 → 02 → 03 → 04 → 05 → 06 → 07-columpio`.
- Después de la carta, «Continuar» funde a negro y lleva directamente al columpio, sin caminatas.
- El final es permanente: no termina, no vuelve al inicio y no tiene botones ni mensajes.
- De los controles globales solo queda el de audio; «Volver a empezar» se oculta en esta escena.

**Escena nueva `src/scenes/07-columpio/`** (detalles en su README)
- Cámara fija detrás de la pareja. Sergio y Cielo están de espaldas y abrazados: él la rodea por los hombros, por encima de la melena, y ella apoya la cabeza en su hombro.
- Sprites nuevos vistos desde atrás, por capas; no son giros de los sprites de pie.
- Gran árbol con copa animada y rama con brotes, columpio de madera con cuerdas atadas a la rama.
- Amanecer en rosa, naranja, dorado, lavanda y azul suave, con el sol fijo en el valle. Nubes iluminadas desde abajo, montañas con bruma, bosque, lago con reflejos y camino de luz animado.
- Ladera con flores, pétalos, motas de luz y pájaros.
- Textos «Cielo y Sergio» / «Estoy feliz de haberte conocido.» arriba, con un velo suave para que se lean.
- La frase usa Dancing Script (licencia OFL, servida en local).
- Arte original generado con `tools/art/swing_dawn.py`.
- La imagen de referencia mencionada en el encargo no llegó: la composición sigue la descripción escrita.

**Audio (ElevenLabs, una toma cada uno, 970 créditos)**
- `m6-columpio`: piano, guitarra y cuerdas, 120 s, nivel constante; bucle sin costura con fundido de 6 s.
- `amanecer-columpio`: ambiente de 30 s en bucle (pájaros, brisa, hojas y agua) mezclado con el crujido de la cuerda (12 s en bucle), en una pista de 58 s sin costura.
- Procesado en `tools/audio/process_columpio.py`.
- Total gastado: 4.398 de los 7.500 créditos autorizados.

**Desconectado y archivado (`archivo/`)**
- Escenas 07-farolillos, 08-muelle y 09-bote, con su código, pruebas y README.
- Su música (m4, m5) y sus efectos (farolillo, pasos, subir-bote, lago).
- Sus textos, tiempos y sonidos se retiraron de `config/`.
- No se compilan, no se prueban y no se cargan. El entorno compartido «lago» sigue en `src/environments`, pero ninguna escena lo carga.

**Cambio de contrato**
- `SCENE_IDS` en `core/types.ts` es ahora `…, '06-regalos', '07-columpio'`.
- `core/flow.ts`: `06 → 07-columpio → null`.
- No se modificaron la bienvenida, la declaración, la pregunta, la celebración, los regalos ni la carta.

**Errores encontrados y corregidos durante el desarrollo**
- **Hueco entre lago y ladera** en los laterales anchos.
  - *Causa:* la ladera baja hacia los bordes y la imagen del lago era más corta.
  - *Corrección:* el lago pasa de 72 a 110 px de alto.
- **Sol tapado por una cumbre.**
  - *Corrección:* las cordilleras bajan en V hacia el sol, que queda visible en el valle.
- **Filas de puntos en el lago.**
  - *Causa:* el tramado Bayer y unas «líneas de calma» con un patrón regular.
  - *Corrección:* tramado en vetas horizontales, sin ese patrón.
- **Cielo y sol casi ocultos en móvil horizontal.**
  - *Corrección:* en vistas bajas el columpio sube y la copa se recoge (`layout.ts`, con pruebas).
- **«Volver a empezar» visible en el final.**
  - *Corrección:* `Shell.setRestartAllowed`, que lo oculta en 07-columpio.
- **La prueba E2E contaba los controles globales.**
  - *Causa:* el selector `[data-scene]` también coincide con `<html>`.
  - *Corrección:* el selector se limita a la `section`.

**Pruebas de la versión 1.4**
- **TypeScript:** sin errores.
- **Vitest:** 23 pruebas superadas. En 07 se comprueba:
  - el contrato y que no se cierra sola;
  - que no hay botones;
  - la composición en 6 tamaños: cuerdas atadas a la rama, sol libre de copa, pareja en la mitad inferior y tronco visible;
  - que los bucles tienen duraciones distintas.
- **Playwright:**
  - Suite completa: 76 de 77 superadas a la primera. El fallo era el del selector, ya corregido.
  - Tras la corrección: los 4 recorridos superados. «Siii ♡» llega al columpio, muestra los textos, permanece 12 s sin botones ni cierre y solo deja visible el control de audio.
  - Capturas en 4 tamaños, sin errores de consola.
- **Estabilidad (`tests/e2e/columpio.spec.ts`):** tras 2,5 min a 1440×900, la memoria no crece (10,0 MB → 10,0 MB), los nodos del DOM no cambian (50) y los fotogramas se mantienen (mediana 16,7 ms, p95 16,8 ms).
- **Revisión visual y grabación:**
  - capturas a 1920×1080, 1440×900, 390×844 y 844×390;
  - grabación de 10 s a 8 fps, en `docs/capturas/07-columpio-movil.gif`;
  - una secuencia del columpio confirma que asiento, pareja y cuerdas se mueven juntos y que nada atraviesa nada.
- **No probado:** Safari/iOS, Firefox y dispositivos físicos. La estabilidad se midió durante minutos, no durante horas; el diseño (todo calculado a partir del tiempo, con cantidades fijas) no acumula estado.

---


## Versión 1.3 — «Prefiero hablarlo contigo» no hace nada

A petición de Sergio, el botón **sigue visible** en la pregunta, pero al pulsarlo **no pasa nada**: no se cambia de escena, no vuelve al inicio, no se muestra ningún mensaje y la pregunta queda igual. Se puede responder después con «Siii ♡» u «Obvio siii ♡» con normalidad.

- **Módulo modificado:** solo `scenes/04-pregunta/scene.ts` (se quitó la acción del botón) y sus pruebas.

**También en la 1.3 (escena 06)**
- **Flores:** ahora brotan de dentro de la caja abierta, florecen y el ramo sube por encima del borde antes de que Sergio se lo entregue a Cielo.
- **«Continuar» de la carta:**
  - *Causa:* el botón se centraba con `transform`, que el estilo común de botones sustituía al pasar el ratón o pulsarlo, así que saltaba media anchura.
  - *Corrección:* ahora se centra sin `transform`.
  - *Prueba:* el E2E comprueba que no se mueve al pasar el ratón y que está centrado.
- **Código que se conserva:** el retorno al inicio en `core/flow.ts` y en el orquestador sigue en el código, pero ya no se alcanza.

**Pruebas**
- **Vitest:** 23 pruebas superadas, entre ellas una nueva: pulsar el botón dos veces no produce ningún resultado y «Siii ♡» sigue funcionando.
- **Playwright:** los 4 recorridos superados sin errores de consola. «Prefiero hablarlo contigo», pulsado dos veces, deja la pregunta en pantalla; después «Siii ♡» continúa a 05.



## Versión 1.2 — sin peluches

A petición de Sergio se quitaron los dos peluches (muñequita de trapo y gatito).

**Qué se eliminó**
- Las carpetas `06-regalos/pucca/` y `06-regalos/hello-kitty/` con sus sprites, y `plush-view.ts`.
- Sus textos y tiempos en `config/`.
- Su generador en `tools/art/gifts.py`.
- Su presencia junto a la carta.

**Cómo queda la escena 06**
- Se desata el lazo, se abre la caja y salen el ramo (que Sergio entrega a Cielo) y la carta.
- La carta se abre sola, rodeada de flores, igual que antes.
- La secuencia es unos 1,2 s más corta y la carta gana algo de espacio abajo.

**Otros cambios**
- **Cambio de contrato:** `GiftId` / `GIFT_IDS` en `core/types.ts` pasan a ser `'flores' | 'carta'`. Es estrictamente necesario: los ids eliminados ya no existen. Se ajustaron los estados simulados de 07, 08 y 09, que solo afectan a la vista previa de desarrollo.
- **Audio:** el efecto `peluche` se queda en `config/audio.ts` y en los recursos, pero no se usa. No se gastaron créditos.

### Pruebas de la versión 1.2

- **TypeScript:** sin errores.
- **Vitest:** 23 pruebas superadas.
- **Playwright:** 32 pruebas superadas, sin errores de consola:
  - los 4 recorridos completos: «Siii ♡» de principio a fin, «Obvio siii ♡», volver al inicio, y recarga y reinicio;
  - las 28 capturas de la escena 06 (7 por tamaño).
- **Revisión visual:** sin rastro de los peluches en la escena ni junto a la carta, a 390×844 y 1440×900.
- **Sin repetir:** las capturas de las demás escenas, que no cambian, son las de la versión 1.1.

---

## Versión 1.1 (anterior)


## 0. Actualización 1.1 — qué cambió y por qué

### Módulos modificados (y solo estos)

| Módulo | Cambio |
|---|---|
| `config/texts.ts` | Declaración (fragmento 5 con el texto nuevo), pregunta y botones, frase de 05, carta definitiva y textos de regalos. |
| `config/timings.ts` | Escritura de 03 más pausada (26 car/s); nueva línea de tiempo automática de 06. |
| `core/flow.ts` + `core/orchestrator.ts` | «Prefiero hablarlo contigo» → vuelve a 01 con el reinicio completo existente (`restart()`). |
| `scenes/04-pregunta` | Pregunta y botones nuevos; los afirmativos tienen estética romántica con corazones animados (decoración `aria-hidden`, el nombre accesible es el texto exacto). |
| `scenes/05-celebracion` | Frase nueva; celebración más tierna (sonrisa y rubor, menos partículas). |
| `scenes/06-regalos` (+ `flores/`, `pucca/`, `hello-kitty/`, `carta/`) | Presentación automática de los regalos y carta en primer plano rodeada de flores. |
| `environments/index.ts` (`Lake`) | Prado continuo y agua por delante (corrección de los cortes de terreno). |
| `scenes/08-muelle` | Orilla con talud natural y superficie del agua por delante. |
| `tools/art/gifts.py` | Nuevo recurso `carta/assets/deco.*`: rosas, peonías, tulipanes grandes, hojas, capullos, pétalos, destellos y corazones. |
| Pruebas | Unitarias de 04, 06 y máquina de estados; E2E de los tres botones y capturas nuevas de 04 y 06. |

No se tocaron 01, 02, 03 (más allá de sus textos y su velocidad en config), 07 (solo se beneficia del prado continuo), 09, personajes, audio ni transiciones.

### Errores encontrados en los escenarios: causa y solución

1. **El terreno desaparecía en los bordes al caminar (07 y 08).**
   - *Causa real:* el prado del lago es una imagen finita de 960 px dibujada una sola vez en x = 0 del mundo. La cámara sigue a la pareja y, en pantallas anchas (por ejemplo 1920×960, móvil en horizontal o ultrapanorámicas), su borde izquierdo llega a x < 0. Ahí no había suelo y se veía el agua del fondo. En 08 la pareja empieza en x = 90 con medio ancho de vista de 160 px, así que faltaban unos 70 px de orilla.
   - *Solución:* `Lake.drawMeadow` repite el prado en espejo sin costuras por todo el ancho visible y continúa el mismo tramado del suelo hasta el borde inferior de la pantalla. Así funciona a cualquier resolución y con cualquier posición de cámara.
2. **La orilla de 08 era un bloque recortado.**
   - *Causa:* la máscara de recorte terminaba en una diagonal recta que bajaba 40 px por debajo del agua. El prado quedaba «flotando» en el lago, sin conexión natural con el muelle.
   - *Solución:* la orilla termina en un talud de tierra con piedras que entra en el agua bajo el inicio del muelle.
3. **El bote parecía flotar en el aire al embarcar.**
   - *Causa:* en la vista lateral, los pilotes del muelle seguían visibles por debajo del bote hasta el fondo de la pantalla. No había superficie de agua por delante que los sumergiera, así que el casco se leía suspendido sobre los pilotes.
   - *Solución:* nueva capa `Lake.drawWaterFront`: superficie del agua translúcida por delante, con línea brillante en movimiento. Pilotes, parte baja del casco y talud quedan sumergidos.
   - Se revisaron fotograma a fotograma (cada 0,3 s) la caminata y los dos saltos al bote: los pies apoyan en las tablas, el salto describe un arco y cada uno se sienta en su banco, con el casco tapando las piernas. Nadie flota ni atraviesa el suelo.

No se ha ocultado nada con fundidos: la transición de 07 a 08 sigue siendo el mismo fundido cruzado de antes.

### Otros detalles corregidos durante la actualización

- **Carta en móvil horizontal:** solo se leían dos líneas. Ahora tiene márgenes propios para pantallas bajas.
- **Carta en escritorio:** se ajustaron los márgenes para que la corona de flores no quede cortada arriba ni toque el botón. Los peluches se ven a doble tamaño cuando sobra espacio a los lados.

### Cambio de contrato

Ninguno en `core/types.ts`. Volver al inicio se resuelve en `core/flow.ts` (04 + «hablar» → 01) y el orquestador lo ejecuta como un reinicio completo: estado, escenas, animaciones y audio.

### Resultados de la actualización

- **TypeScript:** sin errores.
- **Vitest:** 10 archivos, **23 pruebas superadas**. Cubren:
  - el contrato y la limpieza de todas las escenas;
  - en 04: la pregunta nueva, los textos exactos de los botones, que ninguno infiere nada sin clic y que «hablar» vuelve al inicio;
  - en 06: los cuatro regalos salen sin clics, el texto de la carta es literal y completo, en orden, y la escena no se cierra sola hasta «Continuar»;
  - la máquina de estados.
- **Playwright (Chromium, movimiento completo; en la versión 1.1):**
  - **«Siii ♡»** de principio a fin (1,7 min), sin tocar ningún regalo:
    - la carta aparece sola y cabe en pantalla, con letra de al menos 16 px;
    - se desplaza hasta «Con cariño, Sergio. ♡»;
    - pasados 4 s sigue abierta y «Continuar» lleva a 07, 08 y 09, que queda en bucle;
    - la respuesta no está en `localStorage`.
  - **«Obvio siii ♡»** llega a la celebración y a la carta.
  - **«Prefiero hablarlo contigo»** vuelve a 01 sin pasar por 05, sin rastro de la respuesta, y se puede volver a empezar con normalidad.
  - **Recarga y reinicio** sin errores.
  - **96 capturas** (24 por tamaño: 360×640, 390×844, 768×1024, 1440×900), sin errores de consola.
  - **Fallo encontrado y corregido durante las pruebas:** al principio los dos botones afirmativos no se podían pulsar. Su latido cambiaba el tamaño del botón sin parar y Playwright espera a que el elemento esté quieto (algunas ayudas técnicas también). Ahora el latido es solo luminoso. Tras el cambio, las 4 pruebas de flujo y las capturas de 04 pasan.
- **Revisión visual fotograma a fotograma** (`_refs_review/` fuera del proyecto):
  - 07 y 08 a 1920×960, 390×844 y 844×390, cada 2 s;
  - el embarque a 390×844, cada 0,3 s;
  - la carta a 360×640, 390×844, 844×390, 768×1024 y 1440×900.
- **No probado:** Safari/iOS, Firefox ni dispositivos físicos.
- **Capturas de las escenas modificadas:** `docs/capturas/<tamaño>/04-pregunta`, `04b-hablar-vuelve`, `05a/05b`, `06a…06g`, `07*` y `08*`.


## 1. Qué está hecho

| Escena | Estado | Notas |
|---|---|---|
| 01 Bienvenida | ✅ | Saludo gradual, corazón que late con brillo; al tocarlo: partículas → estrella → cruza el cielo (≈4,8 s). La música empieza solo tras el toque. |
| 02 Introducción | ✅ | La cámara baja del cielo siguiendo la estrella; jardín nocturno con faroles, guirnaldas, luciérnagas y profundidad por capas; Sergio la atrapa y se convierte en el corazón. |
| 03 Declaración | ✅ | Título «Lo que quiero decirte». Texto nuevo en 6 fragmentos, cada uno con su expresión y gesto; boca animada; avance por toque, Enter o botón; «Ver el mensaje completo». |
| 04 Pregunta | ✅ | «Cielo, ¿te gustaría ser mi novia?». «Siii ♡» y «Obvio siii ♡» (rosas, con corazones animados) continúan. «Prefiero hablarlo contigo» sigue visible y vuelve al inicio con un fundido suave, sin mensajes negativos. No se guarda ni se envía nada. |
| 05 Respuesta | ✅ | Llegada, abrazo con contacto correcto y momento tierno: «Me siento muy bien cuando estoy contigo, Cielo.» (El código de la antigua ruta «hablar» sigue en el módulo, pero ya no se alcanza.) |
| 06 Regalos | ✅ | Automático, sin tocar nada: se desata el lazo, se abre la tapa y salen por turnos, con partículas y sonido, el ramo (rosas, peonías y tulipanes florecen y forman el ramo, que Sergio entrega a Cielo), y la carta. La carta pasa a primer plano: el sello salta y el papel crema se despliega rodeado de flores que florecen, con pétalos, destellos y corazones. Texto literal y desplazable. No se cierra sola; «Continuar» aparece con discreción. |
| 07 Columpio (final, v1.4) | ✅ | Final definitivo en bucle permanente: pareja de espaldas y abrazada en el columpio bajo un gran árbol, amanecer sobre montañas y lago, textos fijos arriba. Sin botones ni cierre. Sustituye a 07 Farolillos, 08 Muelle y 09 Bote, archivados en `archivo/`. |

**Sistemas comunes**

- Orquestador con máquina de estados (`core/flow.ts`).
- Precarga de la escena siguiente.
- Transiciones de fundido y fundido cruzado.
- Botón de silencio (aparece tras la primera interacción; preferencia guardada solo en `localStorage`).
- Reinicio discreto con confirmación.
- Movimiento reducido.
- Foco visible y navegación con teclado.
- Escala entera pixel-perfect.

## 2. Pruebas reales ejecutadas (versión 1.0)

- **TypeScript** (`tsc --noEmit`): sin errores.
- **Vitest** (`npm test`): 10 archivos, **24 pruebas superadas**. Cubren:
  - el contrato y la limpieza de las nueve escenas (bucles, temporizadores, listeners y DOM a 0);
  - la máquina de estados de ambas rutas;
  - que en 04 no se infiere nada sin clic, y que cada botón elige su ruta;
  - el texto literal y su orden en 03;
  - en 06: «Continuar» (afirmativa), el cierre de «hablar» y la reapertura de regalos;
  - la resolución lógica en los cuatro tamaños.
- **Playwright** (`npm run e2e`, Chromium): ver el apartado 3.
- **Build de producción** (`vite build`): correcto. La previsualización de desarrollo no está en `dist/` (comprobado por búsqueda). JavaScript: 96 kB (32 kB gzip). Peso total con audio: 9,4 MB.

## 3. Resultados E2E y capturas (versión 1.0)

Última ejecución completa (`npx playwright test`, Chromium, movimiento completo): **107 pruebas superadas en 13,2 min, sin errores de consola**. Salida en `docs/e2e-salida.txt`.

- **Ruta afirmativa** (390×844), de 01 a 09, en 1,5 min:
  - teclado en 03;
  - en 04 se comprueba que sin clic no se avanza;
  - se abren y se reabren los 4 regalos;
  - el final permanece en bucle;
  - la respuesta no aparece en `localStorage`.
- **Ruta «hablar»:** cierre respetuoso en 06, sin «Continuar» y sin pasar a 07.
- **Recarga y reinicio:** recargar vuelve a 01 sin errores; «Volver a empezar» pide confirmación y funciona.
- **Capturas:** 104 (26 por tamaño: 360×640, 390×844, 768×1024 y 1440×900), cada una sin errores de consola.

Resúmenes: `docs/capturas/resumen-390x844.png` y `docs/capturas/resumen-1440x900.png`.

**No probado:** Safari/iOS, Firefox y dispositivos físicos.

Capturas: `docs/capturas/{360x640,390x844,768x1024,1440x900}/` (26 por tamaño).

He revisado yo mismo las capturas y he corregido lo siguiente:

- En móvil vertical los personajes eran muy pequeños: zoom entero 2 cuando cabe.
- Bajo el césped aparecía una banda vacía.
- En pantallas estrechas, el primer plano de hojas tapaba el centro de la escena.
- El texto final quedaba sobre las medusas: ahora tiene un fondo oscuro suave.
- La pista de la caja se veía encima del primer plano de cada regalo.
- Aparecía un anillo de foco sin haber usado el teclado.
- El icono del sobre era demasiado grande.

## 4. Audio (ElevenLabs)

- **Generado:** 5 pistas instrumentales de música (jardín, regalos, celebración, farolillos y final) y 16 efectos (latido, partículas, estrella, atrapar, ambiente del jardín, elegir, celebración, lazo, caja, florecer, peluche, sobre, farolillo, pasos, subir al bote, ambiente del lago).
- **Coste real:** 3.428 créditos, dentro del presupuesto autorizado de 7.500.
- **Procesado:** normalización, bucles sin costura y recorte (`tools/audio/process_audio.py`).
- **Archivos:** locales, en `src/audio/assets/`. No hay claves en el repositorio ni llamadas a la API en tiempo de ejecución. Manifiesto: `tools/audio/elevenlabs_manifest.json`.
- **Sin verificar de oído:** que ninguna pista contenga voces. Se pidió a ElevenLabs en modo instrumental, pero no se han escuchado. Conviene escucharlas.

## 5. Textos

**Definitivos** (entregados por ti, literales):
- la declaración;
- la pregunta y los tres botones;
- la frase de 05;
- la carta completa.

**Provisionales** (`estado: 'provisional'` en `src/config/texts.ts`, pendientes de tu aprobación):
- «Te preparé algo especial.» (segunda frase de 05);
- las etiquetas accesibles de los regalos y la descripción de la escena de regalos.

## 6. Limitaciones y decisiones

- **Peluches:** retirados en la versión 1.2.
- **Faltaban las fotos de referencia** de Sergio, de Hello Kitty y del lago. Se han usado las descripciones del encargo. La foto personal no se usa como textura.
- **Regalos en el bote:** no se muestran. La escena 09 no puede importar recursos de 06 (prohibido importar entre escenas), y el bote mini quedaba recargado.
- **60 FPS:** es un objetivo, no está medido en dispositivos reales.
- **Audio en navegadores:** solo puede empezar tras un gesto del usuario, como pide el encargo. iOS en modo silencio puede no sonar.
- **Movimiento reducido:** si el sistema tiene activado «reducir movimiento», las animaciones amplias se acortan o se omiten. En el ordenador de pruebas estaba activado; las capturas usan movimiento completo.
- **Sin publicar.** No se ha comprado dominio, no hay analítica y las respuestas no se transmiten.

## 7. Cambios de contrato

Ninguno respecto al diseño inicial de `src/core/types.ts` (tampoco en la 1.1).
