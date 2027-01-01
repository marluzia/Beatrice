import { MARCACOES, modoDoConjunto } from "./modos.js";

export function comMarcacao(estado, idDaPessoa, nova) {
  if (!MARCACOES.includes(nova)) return estado;
  const modo = modoDoConjunto(estado);
  if (!modo.marcacaoEscolhida) return estado;
  if (!estado.moradores.some((m) => m.id === idDaPessoa)) return estado;
  return { ...estado, moradores: estado.moradores.map((m) => (m.id === idDaPessoa ? { ...m, marcacao: nova } : m)) };
}
