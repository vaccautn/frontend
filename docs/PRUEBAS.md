# VACCA: plan de pruebas

Dos preguntas distintas, con herramientas distintas:

- **Verificación** (¿hace lo que dice?): tests automáticos. Backend con pytest, frontend con
  vitest y los flujos completos con Playwright contra el stack real.
- **Validación** (¿le sirve a un productor en su trabajo real?): pruebas con usuarios sobre datos
  realistas, en la oficina y en la manga. No se automatiza.

Las dos usan las mismas tres piezas: **escenarios** de datos realistas, un **reloj** que se puede
correr a cualquier día del año y los **flujos** de este documento.

## Herramientas

### Reloj ajustable

Casi todo en VACCA depende de la fecha: el ciclo, los avisos de servicio, las transiciones del
servicio, la FPP, los seguimientos de destete. Todo el backend lee la fecha de `app/reloj.py`, que
se puede correr a otro día (solo con `DEBUG=True`):

- Al arrancar: `VACCA_HOY=2027-03-16 python -m uvicorn app.main:app --reload`.
- En marcha, solo en modo e2e: `PUT /api/e2e/reloj` con `{"hoy": "2027-03-16"}` (`null` vuelve a la
  fecha real).

El reloj corrido sigue avanzando: solo suma días enteros. El frontend usa la fecha del navegador.
En los tests se fija con `page.clock` y en una demo se fija la del sistema.

### Escenarios de datos

`backend/app/e2e/escenarios.py` crea un productor con su rodeo y **simula su historia**: corre el
reloj a cada fecha del calendario y carga todo por la API, como el frontend. Así cada dato pasa por
las mismas validaciones y reglas que en el uso real:

1. Alta del rodeo: lotes Vacas, Vaquillonas (20 %) y Toros (1 cada 25 vientres), con razas y edades.
2. CC pre-parto (12/6) y pre-servicio (2/10). La CC tiene escala 1-5, media 2,7 y 3,1, y cada vaca
   tiene su tendencia. Se aceptan el 80 % de las recomendaciones.
3. Partos repartidos en cabeza, cuerpo y cola: 95 % vivo, 3 % muerto, 2 % aborto.
4. Servicio definido el 20/10 que arranca solo el 1/11, por 75 días.
5. Tacto el 16/3. La preñez depende de la última CC: 40 % con CC 1 y alrededor de 90 % con CC 3
   o más. Las preñadas se reparten 60/30/10 entre cabeza, cuerpo y cola.
6. Se descarta la mitad de las vacías y se reponen con vaquillonas.

| Escenario      | Vientres | Años | Tacto | Colaborador | Para qué                                              |
| -------------- | -------: | ---: | :---: | :---------: | ----------------------------------------------------- |
| `vacio`        |        0 |    0 |   –   |      –      | Flujos de arranque (cuenta nueva)                     |
| `chico`        |       30 |    1 |  sí   |     no      | Casi todos los tests e2e (carga en ~3 s)              |
| `cria-chica`   |      150 |    2 |  no   |     no      | Campo que no hace tacto: partos sin preñez registrada |
| `cria-mediana` |      600 |    3 |  sí   |     sí      | Demos y pruebas con usuarios (~45 s)                  |
| `volumen`      |    5.000 |    1 |  no   |     no      | Paginación, tablas en celular, tiempos de respuesta   |

