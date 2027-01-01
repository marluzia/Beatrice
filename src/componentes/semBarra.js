import { createContext, useContext, useLayoutEffect } from "react";

export const BarraContexto = createContext(null);

export function useSemBarra() {
  const segurar = useContext(BarraContexto);
  useLayoutEffect(() => segurar?.(), [segurar]);
}
