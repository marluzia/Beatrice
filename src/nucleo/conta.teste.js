import { describe, expect, it } from "vitest";
import { CASAS_DA_QUANTIDADE, contaNoCampo, quantidadeNoCampo, resolverConta } from "./conta.js";

describe("a conta da calculadora do valor", () => {
  it("faz × e ÷ antes de + e −", () => {
    expect(resolverConta("100−20×2")).toBe(60);
    expect(resolverConta("90÷3+5")).toBe(35);
  });

  it("aceita vírgula, sinal no começo e ignora a operação sobrando no fim", () => {
    expect(resolverConta("12,5+7,5")).toBe(20);
    expect(resolverConta("−10+30")).toBe(20);
    expect(resolverConta("50+")).toBe(50);
  });

  it("divisão por zero não fecha", () => {
    expect(resolverConta("10÷0")).toBeNull();
    expect(contaNoCampo(null)).toBe("");
    expect(contaNoCampo(12.5)).toBe("12,50");
  });

  it("numa quantidade, guarda até quatro casas e não escreve zeros à toa", () => {
    const quantidade = (conta) => quantidadeNoCampo(resolverConta(conta, CASAS_DA_QUANTIDADE));
    expect(quantidade("75÷1000")).toBe("0,075");
    expect(quantidade("90÷60")).toBe("1,5");
    expect(quantidade("100÷3")).toBe("33,3333");
    expect(quantidade("6÷2")).toBe("3");
    expect(quantidadeNoCampo(null)).toBe("");
  });

  it("a potência de 10 (×10ⁿ) vem antes das outras", () => {
    expect(resolverConta("3×10^2")).toBe(300);
    expect(resolverConta("1,5×10^3+20")).toBe(1520);
    expect(resolverConta("5×10^")).toBe(50);
  });
});
