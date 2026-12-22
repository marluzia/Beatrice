// Um item do catálogo do conjunto (Itens) descrito em texto: as linhas da
// ficha dele e, comparando duas descrições, o que uma edição mudou.

import { campoDoConsumo, ehEquipamento } from "./catalogo.js";
import { cicloPorId, nomeNaFrase, unidadeDoRecurso } from "./ciclos.js";
import { num, reais } from "./formato.js";
import { simboloDe } from "./moedas.js";
import { precosDe, unidadeDePreco } from "./precos.js";

/** Os jeitos de medir um cíclico: o nome, o rótulo do gasto de cada conta e de onde vem o número. */
export const MEDIDAS = {
  consumo: { nome: "total do mês", gasto: "Consumo no mês", ajuda: "Quanto o item gasta num mês inteiro." },
  porHora: {
    nome: "por hora",
    gasto: "Gasto por hora",
    ajuda: "O consumo por hora está na etiqueta do aparelho ou no manual. As horas vêm dos registros.",
  },
  porUso: { nome: "por uso", gasto: "Cada uso gasta", ajuda: "Quanto cada uso gasta. Os usos vêm dos registros." },
};

/** "kWh", "m³/h": a unidade do gasto, conforme o jeito de medir. */
export const unidadeDoGasto = (especie, ciclo) => {
  const unidade = unidadeDoRecurso(ciclo?.recurso) || "unid.";
  return especie === "porHora" ? `${unidade}/h` : unidade;
};

const emLista = (nomes) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0] ?? "");

/** As características do item, como pares [rótulo, texto]. */
export function descricaoDoItem(estado, item) {
  if (ehEquipamento(item)) {
    const precos = Object.entries(precosDe(item));
    return [
      ["Unidade de consumo", emLista(precos.map(([u]) => unidadeDePreco(u).nome)) || "nenhuma"],
      ...precos.map(([u, v]) => [unidadeDePreco(u).custa, num(v) > 0 ? `${simboloDe()} ${reais(num(v))}` : "sem preço"]),
    ];
  }
  const medida = MEDIDAS[item.especie];
  const contas = Object.entries(item[campoDoConsumo(item)] ?? {})
    .map(([id, gasto]) => ({ ciclo: cicloPorId(estado, id), gasto }))
    .filter((c) => c.ciclo);
  return [
    ["Puxa de quais contas", emLista(contas.map((c) => nomeNaFrase(c.ciclo))) || "nenhuma"],
    ["Unidade de consumo", medida?.nome ?? ""],
    ...contas.map(({ ciclo, gasto }) => [
      `${medida?.gasto ?? "Gasto"} (${nomeNaFrase(ciclo)})`,
      String(gasto ?? "").trim() ? `${gasto} ${unidadeDoGasto(item.especie, ciclo)}` : "sem valor",
    ]),
  ];
}

/** O que muda de um item para o outro: [campo, antes, depois], com os campos dos dois. */
export function comparacaoDoItem(estado, antes, depois) {
  const a = new Map([["Nome", antes.nome ?? ""], ...descricaoDoItem(estado, antes)]);
  const d = new Map([["Nome", depois.nome ?? ""], ...descricaoDoItem(estado, depois)]);
  return [...new Set([...a.keys(), ...d.keys()])].map((campo) => [campo, a.get(campo) ?? "", d.get(campo) ?? ""]);
}
