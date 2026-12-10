# VACCA: el negocio

VACCA acompaña a un productor de cría bovina durante el año: qué animales tiene, en qué condición están
y qué conviene hacer con cada vaca para que quede preñada. Este documento explica el dominio que modela
el sistema. Los detalles técnicos están en `backend/docs/` (API y reglas por recurso).

## El año de un rodeo de cría

Un rodeo de cría produce terneros. Su año gira alrededor de un hecho: **cada vaca tiene que quedar
preñada en el servicio para parir al año siguiente**. Una vaca preñada pare unos 283 días después
(gestación). Para que vuelva a preñarse necesita llegar al servicio con buena condición corporal, y el
ternero que amamanta le resta reservas. Por eso el productor evalúa la condición de sus vacas antes del
parto y antes del servicio, y por eso existen el destete precoz o temporario y la suplementación.

VACCA ordena ese año en un **ciclo reproductivo** con cinco etapas:

| Etapa | Cuándo (por defecto) | Qué se hace |
|---|---|---|
| CC pre-parto | 60 días antes de la parición | Evaluar la condición; suplementar o separar las flacas |
| Parición | 283 días después del servicio anterior, mientras dura ese servicio | Nacen los terneros; se registran las crías |
| CC pre-servicio | 30 días antes del servicio | Evaluar la condición; destetar o tratar a las que no llegan |
| Servicio | 1 de noviembre, 75 días | Los toros están con los vientres |
| Tacto y destete | 60 días después del fin del servicio | Diagnóstico de preñez; cierre del ciclo |

Los ciclos son continuos: uno empieza el día siguiente al tacto del anterior. **Nadie los crea a mano**;
el sistema los genera solos y muestra las etapas que vienen. Las fechas se planifican con la
configuración del campo, y se corrigen solas con lo que pasa de verdad: cuando se carga el servicio,
sus fechas reemplazan a las planificadas y mueven la parición del ciclo siguiente.

El ciclo se nombra por el año en que empieza su servicio: el servicio de noviembre de 2026 es del
**ciclo 2026-27**. La parición de ese ciclo viene del servicio anterior (2025).

## El rodeo

- El **campo** es el establecimiento. Su dueño (el productor) invita **colaboradores** con cuenta propia;
  todos ven y gestionan el mismo rodeo. Solo el dueño administra los miembros.
- El rodeo se organiza en **lotes**: grupos de animales que comparten potrero y manejo. Cada lote tiene
  una **categoría**, que define el rol del lote en un servicio (vientres o toros) y la categoría con que
  se dan de alta sus animales.
- Cada animal se identifica por su **caravana** (formato SENASA), única dentro del rodeo del productor.
- El **mapa** ubica los lotes en sus potreros y los pinta con el semáforo de condición corporal.

**Categorías:** ternera, vaquilla, vaca seca y vaca lactando (hembras); ternero, novillito, novillo,
torito y toro (machos). Los **vientres** del rodeo son las vaquillas y vacas activas.

**Bajas:** un animal sale del rodeo como vendido, muerto o **refugo / descarte**, con fecha y una nota
opcional. Conserva su historial y su caravana no se vuelve a cargar: se reactiva desde la ficha. Una vaca
dada de baja durante un servicio en curso **cuenta como no preñada** (si se vendió a mitad del servicio,
fue por algo).

## Condición corporal

La **condición corporal (CC)** mide las reservas de grasa de una vaca. VACCA la guarda siempre en una
escala de **1 (muy flaca) a 5 (muy gorda)**. Cada usuario puede verla de **1 a 9**: es solo una forma de
mostrarla (1→1, 2→3, 3→5, 4→7, 5→9) y en esa escala se cargan los valores impares.

La CC se registra en **sesiones de evaluación** (una jornada de manga). Cada evaluación queda pendiente
hasta tener CC, y la puede proponer el análisis automático de imágenes o video, que es experimental y se
confirma a mano.

Una misma CC no significa lo mismo todo el año. El **semáforo** cruza la CC con el mes: un 3 es normal en
verano y crítico en otoño-invierno. Se usa para colorear evaluaciones (crítico, atención, normal) y lotes
(aliviar, al límite, ok).

### Momento de la sesión

Cada sesión tiene un **momento** en el ciclo, que decide qué recomendaciones se generan:

- **Pre-servicio:** hasta 90 días antes del inicio del servicio.
- **Pre-parto:** entre 90 y 240 días antes del servicio.
- **Otro momento:** fuera de esas ventanas (por ejemplo, durante o después del servicio).

El sistema lo sugiere por la fecha y el productor lo cambia en el detalle de la sesión. Las ventanas se
configuran.

## Recomendaciones de manejo

Al cerrar una sesión, cada hembra evaluada recibe a lo sumo una medida según su CC y el momento:

| Momento | CC 1 | CC 2 | CC 3 | CC 4–5 |
|---|---|---|---|---|
| Pre-parto | Suplementar y separar | Suplementar | — | — |
| Pre-servicio y otros | Tratamiento hormonal | Destete precoz | Destete temporario | — |

El productor acepta o rechaza cada una. Las reglas son las mismas para todos los productores y se
ajustan en la base. Aceptar un destete genera un **seguimiento**: a los 30 días (precoz) o 14 días
(temporario), Inicio propone reevaluar a la vaca. El seguimiento se completa con una evaluación
confirmada posterior a la medida.

## Servicio

El **servicio** es la temporada en que los toros están con las vacas. Se define eligiendo **lotes de
vientres y de toros**. Participan **los animales que están en esos lotes cuando el servicio arranca**: si
después una vaca se mueve de lote, sigue en el servicio. Nada se reutiliza del año anterior; cada
servicio se define de nuevo.

