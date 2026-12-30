// Marcação: na Multi, cada pessoa marca na agenda a própria estadia ou a própria falta.
//
// As duas listas moram em cada pessoa (`presencas` e `ausencias`) e a
// preferência dela diz qual vale (ver `polaridadeDaPessoa`, em `modos.js`). Trocar a marcação
// não converte uma lista na outra: cada uma guarda os dias que foram marcados
// nela. Quem marcou o dia 29 como estadia e troca para falta não ganha uma
// falta no 29 (o 29 continua sendo um dia em que esteve); voltando para
// estadia, o 29 está lá como estava.

import { MARCACOES, modoDoConjunto } from "./modos.js";

export function comMarcacao(estado, idDaPessoa, nova) {
  if (!MARCACOES.includes(nova)) return estado;
  const modo = modoDoConjunto(estado);
  if (!modo.marcacaoEscolhida) return estado;
  if (!estado.moradores.some((m) => m.id === idDaPessoa)) return estado;
  return { ...estado, moradores: estado.moradores.map((m) => (m.id === idDaPessoa ? { ...m, marcacao: nova } : m)) };
}
