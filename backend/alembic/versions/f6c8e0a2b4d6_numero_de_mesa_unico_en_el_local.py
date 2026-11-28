"""numero de mesa unico en todo el restaurante

Revision ID: f6c8e0a2b4d6
Revises: e5b7d9f1a3c5
Create Date: 2026-11-28 10:30:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "f6c8e0a2b4d6"
down_revision: str | None = "e5b7d9f1a3c5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

UNICO_SECTOR_NUMERO = "ux_mesas_sector_numero"
UNICO_NUMERO = "ux_mesas_numero"


def _renumerar(conexion: sa.Connection) -> None:
    """Numera las mesas 1..N en orden de sector y número actual.

    Primero las lleva a números temporales mayores que cualquier número final, para que
    ningún paso intermedio repita un número dentro de un sector.
    """
    ids = list(
        conexion.execute(sa.text("SELECT id FROM mesas ORDER BY sector_id, numero, id")).scalars()
    )
    if not ids:
        return
    desplazamiento = conexion.execute(sa.text("SELECT MAX(numero) FROM mesas")).scalar_one()
    desplazamiento += len(ids)
    conexion.execute(
        sa.text("UPDATE mesas SET numero = id + :desplazamiento"),
        {"desplazamiento": desplazamiento},
    )
    for numero, mesa_id in enumerate(ids, start=1):
        conexion.execute(
            sa.text("UPDATE mesas SET numero = :numero WHERE id = :id"),
            {"numero": numero, "id": mesa_id},
        )


def upgrade() -> None:
    """Renumera las mesas de forma correlativa y hace único el número en todo el local."""
    _renumerar(op.get_bind())
    with op.batch_alter_table("mesas") as lote:
        lote.drop_constraint(UNICO_SECTOR_NUMERO, type_="unique")
        lote.create_unique_constraint(UNICO_NUMERO, ["numero"])


def downgrade() -> None:
    """Vuelve a la unicidad por sector; la numeración correlativa la sigue cumpliendo."""
    with op.batch_alter_table("mesas") as lote:
        lote.drop_constraint(UNICO_NUMERO, type_="unique")
        lote.create_unique_constraint(UNICO_SECTOR_NUMERO, ["sector_id", "numero"])
