# S3-02 · Informe del Sprint 3

**ISFPP 2026 · Sistema de Gestión de Restaurante · Grupo 3**\
Ingeniería de Software III · UNPSJB, Facultad de Ingeniería, Sede Trelew\
Sprint 3: 31/10 – 06/11 · Gateway G2 · Informe al 06/11 · Fuente de los datos: tablero GitHub Project #2 y pull requests

## 1. Resumen

El Sprint 3 fue el sprint de los flujos: el ciclo de la comanda, las cancelaciones de reservas, la factura, el cobro, el comprobante y las promociones. También terminó las 13 HU pendientes del Sprint 2.

| Indicador | Resultado |
| --- | --- |
| HU planificadas | 26 |
| HU integradas en `develop` al 06/11 | 25 (96 %) |
| HU que pasan al Sprint 4 | 1: HU-M5-06 (crear una comanda a partir de una reserva) |
| HU adelantadas del Sprint 4 | 1: HU-M1-15 (reporte de productos más vendidos), integrada el 06/11 |
| Cards del sprint | 7: 6 cerradas; S3-M5 (reservas) pasa al Sprint 4 por tiempos |
| Pull requests integrados en `develop` | 19, entre el 31/10 y el 06/11 |
| Pruebas del backend en la CI | 1.886, con cobertura del 98,56 % |

Cinco de los siete criterios del gateway G2 están cumplidos, y los otros dos quedan parciales (sección 4).

## 2. Cómo trabajamos

- **Reasignación de HU.** Al cierre del Sprint 2, M1 y M3 tenían su ABM terminado. Para no esperar, Franco tomó crear, marcar como entregado y cerrar la comanda (HU-M4-04, 08 y 09), y Giuliano modificar y reabrir la comanda y el cobro (HU-M4-05, 10 y HU-M6-02). El responsable de cada módulo revisó la spec y el PR.
- **Camino crítico.** Crear comanda destrabó listar, modificar y la comanda desde una reserva; cerrar destrabó la factura; la factura, el cobro, y el cobro, el comprobante. El contrato de Comanda del Sprint 2 permitió que cada módulo avanzara contra el stub mientras esperaba.
- **Decisiones de negocio.** Se acordó que la mesa se libera al cerrar la comanda, y que las entregas se marcan por cantidad.

## 3. Burndown

![Burndown del Sprint 3](S3-02-burndown.png)

La unidad es la HU y cada una cuenta como terminada el día en que su PR se integró en `develop`, en hora de Argentina, igual que en el Sprint 2. La línea ideal baja de 26 a 0 en los 7 días del sprint.

| Tramo | HU integradas | Sin integrar al final del tramo | Ideal |
| --- | --- | --- | --- |
| 31/10 – 02/11 | 16 | 10 | 14,9 |
| 03/11 – 04/11 | 0 | 10 | 7,4 |
| 05/11 – 06/11 | 9 | 1 | 0 |

**Lectura.** La línea real siguió de cerca a la ideal y estuvo por debajo durante los tres primeros días. Es el mejor sprint del proyecto hasta ahora. Las razones:

- **Base lista.** Los ABM, el contrato de Comanda y el flujo de SDD ya estaban andando, así que las 13 HU pendientes del Sprint 2 se integraron en los primeros tres días.
- **Reasignación.** Al tomar el camino crítico quienes tenían su módulo terminado, la comanda (crear, entregar y cerrar) estuvo en `develop` el 01/11 y no frenó a nadie.

El tramo plano del 03/11 y el 04/11 corresponde a las HU que dependían de otras (modificar y reabrir la comanda, la factura) o que eran más largas (promociones). Se integraron el 05/11 y el 06/11.

HU-M5-06 quedó afuera porque depende de crear la comanda y de la reserva, y no hubo tiempo de terminarla en el sprint. Pasa al Sprint 4 junto con su card (S3-M5).

## 4. Criterios del gateway G2

| Criterio | Estado |
| --- | --- |
| Comanda permite crear, marcar un producto como entregado, cerrar y listar, en `develop` con sus pruebas | Cumplido el 01/11 |
| Reserva tiene su ABM, las cancelaciones y la comanda a partir de una reserva, en `develop` | Parcial: ABM y cancelaciones cumplidos el 02/11; la comanda desde una reserva (HU-M5-06) pasa al Sprint 4 |
| Pagos tiene los medios de pago, la factura, el cobro y el comprobante, en `develop` | Cumplido el 06/11 |
| Las promociones están en `develop` | Cumplido el 05/11. Aplicarlas en la comanda y la factura es una card del Sprint 4 (S4-02) |
| La CI está en verde y la cobertura cumple RNF-MAN-04 | Cumplido: backend con 98,56 % (mínimo 70 %); frontend sobre el mínimo de 60 % que exige la CI |
| Está registrado quién implementó cada HU reasignada | Parcial: el reparto está en el plan, pero HU-M4-04 y HU-M4-09 las trabajaron Franco y Juan (PR #206 y #207). Hay que dejarlo anotado para las métricas LDC del Cierre |
| Informe del Sprint 3 con burndown | Cumplido: este documento |

## 5. Riesgos

R04 (atraso de Comanda) quedó resuelto: la comanda estuvo en `develop` el segundo día del sprint. R01 (baja disponibilidad de un responsable de módulo) sigue activo y se agrava para el Sprint 4: Héctor (M6) no tiene disponibilidad y Giuliano (M3) deja el equipo. R05 (pruebas de integración tardías) pasa a ser el principal riesgo del Sprint 4, que concentra la integración entre módulos.

## 6. Qué sale del Sprint 3

| Entregable | Dónde está |
| --- | --- |
| Comanda (crear, listar, entregar, cerrar, modificar, reabrir y eliminar) y cliente integrado con la reserva | `backend/app/modules/atencion/` y `frontend/src/modules/atencion/` |
| Reservas: ABM y cancelaciones anticipada y por ausencia | `backend/app/modules/reservas/` y `frontend/src/modules/reservas/` |
| Pagos: medios de pago, factura, cobro y comprobante | `backend/app/modules/pagos/` y `frontend/src/modules/pagos/` |
| Promociones | `backend/app/modules/menus/` y `frontend/src/modules/menus/` |
| Reporte de productos más vendidos (adelantado del Sprint 4) | `productos/` y la página de reportes compartida |
| Este informe y su burndown | `SPRINT-3/S3-02-informe-sprint-3.md` y `SPRINT-3/S3-02-burndown.png` |

## 7. Paso al Sprint 4

El Sprint 4 (07/11 – 13/11) lleva los reportes, la integración y las correcciones. Lo trabajan Franco, Joaquín, Juan y Federico, que se reparten las cards de Héctor y Giuliano. Incluye:

- HU-M5-06 (comanda desde una reserva) y su card S3-M5, corridas del Sprint 3.
- Los reportes que faltan: HU-M2-10, HU-M3-13, HU-M4-11, HU-M5-07 y HU-M6-08.
- La integración (promociones en la comanda y la factura, selectores y enlaces, y el mozo en la comanda: S4-02 a S4-04) y la prueba del sistema completo (S4-05), que mitiga el riesgo R05.
