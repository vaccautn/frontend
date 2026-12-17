# VACCA: mejoras locales y revisión

Trabajo en `recta-final` (frontend) y
`recta-final` (backend e IA). Sin push ni publicación.
La landing incorpora capturas reales de la demo por autorización posterior del usuario.

## Qué revisar

| Tarea | Implementación y alcance |
|---|---|
| Base integrada | Importación `feat/carga`, backend de mapa/reproducción y ramas de integración de video. Migración con una sola cabecera. |
| Rendimiento | Páginas de 50 animales con CC incluida; panel general paginado; tablas de carga acotadas; historial del animal paginado en servidor y tarjetas de sesión de a 24; última CC seleccionada en SQL; promedios mensuales agregados en SQL; Inicio consulta una sola sesión; páginas cargadas por demanda. |
| Importación | CSV/XLSX, revisión, confirmación parcial, corrección/descarga de errores, nuevas tandas con responsable. Se exigen los seis encabezados y valor en caravana, categoría y lote. Origen, fecha y raza ausentes requieren confirmación. El mínimo caravana/lote se conserva en alta manual y tabla. |
| Alta mínima | Caravana y lote; categoría heredada del lote, sexo deducido y fecha/raza opcionales. El alta individual rechaza lotes inactivos; el importador conserva la confirmación explícita para reactivarlos. |
| Tabla de alta | `/rodeo/carga-tabla`, hasta 50 filas, validación completa antes de guardar y una tanda por productor. Borrador conservado en la pestaña. |
| Campo | Todo pasa dentro de un campo y una persona puede tener varios, cada uno con su rodeo, lotes, servicios, ciclos, configuración y colaboradores. Los datos existentes quedan en un primer campo que se crea solo ("Campo de …"). El nombre del campo actual se ve como título a la izquierda del buscador; se cambia de campo desde el menú de la cuenta (avatar) y se crean campos nuevos en Configuración. Estado de interfaz aislado por cuenta/campo. Migración `20261217_varios_campos`. |
| Campos y colaboradores | Configuración → Campos y colaboradores (`/campo` redirige): renombrar el campo, lista de personas con su rol en cada campo (propietario, colaborador, invitación pendiente), quitar accesos y cancelar invitaciones. Para sumar a alguien se le manda una invitación por correo a su cuenta de VACCA; tiene acceso recién cuando la acepta desde la misma sección. Sólo el propietario administra. Migración `20261217_invitacion_campo`. |
| Lector | El botón para conectar el VaccaWho pasó del encabezado a Configuración → Lector. La conexión sigue activa al navegar. |
| Historial | `/historial`, desde el menú de la cuenta (`/actividad` y `?seccion=historial` redirigen). Cada acción con responsable, hora (24 h) y una frase legible, agrupada por día y filtrable por tipo de acción, responsable y fechas. Enlaza la entidad de la acción (animal, lote, servicio, sesión o campo) y, si tocó varios animales, cada uno. Lo borrado no se enlaza. Migración `20261217_resumen_actividad`. |
| Movimientos | Selección en la tabla principal, destino activo, advertencia/confirmación si hay varios lotes de origen, validación de permisos y registro de actividad. No permite transferencias entre productores. |
| Nacimientos | Desde la ficha de la madre con resultado preñada/parida: alta y asociación de cría, servicio y lote en una transacción; evita duplicar el nacimiento. |
| Destete | Aceptar una recomendación genera seguimiento a 30 días (precoz) o 14 (temporario). Inicio ofrece reevaluar; completar requiere una evaluación confirmada registrada después de la medida. El indicador vigente se recalcula desde la última CC y el semáforo mensual, sin alterar las recomendaciones decididas. |
| Celular | Recorrido en Chrome con 390×844 y escritorio 1440×1000. Tablas desplazables horizontalmente; controles y filtros adaptados. No sustituye una prueba en un teléfono real/Safari. |
| Consulta | Filtros por fecha/CC, paginación, estado de rodeo/servicios/sesiones y scroll conservados; 404 y recuperación general de errores. |
| Ficha | Portada de la última evaluación confirmada, ampliación, historial reproductivo y acceso a crías/servicios. |
| Video | Ramas de frontend, backend e IA integradas. Pruebas de contrato con detectores sintéticos; CC automática mantiene el estado experimental. |
| Visuales | Conserva los arreglos ya existentes de hover, botones con +, colores neutros, leyendas sin ceros y recorte del scroll. Elimina “Todo el rodeo” del panel lateral. Nombre visible: VACCA. |
| Ciclo reproductivo | `/ciclo` y `/ciclo/:id`: el año de cría en cinco etapas (CC pre-parto, parición, CC pre-servicio, servicio, tacto y destete). Los ciclos se generan solos al consultar, encadenados (cada uno empieza al día siguiente del tacto anterior), con fechas planificadas por configuración y corregidas por el servicio real. Línea de tiempo por etapa con meses reales, sesiones por momento, servicios y reservicios, hoy marcado y etapas futuras; en celular se desplaza y arranca en hoy, con las etiquetas fijas. Cuatro indicadores con comparación contra el ciclo anterior (vientres, CC pre-parto, CC pre-servicio, preñez) y una tarjeta por etapa con su estado. Tres niveles: banda del ciclo, pasos en el orden del año (Resumen, CC pre-parto, Parición, CC pre-servicio, Servicio y tacto, con estado hecho, hoy o próximo) y el panel del paso elegido unido a su pestaña. En celular el resumen pasa a la banda y los pasos usan nombres cortos. |
| Sesiones del ciclo | `/ciclo[/:id]/preparto` y `/ciclo[/:id]/preservicio`: las sesiones de ese momento, con CC promedio contra el mismo momento del ciclo anterior, fecha planificada, barra del semáforo y vacas sin decidir; las de otro momento, en el Resumen. Iniciar o continuar la carga desde ahí. `/sesiones` y `/ciclo/sesiones` llevan al paso de CC que toca. Detalle dentro del ciclo (`/ciclo/:id/sesiones/:sesion`; `/sesiones/:id` redirige) con su paso marcado y "Volver a…", indicadores (CC con diferencia contra el ciclo anterior, cobertura, críticas, sin decidir), distribución por CC con el color del semáforo, recomendaciones y evaluaciones en tabla (tarjetas con foto en celular) filtrables por CC. |
| Servicio y tacto | `/ciclo/servicio` y `/ciclo/:id/servicio` (`?servicio=` elige uno; `?definir=1` abre el alta): selector cuando hay reservicios, próximo paso según el estado (elegir lotes, seguir el servicio, cargar tacto, iniciar reservicio, cerrar o reabrir), indicadores, fases cabeza/cuerpo/cola, medidas pre-servicio, tabla de vientres con filtros y carga de tacto en línea, y toros. El alta elige lotes de vientres y de toros con la proporción toro/vientre. `/servicios`, `/servicios/nuevo` y `/servicios/:id` redirigen a la pestaña. |
| Preñez y parto | El parto se guarda aparte del diagnóstico de preñez, en el resultado del servicio que lo originó (fecha, ternero vivo/muerto/aborto, sexo opcional); el diagnóstico es opcional. Pestaña Parición de Ciclo (`/ciclo/paricion`): carga rápida por caravana, vacas por parir por FPP, vencidas (30 días pasada la FPP, sin cambio de estado), paridas y pérdidas; % de parición, % de pérdida, partos por semana y días posparto al servicio. Ficha: estado reproductivo (con FPP) y estado de cría por separado; cargar, corregir o borrar el parto. Tacto con días de preñez opcionales. Parto vivo pasa a la vaca a lactando. La CC toma su momento del estado de la vaca (preñada sin parir: pre-parto; parida: pre-servicio) y, si no se sabe, de la sesión. Migración `20261216_parto`. |
| Recomendaciones | Agrupadas por medida, todas marcadas: se desmarcan las que no van y se aceptan las demás de una vez. Las desmarcadas quedan sin decidir; no hay rechazo individual. |
| Aviso de servicio | Si el ciclo no tiene servicio: tarea desde 14 días antes (Inicio y Ciclo), advertencia desde 7 (banda en todas las pantallas, se oculta hasta el día siguiente) y urgente desde la fecha (no se oculta), con punto rojo en el menú. "Definir servicio" abre el alta en la pestaña Servicio y tacto con las fechas sugeridas; si se define tarde, empieza ese día. Participan los animales de los lotes al arrancar. |
| Momento de sesión | Pre-parto, pre-servicio u otro: sugerido por la fecha y editable en el detalle de la sesión. Decide las recomendaciones: pre-parto suma "Suplementar y separar" (CC 1) y "Suplementar" (CC 2). |
| Navegación | Menú lateral: Rodeo y Ciclo reproductivo. El menú de la cuenta (avatar) cambia de campo y lleva al Historial y a Configuración. Barra inferior en celular: Inicio, Rodeo, Ciclo y Ajustes. |
| Configuración | `/configuracion`: ciclo del campo (inicio del servicio, duraciones y ventanas de momento, con mínimos y máximos), escala de CC por usuario (1 a 5 o 1 a 9, solo de visualización; en 1 a 9 se cargan los impares) e historial. Guardar replanifica los ciclos no terminados. |
| Escala 1 a 9 | Todas las pantallas que muestran o cargan CC (evaluaciones, sesiones, gráficos, velocímetro, rodeo, recomendaciones, ficha) convierten al mostrar; la base guarda siempre 1 a 5. |
| Bajas | "Refugo / descarte" reemplaza a "Descartado" (también como filtro). La baja guarda su fecha; una vaca dada de baja durante un servicio en curso queda como vacía con el motivo. |
| Ficha e Inicio | Ficha de hembras: sección Ciclos (CC pre-parto, CC pre-servicio y resultado por ciclo). Inicio: tarjeta del ciclo con la etapa actual, las que vienen y el aviso, junto a la última sesión. |
| Landing | `/landing`, pública y accesible desde login; propuesta del proyecto, funciones, recorrido de tres pasos, evolución, tecnología y acceso. Con capturas de la demo; CC automática identificada como experimental. |

