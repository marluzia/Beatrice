// Apoio de teste: conjuntos escritos na forma de antes dos ciclos (v9), com `faturas: {
// luz, agua }`. Eles passam pela mesma migração de um conjunto salvo, o que de brinde
// prova que ela não muda nenhum número.

import { migrarEstado, sanear } from "../persistencia.js";

export const deDuasFaturas = (estado) => sanear(migrarEstado(estado, 9));

/**
 * `{ luz, agua }` vira a lista de ciclos que as funções da agenda recebem.
 * Cada parte entra com o id e o recurso dela; parte ausente não entra.
 */
export function listaDeCiclos(faturas = {}) {
  const lista = [];
  if (faturas.luz) lista.push({ id: "luz", nome: "Luz", recurso: "kwh", linhas: [], ...faturas.luz });
  if (faturas.agua) lista.push({ id: "agua", nome: "Água", recurso: "m3", linhas: [], ...faturas.agua });
  return lista;
}

/**
 * Conjunto novo nasce com as contas desligadas (o grupo liga as que tem). Os
 * casos que lançam valores direto em luz e água ligam as duas antes.
 */
export function comContasLigadas(estado) {
  for (const c of estado.ciclos ?? []) c.ativa = true;
  return estado;
}
