# S4-07 · Informe del Sprint 4

**ISFPP 2026 · Sistema de Gestión de Restaurante · Grupo 3**\
Ingeniería de Software III · UNPSJB, Facultad de Ingeniería, Sede Trelew\
Sprint 4: 07/11 – 13/11 · Sin gateway · Informe al 13/11 · Fuente de los datos: tablero GitHub Project #2 y pull requests

## 1. Resumen

El Sprint 4 fue el sprint de los reportes y la integración: los 6 reportes que pide la consigna, las uniones entre módulos (promociones, mozo, selectores y enlaces) y la prueba del sistema completo. Lo trabajaron cuatro integrantes, porque Héctor no tuvo disponibilidad y Giuliano dejó el equipo.

| Indicador | Resultado |
| --- | --- |
| Cards del sprint (sin contar el plan, S4-01) | 13 |
| Cards terminadas al 13/11 | 13 (100 %) |
| HU de la consigna integradas en `develop` | 7: eliminar una comanda, crear una comanda a partir de una reserva y los 5 reportes que faltaban |
| Alcance extra | Inicio de sesión con roles (HU-TR-01), página de inicio (S4-06) y marcar un producto como listo en cocina (HU-M4-12), agregada durante el sprint |
| Pull requests integrados en `develop` | 20, entre el 09/11 y el 12/11 |
| Pruebas del backend en la CI | 2.967, con cobertura del 98,40 % |
| Pruebas del frontend en la CI | 1.774, con cobertura del 90,14 % de las líneas |

Los siete objetivos del sprint están cumplidos (sección 4).

## 2. Cómo trabajamos