## Validación reproducible

Preñez y parto (16/12/2026), integrado sobre `develop`: **942 pruebas de backend aprobadas** (11 nuevas en
`tests/test_reproduccion.py`; sigue fallando solo `test_filtrar_por_fecha_de_alta`), **146 de frontend**,
lint, tipos y build aprobados. Migración `20261216_parto` aplicada, revertida y vuelta a aplicar en la base
local. Pestaña Parición probada en Chrome (1280 y 390 px) con datos simulados y la carga del parto
interceptada; ficha con el estado de la hembra sobre la demo local.

Sesiones y servicio como pestañas de Ciclo (16/12/2026): **825 pruebas de backend aprobadas** (2
omitidas; sigue fallando solo `test_filtrar_por_fecha_de_alta`), con casos nuevos en
`tests/test_ciclo.py` para vacas sin decidir por sesión y preñez cabeza; **71 de frontend**; lint sin
avisos, tipos y build aprobados. Recorrido en Chrome (1280 y 390 px) de Inicio, las tres pestañas de
Ciclo, el alta de servicio, el detalle de sesión, la carga de evaluaciones, el reservicio y la ficha, sin
errores de consola. La aceptación en bloque de recomendaciones se probó con respuestas simuladas.

Ciclo reproductivo (10/12/2026): **824 pruebas de backend aprobadas** (2 omitidas; falla
`test_filtrar_por_fecha_de_alta`, que depende de la fecha y ya fallaba antes), 38 de ellas nuevas en
`tests/test_ciclo.py`; **71 de frontend**; lint, tipos y build aprobados. Migración
`20261210_ciclo_reproductivo` aplicada y revertida en la base local. Recorrido en Chrome de Inicio, Ciclo
(escritorio y 400 px), Configuración, detalle de sesión, ficha y cambio de escala, con aviso urgente.

