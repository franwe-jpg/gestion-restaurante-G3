"""iguala cantidad_lista a cantidad_entregada donde quedó por debajo

Revision ID: e5b7d9f1a3c5
Revises: d2f4a6c8e0b1
Create Date: 2026-11-28 10:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

revision: str = "e5b7d9f1a3c5"
down_revision: str | None = "d2f4a6c8e0b1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Lo entregado también está listo: `cantidad_lista` nunca queda por debajo de lo entregado."""
    op.execute(
        "UPDATE detalles_comanda SET cantidad_lista = cantidad_entregada "
        "WHERE cantidad_lista < cantidad_entregada"
    )


def downgrade() -> None:
    """Sin cambios: los valores corregidos siguen dentro del rango de la columna."""
