import { GRUPO_DA_FATURA, GRUPO_DOS_EQUIPAMENTOS } from "../nucleo/catalogo.js";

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

export const mostra = (secao, ...chaves) => !secao || chaves.includes(secao);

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
