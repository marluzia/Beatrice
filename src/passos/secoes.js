// As macrosseções de cada etapa: a tela mostra uma por vez, e "Continuar" anda por elas
// antes de passar à etapa seguinte. Etapa sem seção listada aqui é uma seção só; uma tela
// com `secao` indefinida mostra tudo.

import { GRUPO_DA_FATURA, GRUPO_DOS_EQUIPAMENTOS } from "../nucleo/catalogo.js";

/**
 * As seções de uma etapa, na ordem em que "Continuar" passa por elas.
 * @returns {{ chave: string, titulo: string }[]}
 */
export function secoesDaEtapa(chave) {
  switch (chave) {
    case "rateio":
      return [
        { chave: "quemcede", titulo: "Quem cede" },
        { chave: "divisao", titulo: "Divisão" },
        { chave: "transferencias", titulo: "Transferências" },
        { chave: "exportar", titulo: "Exportar" },
      ];

    default:
      return [{ chave: "tudo", titulo: "" }];
  }
}

export const GRUPOS_DOS_ITENS = [GRUPO_DA_FATURA, GRUPO_DOS_EQUIPAMENTOS];

/** Esta seção aparece? Sem seção escolhida, tudo aparece. */
export const mostra = (secao, ...chaves) => !secao || chaves.includes(secao);

/**
 * A posição vizinha no assistente: a próxima (sentido 1) ou a anterior
 * (sentido -1). Dentro da etapa anda de seção em seção; na borda, pula para a
 * etapa ao lado: para a primeira seção dela, indo, e para a última, voltando.
 *
 * @param {{ passo: number, secao: number }} pos
 * @param {1 | -1} sentido
 * @param {number[]} quantas  quantas seções tem cada etapa
 * @returns {{ passo: number, secao: number } | null}  null na ponta
 */
export function vizinha(pos, sentido, quantas) {
  const n = quantas[pos.passo] ?? 1;
  if (sentido > 0) {
    if (pos.secao < n - 1) return { passo: pos.passo, secao: pos.secao + 1 };
    if (pos.passo < quantas.length - 1) return { passo: pos.passo + 1, secao: 0 };
    return null;
  }
  if (pos.secao > 0) return { passo: pos.passo, secao: pos.secao - 1 };
  if (pos.passo > 0) return { passo: pos.passo - 1, secao: (quantas[pos.passo - 1] ?? 1) - 1 };
  return null;
}