Última pasada: **730 pruebas de backend aprobadas (1 omitida)**,
**56 de frontend**, **14 de recuperación de video** y **308 de IA**
(45 de API y 263 de tracking/pasadas; 2 omitidas por dependencias opcionales).
Build y tipos del frontend aprobados. Los seis E2E de importación pasaron en escritorio/celular, incluida descarga, corrección y reimportación de errores. Navegación de 28 vistas y flujo de
alta en tabla/historial/movimientos comprobados en navegador, sin capturas.

- Backend: `python -m pytest -q`; suite de negocio, permisos y video. Nuevos casos en `tests/test_mejoras_gestion.py`.
- Frontend: `npm run build`, `npm test` y `npm run test:video` con un Node compatible (se usó 24.11 local).
- IA: `pytest tests/test_video_api_integration.py tests/test_video_tracking.py tests/test_video_passages_api.py`; contratos y tracking con fixtures, sin inferencia real.
- `scripts/gestion.browser.test.mjs`: 28 vistas, filtros, escritorio/celular, errores JS/API y desbordes. No genera capturas.
- `scripts/carga-movimiento.browser.test.mjs`: guarda una tanda en una base de demo, consulta el historial y confirma un movimiento entre distintos lotes.
- `scripts/performance-preview.mjs`: mide respuestas de la demo aislada de 3.000 vacas y 125 toros. Medianas iniciales locales: tabla 22 ms/14,6 KB, mapa 261 ms, dashboard 242 ms y última sesión 17 ms. No son tiempos de producción ni una comparación controlada con la versión anterior.
- Backend `scripts/preview_local.py`: base SQLite separada en `.local/preview`, sin usar datos ni credenciales productivas. Las cuentas de demostración son exclusivas de esa base.
- Migración PostgreSQL: se compiló el upgrade desde `c9d0e1f2a3b4` al head de actividad `20261106_actividad_campos`; ahora la cabecera única es `20261107_identificacion`, con comprobación de datos probada en SQLite aislado. No se aplicó a una base productiva. Las migraciones anteriores incluyen comprobaciones de datos que deben ejecutarse sobre la base destino.