- **Reparto de las cards de Héctor y Giuliano.** Franco tomó el reporte de M6 (HU-M6-08), Joaquín el de M3 (HU-M3-13) y Federico los casos de prueba de la factura y el cobro. Cada uno trabajó solo en la carpeta del módulo que tomó.
- **Contratos compartidos.** El mozo en la comanda lo necesitaban dos cards (S4-04 de Juan y HU-M3-13 de Joaquín). Se acordó usar una sola migración, la de Joaquín, y Juan construyó sobre ella. Para la comanda desde una reserva se agregó una función en el `service` de Atención (`crear_comanda_para_reserva`, PR #236), sin cambiar el contrato público de la comanda.
- **Especificar mientras se espera.** Los reportes que dependían de otra card escribieron su spec y sus pruebas antes de que la dependencia estuviera en `develop`, y se integraron apenas se destrabaron.
- **Correcciones estéticas (S4-08).** Al probar el sistema completo, Joaquín unificó el estilo de las pantallas de todos los módulos (vistas estandarizadas, modo oscuro y menú de sesión). Se registró como card S4-08 (#251). Se integró el 13/11 con 12 commits directos en `develop`, sin pull request. La CI quedó en verde, pero no siguió el flujo de S1-10, que pide un PR revisado por otro integrante.

## 3. Burndown

![Burndown del Sprint 4](S4-07-burndown.png)

La unidad es la card del sprint (una HU o una card de integración), sin contar el plan (S4-01), que se entregó el 06/11, antes del inicio. Cada card cuenta como terminada el día en que su PR se integró en `develop`, en hora de Argentina, como en los sprints 2 y 3. La prueba del sistema completo (S4-05) cuenta el día en que terminó, el 13/11. La card S4-08 (correcciones estéticas) se creó y se terminó el 13/11, durante la prueba, y no entra en el burndown. La línea ideal baja de 13 a 0 en los 7 días del sprint.

| Tramo | Cards terminadas | Sin terminar al final del tramo | Ideal |
| --- | --- | --- | --- |
| 07/11 – 08/11 | 0 | 13 | 9,3 |
| 09/11 – 10/11 | 7 | 6 | 5,6 |
| 11/11 – 13/11 | 6 | 0 | 0 |

**Lectura.** La línea real arrancó plana y quedó por encima de la ideal los dos primeros días, cruzó por debajo el 09/11 y se mantuvo así hasta el final. Las razones:

- **Fin de semana.** El 07/11 y el 08/11 fueron sábado y domingo. Se escribieron las specs y el código, pero ningún PR se integró porque todos esperan la revisión de otro integrante.
- **Integración en bloque.** El 09/11 se integraron 6 cards en un solo día: eliminar una comanda (pendiente del Sprint 3), dos reportes (M3 y M5) y tres integraciones (promociones en la comanda, selectores y enlaces, y página de inicio).
- **Dependencias resueltas a tiempo.** El contrato de la comanda desde una reserva (PR #236) estuvo el 10/11, y HU-M5-06 se integró el 11/11. El mozo en la comanda (S4-04), la última dependencia, se integró el 12/11.

El 12/11 y el 13/11 fueron los días de prueba del sistema completo (S4-05). En esos días se integraron correcciones a reservas (validación del teléfono y de la capacidad de la mesa, y 2 horas mínimas entre reservas de una misma mesa), a la comanda desde una reserva (producto elegido por nombre, día y horario de la reserva) y al mozo de la comanda (cualquier usuario con sesión lista los mozos, y el mozo se puede cambiar desde el listado).

## 4. Objetivos del sprint

El Sprint 4 no tiene gateway. Estos son los objetivos que el plan fijó para el 13/11.

| Objetivo | Estado |
| --- | --- |
| Los 6 reportes en `develop`, accesibles desde `/reportes` | Cumplido el 12/11 |
| La comanda con promociones y mozo, y las pantallas con selectores y enlaces | Cumplido el 12/11 (promociones, selectores y enlaces el 09/11; mozo el 12/11) |
| Eliminar una comanda y crear una comanda a partir de una reserva, en `develop` | Cumplido el 11/11 |
| El sistema probado de punta a punta (S4-05), con los errores corregidos o registrados | Cumplido el 13/11 |
| La CI en verde y la cobertura que pide RNF-MAN-04 | Cumplido: backend con 98,40 % (mínimo 70 %) y frontend con 90,14 % de las líneas (mínimo 60 %) |
| Anotado quién implementó cada HU tomada de otro módulo | Cumplido: HU-M6-08 (Franco, PR #241) y HU-M3-13 (Joaquín, PR #234) |
| Informe del Sprint 4 con burndown | Cumplido: este documento |

## 5. Riesgos

R01 (baja disponibilidad de un responsable de módulo) ocurrió: Héctor (M6) no tuvo tiempo y Giuliano (M3) dejó el equipo. Se mitigó repartiendo sus cards entre los otros cuatro, y todas se terminaron. R09 (cambio de atributos en clases compartidas) también ocurrió: la Comanda sumó el mozo y el vínculo con la reserva, y dos cards casi crean migraciones distintas para el mismo atributo. Se resolvió acordando una sola. R05 (pruebas de integración tardías) se mitigó con la prueba del sistema completo, aunque quedó concentrada en los dos últimos días del sprint. R07 (código y pantallas inconsistentes entre módulos) bajó con las correcciones estéticas del 13/11 (S4-08).

## 6. Qué sale del Sprint 4

| Entregable | Dónde está |
| --- | --- |
| Los 6 reportes, en JSON y en PDF, con su pantalla en `/reportes` | `backend/app/modules/*/` y `frontend/src/shared/components/reportes.ts` |
| Comanda con promociones aplicadas, mozo, selectores y enlaces a la mesa y la factura | `backend/app/modules/atencion/` y `frontend/src/modules/atencion/` |
| Eliminar una comanda y crear una comanda a partir de una reserva | `atencion/` y `reservas/` |
| Inicio de sesión con roles y página de inicio con el plano del local y la caja del día | `backend/app/modules/usuarios/`, `frontend/src/shared/auth/` y `frontend/src/shared/components/Inicio.tsx` |
| Marcar un producto como listo en cocina | `atencion/` |
| Este informe y su burndown | `SPRINT-4/S4-07-informe-sprint-4.md` y `SPRINT-4/S4-07-burndown.png` |

## 7. Paso al Cierre

El Cierre (14/11 y 15/11) es un único informe (card C-01, #228) que se arma entre todos. Incluye:

- Las LDC finales comparadas con la estimación por PF/LDC, con quién implementó cada HU tomada de otro módulo.
- Los riesgos que ocurrieron (R01, R05, R07 y R09, entre otros) con sus causas raíz.
- La calidad del código, con los resultados de la CI en los pull requests y la verificación de SDD de cada HU.
- Pasar `develop` a `main` para la entrega del 15/11: `main` no se actualiza desde el 30/10.
