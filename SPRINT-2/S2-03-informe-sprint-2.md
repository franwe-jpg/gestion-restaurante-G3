# S2-03 · Informe del Sprint 2

**ISFPP 2026 · Sistema de Gestión de Restaurante · Grupo 3**\
Ingeniería de Software III · UNPSJB, Facultad de Ingeniería, Sede Trelew\
Sprint 2: 22/10 – 28/10 (extendido hasta el 30/10) · Sin gateway · Informe al 06/11 · Fuente de los datos: tablero GitHub Project #2 y pull requests

## 1. Resumen

El Sprint 2 fue el primer sprint de implementación: entidades base y ABM de cada módulo, con pruebas, hechos con SDD. Se subestimó: terminó un día después de lo previsto y el 30/10 se usó para cerrar sus cards.

| Indicador | Resultado |
| --- | --- |
| HU planificadas | 44 |
| HU integradas en `develop` al 28/10 (fin planificado) | 21 (48 %) |
| HU integradas en `develop` al 30/10 (fin real) | 31 (70 %) |
| HU que pasan al Sprint 3 | 13: HU-M4-01 a 04, 07 y 09 (M4), HU-M5-01 a 03 (M5) y HU-M6-04 a 07 (M6) |
| HU fuera del plan | 1: HU-M1-14 (ver la carta), integrada el 26/10 |
| Cards del sprint | 9: 7 cerradas al 30/10; S2-M4 y S2-M6 se cerraron el 31/10, al pasar sus HU pendientes al Sprint 3 |
| Pull requests integrados en `develop` | 22, entre el 22/10 y el 30/10 |

Por módulo: M1 integró sus 13 HU, M2 sus 6 y M3 sus 12. M4 dejó el contrato de Comanda y el cliente listo para integrar; M5 y M6 no llegaron a integrar su ABM.

## 2. Cómo trabajamos

- **SDD por HU.** Cada HU (o grupo ABM de una misma entidad) se trabajó como un cambio de SDD: spec revisada, diseño, tareas, implementación con TDD y verificación. El 25/10 se acordó agrupar el ABM de una entidad en un solo cambio, con una rama y un PR (#179), y eso aceleró el resto del sprint.
- **Contrato de Comanda.** M5 y M6 dependen de Comanda. Para no esperar, el contrato (S2-01) definió los campos, los estados y las operaciones, con un stub compartido. Se publicó el 30/10 (PR #193), al final del sprint y no al principio como estaba planificado.
- **Trabajo fuera del plan.** La maqueta de las pantallas (S2-04, `SPRINT-2/S2-04-maqueta/`), el Docker Compose para levantar el sistema (#160) y el plan de implementación de M2 (`S2-05-plan-menus.md`).
- **Supuestos y fecha.** Los supuestos del equipo y el pedido de la fecha de entrega se enviaron a los docentes (S2-02, `S2-02-supuestos-y-fecha.md`).

## 3. Burndown

![Burndown del Sprint 2](S2-03-burndown.png)

La unidad es la HU, porque cada card del sprint agrupa entre 3 y 13 HU de un módulo. Cada HU cuenta como terminada el día en que su PR se integró en `develop`, en hora de Argentina, que es lo que pide el criterio de cierre. Se usa la fecha del PR y no la del issue porque varios issues se cerraron días después de integrar el código, o antes. La línea ideal baja de 44 a 0 en los 7 días del sprint; la zona rosada es la extensión del 29/10 y el 30/10.

| Tramo | HU integradas | Sin integrar al final del tramo | Ideal |
| --- | --- | --- | --- |
| 22/10 – 24/10 | 0 | 44 | 25,1 |
| 25/10 – 28/10 | 21 | 23 | 0 |
| Extensión (29/10 – 30/10) | 10 | 13 | — |

**Lectura.** Durante los tres primeros días no se integró ninguna HU, y la línea real nunca alcanzó a la ideal. Las causas:

- **Curva de aprendizaje de SDD.** Era el primer sprint con el flujo completo (spec revisada antes de escribir código). El primer PR de una HU se integró el 25/10. Una vez que el flujo estuvo andando, M1 integró 13 HU en dos días.
- **Subestimación.** 44 HU en una semana era demasiado para el primer sprint de código, sobre todo para los módulos que dependen de otros.
- **Dependencia de Comanda.** El contrato llegó el 30/10, así que M5 y M6 trabajaron contra el stub y no llegaron a integrar. Es el riesgo R04 (atraso de Comanda) materializado.
- **PR integrados en la rama equivocada.** Parte del ABM del salón (#192 y #194) se integró en `main` en lugar de `develop`, y recién quedó en `develop` el 30/10 (#195). Por eso el escalón del 30/10.

## 4. Criterios de cierre (28/10, sin gateway)

| Criterio | Estado |
| --- | --- |
| El ABM de cada módulo está en `develop`, con sus pruebas y la CI en verde (como mínimo, crear y listar) | Parcial: M1, M2 y M3 completos; M4, M5 y M6 pasan al Sprint 3 |
| Comanda permite crear, listar y cerrar, y su contrato está publicado | Parcial: contrato y stub publicados el 30/10 (S2-01); crear, listar y cerrar pasan al Sprint 3 |
| Los supuestos y la fecha de entrega están confirmados con los docentes, o está anotado qué falta | Cumplido el 25/10: S2-02, con la fecha a confirmar por escrito |
| Informe del Sprint 2 con burndown | Cumplido: este documento |

## 5. Riesgos

Se materializaron dos riesgos activos. R04 (atraso de Comanda): el contrato llegó al final del sprint y frenó a Reservas y Pagos. R01 (baja disponibilidad de un responsable): tres módulos no llegaron a crear y listar. La mitigación prevista (priorizar crear y listar sobre modificar y dar de baja) no alcanzó, y el equipo decidió reasignar HU para el Sprint 3 (sección 6).

## 6. Qué sale del Sprint 2

| Entregable | Dónde está |
| --- | --- |
| ABM de productos y carta (M1), menús (M2) y salón y mozos (M3) | `backend/app/modules/` y `frontend/src/modules/`, en `develop` |
| Contrato de Comanda y stub compartido | `openspec/changes/S2-01-contrato-comanda/` y `SPRINT-2/S2-01-contrato-comanda.md` |
| Supuestos del equipo y pedido de la fecha de entrega | `SPRINT-2/S2-02-supuestos-y-fecha.md` |
| Maqueta de las pantallas | `SPRINT-2/S2-04-maqueta/` |
| Artefactos de SDD de cada HU | `openspec/changes/` |
| Este informe y su burndown | `SPRINT-2/S2-03-informe-sprint-2.md` y `SPRINT-2/S2-03-burndown.png` |

## 7. Paso al Sprint 3

El Sprint 3 va del 31/10 al 06/11 (corrido dos días por el atraso) y cierra con el gateway G2. Lleva los flujos (comanda, cancelaciones, factura, cobro y promociones) y las 13 HU pendientes del Sprint 2, 26 HU en total.

Para que nadie espere a otro, el equipo decidió reasignar 6 HU fuera de su módulo: Franco (M1) y Giuliano (M3), que terminaron su ABM, toman el camino crítico de la comanda y el cobro. El detalle está en `SPRINT-0/Plan-de-trabajo-Sprint.md`, sección «Tareas del Sprint 3».
