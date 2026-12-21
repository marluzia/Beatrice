import { describe, expect, it } from "vitest";
import { arquivoDoRecibo, montarRecibo } from "./recibo.js";

describe("o recibo de uma despesa", () => {
  const base = { nome: "Pizza", nomeDoConjunto: "Casa", valor: 60, situacao: "paga", dados: [["Categoria", "Comida"], ["Quem cede", null]], partes: [{ nome: "Ana", valor: 30 }, { nome: "Bia", valor: 30 }] };

  it("paga: os dados, a parte de cada um e as transferências", () => {
    const texto = montarRecibo({ ...base, paga: true, transferencias: [{ de: "Bia", para: "Ana", valor: 30 }] });
    expect(texto).toContain("Recibo · Pizza");
    expect(texto).toContain("Conjunto: Casa");
    expect(texto).toMatch(/Valor: R\$ 60,00/);
    expect(texto).toContain("Categoria: Comida");
    expect(texto).not.toContain("Quem cede");
    expect(texto).toMatch(/Bia → Ana: R\$ 30,00/);
  });

  it("sem pagador, diz que ainda não há transferências", () => {
    expect(montarRecibo({ ...base, situacao: "pendente" })).toContain("Ninguém pagou ainda");
  });

  it("o arquivo leva o nome da despesa", () => {
    expect(arquivoDoRecibo("Pão de queijo!")).toBe("ceder-recibo-pao-de-queijo.txt");
    expect(arquivoDoRecibo("")).toBe("ceder-recibo-despesa.txt");
  });
});
