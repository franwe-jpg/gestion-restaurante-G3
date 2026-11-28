import { useState } from 'react';

/** Comanda cuyas entregas están abiertas en el modal, o `null`. */
export function useEntregasModal() {
  const [entregas, setEntregas] = useState<{ id: number } | null>(null);
  return {
    entregas,
    irAEntregas: (id: number) => setEntregas({ id }),
    salirDeEntregas: () => setEntregas(null),
  };
}
