import { createContext, useContext, useLayoutEffect } from "react";

/**
 * Quem tira a barra de baixo da tela por um tempo: o App põe aqui a função que
 * a segura escondida e devolve a que a solta.
 */
export const BarraContexto = createContext(null);

/** Enquanto o componente que o usa estiver na tela (um modal), a barra de baixo some. */
export function useSemBarra() {
  const segurar = useContext(BarraContexto);
  useLayoutEffect(() => segurar?.(), [segurar]);
}