Cada parámetro se puede cambiar (`--vientres`, `--anios`, `--sin-tacto`, `--colaborador`,
`--semilla`). Con `--email` de una cuenta que ya existe y `--campo NOMBRE`, en lugar de crear un
productor nuevo le crea ese campo a la cuenta y carga ahí toda la historia (ver
[En tu propia cuenta](#en-tu-propia-cuenta)). La misma semilla da los mismos datos. Los valores de manejo son de referencia:
conviene ajustarlos con un veterinario.

### Tests end-to-end

En `frontend/e2e/`, con Playwright, en escritorio (Desktop Chrome) y celular (Pixel 7). Fixtures
(`e2e/fixtures.ts`):

- `escenario(nombre, { hoy, ...parámetros })`: carga el escenario y pone el reloj del backend y del
  navegador en `hoy`. Después entra como el productor y devuelve sus datos (`lotes`, `servicios`,
  `resumen`, `colaborador`) y `api` para llamar a la API como él.
- `productor`: cuenta nueva sin datos, en la fecha real (escenario `vacio`).
- `correrReloj(page, request, "2027-03-16")`: avanza el día en mitad de un test.
- `entrarComo(page, cuenta)` y `crearApi(request, token, campoId)`: para un segundo usuario.

## Flujos

Cada flujo dice quién lo hace, dónde, qué tiene que pasar para darlo por bueno (validación) y qué
test lo cubre (verificación). El calendario de un año de cría es el guion.

### F1. Arranque del campo

**Quién / dónde:** productor nuevo, en la oficina (escritorio).
**Pasos:** crear la cuenta y confirmar el correo, ver el campo creado solo, importar su planilla de
Excel real, resolver las dudas y los errores y dejar los lotes armados.
**Criterio:** con su planilla real (no una de prueba), en menos de 15 minutos tiene el rodeo cargado
sin ayuda. Los errores se entienden y se corrigen sin salir de VACCA.
**Tests:** `importacion-animales.spec.ts` (planilla válida, dudas, carga parcial, Excel con
errores, columnas faltantes). Falta: registro con confirmación de correo.

### F2. CC pre-parto

**Quién / dónde:** productor o veterinario, en la manga, con el lector VaccaWho y el celular.
**Pasos:** abrir la sesión, leer cada caravana con el lector, cargar la CC, cerrar la sesión,
revisar las recomendaciones y aceptarlas.
**Criterio:** mantiene el ritmo de la manga, alrededor de 1 vaca cada 30 s. Un error de lectura
no frena la fila. Las recomendaciones se entienden sin explicación.
**Tests:** `lector-vaccawho.spec.ts` (lectura que abre la ficha o el alta, animal dado de baja).
Falta: sesión completa de CC desde el celular.

### F3. Parición en la recorrida

**Quién / dónde:** productor o encargado, a campo, con el celular y una mano libre.
**Pasos:** pestaña Parición, registrar el parto con la caravana de la madre, la fecha, si el
ternero nació vivo o muerto y el sexo.
**Criterio:** un parto se carga en menos de 20 s. Una caravana mal escrita avisa sin perder lo
cargado. Una vaca que pasó 30 días su FPP aparece marcada.
**Tests:** `paricion.spec.ts` (parto con la madre por caravana; caravana desconocida).

### F4. CC pre-servicio y definición del servicio

**Quién / dónde:** productor, en la manga y después en la oficina.
**Pasos:** sesión de CC pre-servicio, revisar la aptitud de cada vaca y definir el servicio
(vientres y toros) antes del 1/11.
**Criterio:** el aviso aparece a tiempo y no molesta de más: 14 días antes es una tarea en Inicio,
7 días antes una advertencia en todas las pantallas que se puede ocultar, y desde el día
planificado es urgente y no se oculta. Al definir el servicio, el aviso desaparece.
**Tests:** `aviso-servicio.spec.ts` (los tres niveles, ocultar y definir).

### F5. Tacto en la manga

**Quién / dónde:** veterinario, en la manga, con el celular.
**Pasos:** pestaña Servicio y tacto, cargar el tacto, marcar preñada (cabeza, cuerpo o cola) o
vacía vaca por vaca y guardar.
**Criterio:** no hace falta anotar en papel y pasar después. 100 vacas se diagnostican sin perder
datos aunque se corte la señal.
**Tests:** `tacto.spec.ts` (diagnóstico de 3 vacas y su resultado). Falta: corte de red a mitad
de la carga.

### F6. Destete y seguimiento

**Quién / dónde:** productor, en la oficina.
**Pasos:** aceptar una recomendación de destete, ver el seguimiento en Inicio y reevaluar a los 14
o 30 días.
**Criterio:** el productor entiende qué vaca tiene que reevaluar y cuándo.
**Tests:** ninguno todavía.

### F7. Movimientos y nacimientos

**Quién / dónde:** productor, en la oficina.
**Pasos:** mover animales de lote desde la tabla del rodeo y dar de alta la cría desde la ficha de
la madre.
**Criterio:** no se duplican nacimientos y el historial cuenta qué pasó.
**Tests:** ninguno todavía.

### F8. Colaboración

**Quién / dónde:** propietario y veterinario invitado.
**Pasos:** invitar por correo, aceptar desde la sidebar, cambiar al campo compartido, cargar datos
y ver en el historial quién hizo qué.
**Criterio:** el veterinario trabaja en el campo del productor sin confundirlo con el suyo.
**Tests:** `colaboracion.spec.ts` (la veterinaria ve el campo, carga el tacto y el propietario lo
ve en el historial). Solo en escritorio.

### F9. Cierre del ciclo

**Quién / dónde:** productor y asesor, en la oficina.
**Pasos:** después del tacto, ver los indicadores del ciclo (CC por momento, preñez, cabeza,
pérdidas) y compararlos con el ciclo anterior.
**Criterio:** con los indicadores alcanza para decidir el manejo del año siguiente.
**Tests:** `anio-completo.spec.ts` recorre el año etapa por etapa, de la CC pre-parto al ciclo
siguiente. Falta: verificar los valores de los indicadores contra el ciclo anterior.

### Transversales

- **Humo** (`humo.spec.ts`): todas las pantallas principales cargan sin errores de consola ni
  respuestas 5xx, con datos realistas, en tres momentos del año.
- **Volumen:** escenario `volumen`, a mano por ahora: medir el tiempo de carga de Rodeo, Ciclo e
  Inicio y el scroll de las tablas en celular.

## Cómo se ejecuta

### 1. Tests automáticos (verificación)

Una vez:

```bash
cd backend && docker compose up -d                  # Postgres
cd frontend && pnpm exec playwright install chromium
```

Cada vez:

```bash
cd frontend
pnpm test:e2e                          # todo, escritorio y celular (~3 min)
pnpm test:e2e --project=escritorio     # solo escritorio
pnpm test:e2e tacto                    # un archivo
pnpm test:e2e --ui                     # interfaz de Playwright: paso a paso, con el DOM de cada paso
pnpm exec playwright show-report       # reporte con capturas y traza de lo que falló
```

Playwright recrea la base `vacca_e2e`, levanta el backend en modo e2e (puerto 8010) y Vite (5180).
No toca la base de desarrollo. Además siguen los tests de siempre: `pytest` en el backend y
`pnpm test` en el frontend.

Para sumar un test: elegir el flujo y el escenario, y el día del año en que tiene que pasar. Por
ejemplo, para el tacto, un día antes del 16/3 en que el escenario lo hace solo:

```ts
test("…", async ({ page, escenario }) => {
  const { api, servicios } = await escenario("chico", { hoy: "2027-03-10" });
  await page.goto("/ciclo/servicio");
  // …
});
```

### 2. Demo o prueba manual con datos realistas

```bash
cd backend
python scripts/escenario.py cria-mediana --hoy 2027-03-10    # imprime el correo y la contraseña
VACCA_HOY=2027-03-10 python -m uvicorn app.main:app --reload
```

El escenario se carga en la base del `.env`; conviene una base aparte para demos. Elegir `--hoy`
según lo que se quiera mostrar:

| Para ver…                   | `--hoy`      |
| --------------------------- | ------------ |
| Aviso de servicio (tarea)   | `2026-10-19` |
| Servicio en curso           | `2026-12-01` |
| Tacto pendiente             | `2027-03-10` |
| Ciclo cerrado e indicadores | `2027-03-20` |
| Parición en curso           | `2027-08-20` |

El navegador usa su propia fecha. Para que Inicio y la línea de tiempo coincidan, cambiar la fecha
del sistema o usar `--hoy` cerca de la fecha real.

#### En tu propia cuenta

Para ver las pantallas con datos realistas sin crear otra cuenta, cargar el escenario en un campo
nuevo de la cuenta local propia. No toca los otros campos de la cuenta:

```bash
cd backend
.venv/bin/python scripts/escenario.py cria-mediana --email tu@correo.com \
  --campo "Estancia La Esperanza" --colaborador --semilla 7 > /dev/null
```

- Sin `--hoy`, la historia termina en la fecha real: no hace falta `VACCA_HOY` y el navegador
  coincide con el backend.
- Tarda alrededor de un minuto: 600 vientres y 3 años dan unos 700 animales, 3.600 evaluaciones de
  CC, 3 servicios, 1.200 tactos y 1.000 partos.
- Con `DEBUG=True` el backend imprime cada consulta SQL en la salida estándar, por eso se descarta.
  El resumen y el correo para entrar salen por la salida de errores.
- Después de cargarlo, elegir el campo en el selector de la sidebar.
- `--colaborador` suma una "Veterinaria Prueba" al campo, para ver la lista de colaboradores y sus
  acciones en el historial.
- Para descartarlo, borrar el campo desde Configuración → Campos (solo se puede si está vacío) o
  recrear la base de desarrollo.

### 3. Pruebas con usuarios (validación)

Con 2 o 3 productores o veterinarios, de a uno, 45 minutos:

1. Cargar `cria-mediana` en la fecha de la tarea (por ejemplo, `2027-03-10` para el tacto).
2. Darle tareas concretas, sin explicar la pantalla: "cargá el tacto de estas 20 vacas", "¿qué
   vacas tenés que reevaluar esta semana?", "registrá el parto de la AB123 A001 5".
3. Pedirle que piense en voz alta. No ayudar salvo que se trabe más de 2 minutos.
4. Anotar por tarea: tiempo, si la completó, errores y dudas textuales.
5. Al final: "¿Qué usás hoy para esto? ¿Lo cambiarías por esto? ¿Qué falta?"

### 4. Prueba en la manga

Un día real de trabajo, con el lector, un celular real (también un iPhone con Safari), sol, guantes
y sin señal. Mejor en una etapa que se viene: el tacto y el destete de febrero a abril. Cargar en
paralelo con el método actual del productor (cuaderno o planilla) y comparar el tiempo por vaca y
los datos que faltan en cada uno.

### 5. Registro de hallazgos

Un issue por hallazgo con la etiqueta `verificación` (no hace lo que dice) o `validación` (lo hace,
pero no sirve así), y la gravedad: bloquea, molesta o mejora. Indicar el flujo (F1-F9), el
escenario y el `--hoy` para poder reproducirlo.

## Hallazgos de la primera pasada con datos realistas

- **Inicio queda tapado por los seguimientos de destete.** Con 30 vientres y las recomendaciones
  aceptadas hay más de 20 seguimientos, en una lista sin formato que ocupa toda la pantalla antes del
  resumen del ciclo.
- **Los seguimientos muestran "Animal #42" en lugar de la caravana.**
- **El historial dice "cargó el diagnóstico de 1 vacas".** Falta el singular.
- **El 2/10 el ciclo dice "ahora: parición"**, aunque la tarea del día es la CC pre-servicio: las
  dos etapas se superponen hasta el 25/10. Hay que validar con un productor si se entiende.
- **En el historial, todas las acciones de un escenario tienen la misma hora.** El reloj corre de
  a días enteros, así que cada acción queda con la hora en que se cargó el escenario. Es un límite
  del generador, no de la app.
- **El mapa del Rodeo sale vacío con los escenarios:** los lotes se crean sin polígono. Para
  probar el mapa hay que dibujar los lotes a mano.
- **El frontend da la sesión por vencida según la fecha del navegador.** Con el reloj corrido en
  los tests, el token vencía; en modo e2e el backend ahora emite tokens más largos. En uso real,
  un celular con la fecha mal configurada también cierra la sesión.
