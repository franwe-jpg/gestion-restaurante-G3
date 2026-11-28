# S1-11 · Informe del Sprint 1

**ISFPP 2026 · Sistema de Gestión de Restaurante · Grupo 3**\
Ingeniería de Software III · UNPSJB, Facultad de Ingeniería, Sede Trelew\
Sprint 1: 08/10 – 21/10 · Gateway G1 · Informe al 06/11 · Fuente de los datos: tablero GitHub Project #2

## 1. Resumen

El Sprint 1 preparó la implementación: estimación por Puntos de Función, estándares de codificación, `AGENTS.md` y `CLAUDE.md`, esqueletos del backend y del frontend, casos de prueba, criterios de conformidad, GitFlow y CI. Todavía no se escribió código de negocio.

| Indicador | Resultado |
| --- | --- |
| Tareas del sprint | 16 |
| Cerradas al 21/10 (fin del sprint) | 13 (81 %) |
| Cerradas después del sprint | 3, el 22/10: S1-01 (instalar OpenCode y Gentle AI), S1-04 (`AGENTS.md` y `CLAUDE.md`) y S1-07 (casos de prueba) |
| Pull requests integrados en `develop` | 7 de las tareas del sprint (#152 a #158) |
| Tamaño estimado del sistema | 407,68 PFA, unas 14.738 LDC |
| Esfuerzo estimado (mejor caso, 20 PF por persona-mes) | 20,38 personas-mes, 3,4 meses con 6 integrantes |

Los siete puntos del alcance de G1 están cumplidos (sección 4). Lo que llegó después del 21/10 se cerró a la mañana siguiente, y el PR de los casos de prueba (#158) se integró el 23/10.

## 2. Cómo trabajamos

- **Puntos de Función.** Cada integrante contó los PF de su módulo (S1-M1 a S1-M6) y Juan los consolidó en la estimación del proyecto (S1-08), con los 14 factores de ajuste, las LDC por capa, el esfuerzo y la cotización. El resultado está en `SPRINT-1/Estimación de Puntos de Función del proyecto (v2).docx`.
- **Estándares y esqueletos.** Héctor escribió la guía del backend y su esqueleto (S1-03, S1-05), y Joaquín la guía del frontend y su esqueleto (S1-02, S1-06). Sobre esa base, Franco configuró GitFlow y la CI (S1-10) y escribió `AGENTS.md`, `CLAUDE.md` y el flujo diario, e inicializó SDD en `openspec/` (S1-04).
- **Calidad.** Giuliano escribió los casos de prueba (S1-07) y Federico los criterios de conformidad (S1-09). La CI corre lint, formato, contratos de importación, pruebas y cobertura en cada PR.
- **Uso de IA.** Cada integrante instaló OpenCode o Claude Code con Gentle AI (S1-01). Desde este sprint, cada HU se implementa con SDD: primero la spec, revisada por una persona, y después el código.

## 3. Burndown

![Burndown del Sprint 1](S1-11-burndown.png)

La unidad es la tarea del tablero, como en el Sprint 0. Cada tarea cuenta como cerrada el día en que se cerró su issue, en hora de Argentina. La línea ideal baja de 16 a 0 en los 14 días del sprint; la zona rosada es posterior al cierre.

| Tramo | Tareas cerradas | Abiertas al final del tramo | Ideal |
| --- | --- | --- | --- |
| Semana 1 (08/10 – 14/10) | 0 | 16 | 8 |
| Semana 2 (15/10 – 21/10) | 13 | 3 | 0 |
| Después del sprint (22/10) | 3 | 0 | — |

**Lectura.** La línea real estuvo siempre por encima de la ideal y bajó en solo dos saltos: el 15/10 (los seis conteos de PF) y el 21/10 (siete tareas). Durante la primera semana no se cerró ninguna tarea, y el primer PR del sprint se abrió el 19/10. Dos causas explican la forma:

- **Cadena de dependencias.** Los estándares (S1-02, S1-03) y los esqueletos (S1-05, S1-06) destraban `AGENTS.md` (S1-04) y la CI (S1-10). Los cuatro primeros se integraron recién el 21/10, así que S1-04 y S1-10 quedaron para las últimas horas del sprint.
- **Tareas de todo el equipo.** S1-01 (instalar las herramientas) se cierra cuando los seis integrantes terminan, y se cerró el 22/10 junto con S1-04.

El riesgo R03 (Sprint 1 sobrecargado de tareas manuales y documentales) se materializó en parte: el sprint cerró con un día de atraso, pero sin dejar trabajo pendiente para el Sprint 2.

## 4. Alcance del gateway G1

| Entregable | Estado |
| --- | --- |
| Estimación por Puntos de Función (PFNA, 14 factores, PFA, LDC, esfuerzo y cotización) | Cumplido el 21/10: S1-M1 a S1-M6 y S1-08 |
| Estándares de codificación del frontend y del backend | Cumplido el 21/10: `S1-02-estandares-frontend.md` y `S1-03-estandares-backend.md` |
| `AGENTS.md` y `CLAUDE.md` | Cumplido el 22/10: `AGENTS.md`, `CLAUDE.md` y `FLUJO_DIARIO.md` |
| Esqueletos del backend y del frontend | Cumplido el 21/10: `backend/` y `frontend/` |
| Criterios de conformidad | Cumplido el 21/10: `S1-09-criterios-de-conformidad.md` |
| Diseño de pruebas | Cumplido el 22/10: `S1-07-casos-de-prueba.md` (PR #158, integrado el 23/10) |
| GitFlow y CI | Cumplido el 21/10: `S1-10-gitflow-ci.md` y `.github/workflows/ci.yml` |

## 5. Qué sale del Sprint 1

| Entregable | Dónde está |
| --- | --- |
| Estimación por Puntos de Función y cotización | `SPRINT-1/Estimación de Puntos de Función del proyecto (v2).docx` |
| Estándares del frontend y del backend | `SPRINT-1/S1-02-estandares-frontend.md` y `SPRINT-1/S1-03-estandares-backend.md` |
| Reglas para los agentes de IA | `AGENTS.md`, `CLAUDE.md` y `FLUJO_DIARIO.md` (raíz del repositorio) |
| Esqueletos | `backend/` y `frontend/` |
| Casos de prueba y criterios de conformidad | `SPRINT-1/S1-07-casos-de-prueba.md` y `SPRINT-1/S1-09-criterios-de-conformidad.md` |
| GitFlow y CI | `SPRINT-1/S1-10-gitflow-ci.md` y `.github/workflows/ci.yml` |
| Este informe y su burndown | `SPRINT-1/S1-11-informe-sprint-1.md` y `SPRINT-1/S1-11-burndown.png` |

## 6. Paso al Sprint 2

El Sprint 2 va del 22/10 al 28/10 y es el primer sprint de implementación: cada módulo construye sus entidades base y su ABM, 44 HU en total. Quedan pendientes para ese sprint:

- Congelar el contrato de Comanda (S2-01), porque Reservas y Pagos dependen de él (riesgo R04).
- Llevar los supuestos del equipo a los docentes y pedir por escrito la fecha de entrega (S2-02, riesgos R06 y R20). Venía pendiente del Sprint 0.
- Validar la productividad de 20 PF por persona-mes que adopta la estimación (supuesto de S1-08).