**Aviso:** si el servicio del ciclo no está definido, VACCA avisa con urgencia creciente:

- **Tarea**, desde 14 días antes. Aparece en Inicio y en Ciclo.
- **Advertencia**, desde 7 días antes. Aparece en todas las pantallas y se puede ocultar hasta el día siguiente.
- **Urgente**, desde la fecha planificada. No se puede ocultar.

Si se define tarde, el servicio empieza el día en que se define.

**Estados:** planificado, en curso, finalizado (se cargan los diagnósticos), cerrado (se puede reabrir)
y cancelado. Avanzan solos con las fechas.

**Tacto:** el diagnóstico de cada vaca es preñada, vacía, aborto o parida. Una preñada se clasifica por
el momento del servicio en que quedó: **cabeza** (principio), **cuerpo** (mitad) o **cola** (final). Una
preñez cabeza pare antes y le da al ternero más tiempo para crecer.

**Reservicio:** las vacas vacías pueden volver a servicio en un lote nuevo, con los mismos toros. El
reservicio pertenece al mismo ciclo que el servicio original.

**Preñez del ciclo:** preñadas (incluye paridas) sobre diagnosticadas (preñadas, vacías y abortos). Se
compara con el ciclo anterior.

## Configuración

| Qué | De quién | Valores |
|---|---|---|
| Escala de CC | Cada usuario | 1 a 5 o 1 a 9 |
| Inicio del servicio | El campo | Día y mes (por defecto 1 de noviembre) |
| Duración del servicio | El campo | 45 a 120 días (75) |
| CC pre-servicio | El campo | 15 a 60 días antes del servicio (30) |
| CC pre-parto | El campo | 30 a 90 días antes de la parición (60) |
| Tacto y destete | El campo | 30 a 90 días después del servicio (60) |
| Ventanas de momento | El campo | Pre-servicio 60 a 120 días (90); pre-parto 180 a 300 (240) |

Cambiar la configuración replanifica el ciclo en curso y los siguientes; los ciclos terminados conservan
sus fechas. El **historial** (quién cargó, movió o dio de alta qué y cuándo) está en Configuración porque
es una función del sistema, no del negocio.

## Glosario

| Término | Significado en VACCA |
|---|---|
| Aborto | Diagnóstico de una vaca que estuvo preñada y perdió la gestación. Cuenta como no preñada. |
| Aviso de servicio | Recordatorio para definir el servicio del ciclo: tarea, advertencia o urgente. |
| Baja | Salida de un animal del rodeo: vendido, muerto o refugo. Guarda fecha y nota. |
| Cabeza, cuerpo, cola | Tercio del servicio en que quedó preñada una vaca. |
| Campo | Establecimiento del productor. Comparte rodeo y configuración con sus colaboradores. |
| Caravana | Identificación del animal (formato SENASA), única en el rodeo del productor. |
| Categoría | Etapa productiva del animal (ternera, vaquilla, vaca seca, vaca lactando, toro…). |
| CC (condición corporal) | Reservas del animal, de 1 a 5 (o de 1 a 9 para mostrar). |
| Ciclo reproductivo | Año productivo: CC pre-parto, parición, CC pre-servicio, servicio, tacto y destete. Se genera solo. |
| Cría | Ternero o ternera nacido de una vaca del rodeo, registrado desde la ficha de la madre. |
| Destete precoz | Separar al ternero de la madre antes de lo habitual para que ella recupere condición. Seguimiento a 30 días. |
| Destete temporario | Separar al ternero unos días (tablilla o corral). Requiere ternero de 70 días y 60 kg. Seguimiento a 14 días. |
| Etapa | Cada tramo del ciclo, con fechas planificadas o reales. |
| Evaluación | Registro de la CC de un animal en una sesión. Puede quedar pendiente. |
| Gestación | 283 días entre servicio y parto. Con ella se estima la parición. |
| Lote | Grupo de animales que comparten potrero y manejo. Su categoría define su rol en un servicio. |
| Momento | Ubicación de una sesión en el ciclo: pre-parto, pre-servicio u otro. |
| Parida | Diagnóstico de una vaca preñada que ya parió. Cuenta como preñada. |
| Parición | Época de partos del ciclo, estimada desde el servicio anterior. |
| Participante | Vaca que forma parte de un servicio: la que estaba en un lote de vientres cuando arrancó. |
| Preñez (%) | Preñadas sobre diagnosticadas en el ciclo. |
| Productor | Dueño del campo y de los datos. |
| Recomendación | Medida sugerida para una hembra según su CC y el momento de la sesión. Se acepta o rechaza. |
| Refugo / descarte | Animal que sale del rodeo por decisión de manejo (edad, problemas, no preñez). |
| Regla | Combinación de CC, momento y medida que genera recomendaciones (R4–R8). |
| Reservicio | Segundo servicio para las vacas vacías, dentro del mismo ciclo. |
| Rodeo | Todos los animales activos del campo. |
| Semáforo | Color de una CC o de un lote según el mes del año. |
| Servicio | Temporada de monta: lotes de vientres y toros, con fechas de inicio y fin. |
| Sesión | Jornada de evaluación de CC de varios animales. |
| Suplementación | Alimento adicional para que una vaca flaca llegue mejor al parto. |
| Tacto | Diagnóstico de preñez después del servicio. Cierra el ciclo junto con el destete. |
| Vacía | Vaca que no quedó preñada en el servicio. |
| Vientre | Hembra en edad reproductiva (vaquilla o vaca). |
