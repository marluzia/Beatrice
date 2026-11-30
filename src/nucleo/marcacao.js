// Marcação: na Multi, a agenda marca a estadia ou a falta.
//
// As duas listas moram em cada pessoa (`presencas` e `ausencias`) e o tipo do
// conjunto diz qual delas vale (ver `traducao/morador.js`). Trocar a marcação
// não converte uma lista na outra: cada uma guarda os dias que foram marcados
// nela. Quem marcou o dia 29 como estadia e troca para falta não ganha uma
// falta no 29 (o 29 continua sendo um dia em que esteve); voltando para
// estadia, o 29 está lá como estava.

import { MARCACOES, modoDoConjunto } from "./modos.js";

/** O estado com a marcação trocada; as marcas de cada lista ficam como estão. */
export function comMarcacao(estado, nova) {
  if (!MARCACOES.includes(nova)) return estado;
  const modo = modoDoConjunto(estado);
  if (!modo.marcacaoEscolhida) return estado;
  return { ...estado, marcacao: nova };
}
