import { describe, expect, it } from "vitest";
import { pagaSozinho, regraDaDespesa, UNICO } from "./TecladoDeDivisao.jsx";

describe("a tecla único", () => {
  it("acende só quando quem pagou é o único que divide", () => {
    expect(pagaSozinho("a", ["a"])).toBe(true);
    expect(pagaSozinho("a", ["a", "b"])).toBe(false);
    expect(pagaSozinho("a", ["b"])).toBe(false);
    expect(pagaSozinho(null, ["a"])).toBe(false);
    expect(pagaSozinho("a", null)).toBe(false);
  });

  it("sozinho, guarda igual; tocar em outra tecla volta a dividir com todos", () => {
    const sozinho = regraDaDespesa({ pagoPor: "a", participantes: ["a"], rateio: "cotas", todos: ["a", "b"] });
    expect(sozinho.regra).toBe(UNICO);
    expect(sozinho.guardada).toBe("igual");
    expect(sozinho.mudar("dias")).toEqual({ rateio: "dias", participantes: ["a", "b"] });
  });

  it("tocar no único deixa só quem pagou; sem quem pagou, não muda nada", () => {
    const juntos = regraDaDespesa({ pagoPor: "a", participantes: ["a", "b"], rateio: "cotas", todos: ["a", "b"] });
    expect(juntos.regra).toBe("cotas");
    expect(juntos.mudar(UNICO)).toEqual({ participantes: ["a"] });
    expect(juntos.mudar("igual")).toEqual({ rateio: "igual" });
    expect(regraDaDespesa({ pagoPor: null, participantes: ["a"], rateio: "igual" }).mudar(UNICO)).toBeNull();
  });
});
