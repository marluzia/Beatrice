// Lançar pelo "+": primeiro se escolhe o conjunto, e nele abre o formulário
// de sempre. Este arquivo diz quais conjuntos recebem cada tipo de lançamento
// (os outros aparecem esmaecidos na escolha).

import { registravel } from "./adaptador.js";
import { modoDoConjunto } from "./modos.js";

/** Os itens deste conjunto em que se lança registro. */
export const registraveisDe = (estado) => (estado?.itens ?? []).filter((i) => registravel(i, estado));

/** O conjunto aceita lançar este tipo de coisa (antes de o formulário existir)? */
export function aceitaOTipo(estado, oque, { ciclica = false } = {}) {
  if (!estado || estado.encerrado) return false;
  if (oque === "registro") return registraveisDe(estado).length > 0;
  if (oque === "despesa" && ciclica) return modoDoConjunto(estado).faturas !== false;
  return true;
}
