import { describe, expect, it } from "vitest";
import { calcular } from "./adaptador.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { estadoDeCriacao } from "./estadoInicial.js";
import { resumoDoConjunto } from "./resumo.js";
import { avisosDasDespesas, centavosQueSobram, divisaoDaDespesa, voceNaDespesa } from "./divisaoDaDespesa.js";

/** Um evento de Ana, Bia e Caio com uma pizza de 90 dividida por igual. */
function pizza({ pagoPor = null, vencimento = null, data = null, criadoEm = "2026-11-01T10:00:00.000Z" } = {}) {
  const e = estadoDeCriacao({ modo: "evento", voce: "Ana", convidados: ["Bia", "Caio"] });
  const ids = e.moradores.map((m) => m.id);
  e.voce = ids[0];
  e.itens = [
    { ...criarItem(modeloPorChave("outra"), ids), id: "pizza", nome: "Pizza", especie: "reais", valor: "90", rateio: "igual", pagoPor: pagoPor === null ? null : ids[pagoPor], vencimento, data, criadoEm },
  ];
  return { e, ids };
}

describe("a divisão de uma despesa", () => {
  it("tem a parte de cada um; sem quem pagou, nenhuma transferência", () => {
    const { e, ids } = pizza();
    const d = divisaoDaDespesa(e, calcular(e), "avulsa", "pizza");
    expect(d.partes.map((p) => p.moradorId)).toEqual(ids);
    d.partes.forEach((p) => expect(p.valor).toBeCloseTo(30, 2));
    expect(d.total).toBeCloseTo(90, 2);
    expect(d.transferencias).toEqual([]);
    expect(voceNaDespesa(d, ids[0])).toEqual({ parte: d.partes[0].valor, paga: 0, recebe: 0 });
  });

  it("paga, cada um que divide transfere a sua parte para quem pagou", () => {
    const { e, ids } = pizza({ pagoPor: 1 });
    const d = divisaoDaDespesa(e, calcular(e), "avulsa", "pizza");
    expect(d.transferencias.map((t) => [t.de, t.para])).toEqual([
      [ids[0], ids[1]],
      [ids[2], ids[1]],
    ]);
    expect(voceNaDespesa(d, ids[0]).paga).toBeCloseTo(30, 2);
    expect(voceNaDespesa(d, ids[1]).recebe).toBeCloseTo(60, 2);
  });

  it("despesa que não existe não tem divisão", () => {
    const { e } = pizza();
    expect(divisaoDaDespesa(e, calcular(e), "avulsa", "nada")).toBeNull();
  });
});

describe("os avisos de despesa", () => {
  const avisos = (e, hoje) => {
    const resultado = calcular(e);
    const resumo = resumoDoConjunto(e, { resultado });
    return avisosDasDespesas({ estado: e, resultado, resumo, eu: e.voce, hoje });
  };

  it("atraso, vencimento e o dia agendado", () => {
    expect(avisos(pizza({ vencimento: "2026-11-10" }).e, "2026-11-12").map((a) => a.tipo)).toContain("atraso");
    expect(avisos(pizza({ vencimento: "2026-11-12" }).e, "2026-11-12").find((a) => a.tipo === "vencimento").titulo).toBe("Pizza vence hoje");
    expect(avisos(pizza({ data: "2026-11-12" }).e, "2026-11-12").map((a) => a.tipo)).toContain("agendada");
    // Paga, não está atrasada.
    expect(avisos(pizza({ vencimento: "2026-11-10", pagoPor: 1 }).e, "2026-11-12").map((a) => a.tipo)).not.toContain("atraso");
  });

  it("pagar ou receber, pelo acerto", () => {
    expect(avisos(pizza({ pagoPor: 1 }).e, "2026-11-12").filter((a) => a.tipo === "pagar")).toHaveLength(1);
    expect(avisos(pizza({ pagoPor: 0 }).e, "2026-11-12").filter((a) => a.tipo === "receber")).toHaveLength(2);
  });
});

describe("quem cede numa despesa", () => {
  const cem = (quemCede) => {
    const { e, ids } = pizza();
    e.itens[0] = { ...e.itens[0], valor: "100", ...(quemCede !== undefined ? { quemCede: ids[quemCede] } : {}) };
    return { e, ids };
  };

  it("100 entre 3 não fecha: sobra 1 centavo antes de lançar", () => {
    const { e } = cem();
    const item = e.itens[0];
    e.itens = [];
    const { sobra, partes } = centavosQueSobram(e, item);
    expect(sobra).toBe(1);
    expect(partes.map((p) => p.centavos)).toEqual([3333, 3333, 3333]);
  });

  it("com quem cede, a parte dele leva o centavo e a conta fecha redonda", () => {
    const { e, ids } = cem(1);
    const r = calcular(e);
    const d = divisaoDaDespesa(e, r, "avulsa", "pizza");
    expect(d.partes.map((p) => Math.round(p.valor * 100))).toEqual([3333, 3334, 3333]);
    expect(r.residuoDeCentavos).toBe(0);
    expect(d.partes.find((p) => p.moradorId === ids[1]).valor).toBeCloseTo(33.34, 2);
  });

  it("sem quem cede, o centavo continua sem dono no fechamento", () => {
    const { e } = cem();
    expect(calcular(e).residuoDeCentavos).not.toBe(0);
  });
});
