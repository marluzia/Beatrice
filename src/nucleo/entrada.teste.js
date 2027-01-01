import { describe, expect, it } from "vitest";
import { dividirEntrada, podeSairDoItem, sairOuVoltar } from "./entrada.js";

const geral = { participantes: ["a", "b", "c"], rateio: "igual" };
const soma = (partes) => Object.values(partes).reduce((t, v) => t + v, 0);

describe("dividir o que chegou de uma nota", () => {
  it("arredonda uma vez só, na soma, e fecha com o total", () => {
    const partes = dividirEntrada([{ valor: 100 }, { valor: 100 }, { valor: 100 }], geral);
    expect(partes).toEqual({ a: 100, b: 100, c: 100 });
    expect(soma(dividirEntrada([{ valor: 1000 }], geral))).toBe(1000);
  });

  it("o item com gente própria sai da divisão geral; o que não é do conjunto não conta", () => {
    expect(dividirEntrada([{ valor: 300 }, { valor: 50, quem: ["b"] }, { valor: 999, fora: true }], geral)).toEqual({ a: 100, b: 150, c: 100 });
  });

  it("cotas em branco valem uma; a porcentagem segue a declarada", () => {
    expect(dividirEntrada([{ valor: 400 }], { ...geral, rateio: "cotas", cotas: { a: "2" } })).toEqual({ a: 200, b: 100, c: 100 });
    expect(dividirEntrada([{ valor: 200 }], { participantes: ["a", "b"], rateio: "porcentagem", porcentagens: { a: "75", b: "25" } })).toEqual({ a: 150, b: 50 });
  });
});

describe("sair de um item", () => {
  const cotas = { ...geral, rateio: "cotas", cotas: { a: "2" } };

  it("quem fica divide na mesma proporção, o total não muda, e dá para voltar", () => {
    const item = { valor: 300 };
    const semC = sairOuVoltar(item, "c", cotas);
    expect(dividirEntrada([semC], cotas)).toEqual({ a: 200, b: 100 });
    expect(dividirEntrada([sairOuVoltar(semC, "c", cotas)], cotas)).toEqual({ a: 150, b: 75, c: 75 });
  });

  it("a última pessoa não sai: alguém paga o item", () => {
    const sozinha = { valor: 300, quem: ["a", "b"], sem: ["b"] };
    expect(podeSairDoItem(sozinha, "a", geral)).toBe(false);
    expect(sairOuVoltar(sozinha, "a", geral)).toBe(sozinha);
    expect(podeSairDoItem({ valor: 300 }, "a", { participantes: ["a", "b"], rateio: "porcentagem", porcentagens: { a: "100" } })).toBe(false);
  });
});