## Límites que requieren revisión

- Varios campos por persona: los datos no guardan el campo sino su titular (`Campo.productor_id`). El primer campo usa a la persona como titular; cada campo extra crea un titular técnico sin acceso. Alcanza mientras ningún dato tenga que pasar de un campo a otro; si hace falta, migrar a `campo_id` en cada tabla.
- Vocabulario de "campo": por ahora todo se ubica dentro de un **campo**; queda por definir si el término adecuado es campo, establecimiento o estancia antes de fijarlo en pantallas y documentación.

- Pesos/datasets, exactitud de la CC automática y aprobación del modelo: no quedan validados por pruebas con fixtures. No se entrenó ni se declaró aprobado el modelo experimental.
- Pendiente de Diego: edad/dentición, criterio definitivo de identificación, estados iniciales, reglas de reservicio sobre polígonos y valoración de NDVI/inundaciones. Se conservan las reglas existentes, con categoría heredada del lote para el alta mínima.
- El lint de frontend heredó avisos/errores de los componentes existentes con las reglas nuevas de React sobre efectos y Fast Refresh. Build, tipos, tests y navegador se verifican por separado; no se desactivaron reglas para ocultarlos.
- No se hicieron push, despliegue ni cambios sobre bases de datos reales. Las capturas usan únicamente la demo local.

El modelo de negocio y el glosario están en [NEGOCIO.md](NEGOCIO.md).

La matriz detallada de criterios y contradicciones está en [CIERRE_LISTA_VACCA.md](CIERRE_LISTA_VACCA.md).

Actualización de presentación: se incorporaron capturas reales de la demo a `/landing`, por pedido posterior del usuario. Ver [LANDING_PRESENTACION.md](LANDING_PRESENTACION.md). Las capturas están autorizadas; no se hizo push ni publicación.
