import { describe, expect, it } from "vitest";
import { estadoDeCriacao } from "./estadoInicial.js";
import { chaveDaTransferencia, periodoDe } from "./resumo.js";
import { acertoDe } from "./acerto.js";
const chaveDe = (e, r) => chaveDaTransferencia(acertoDe(e, r).transferencias[0]);
import { calcular } from "./adaptador.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { dentroDoAnoDaTemporada, fecharPeriodo, rolarPeriodos, inicioTravado, mesDepois, ultimoDiaDaTemporada } from "./periodos.js";
import { foraDaConta } from "./naConta.js";

describe("o período de um conjunto novo", () => {
  it("vai do dia 1 do mês vigente ao dia 1 do mês seguinte", () => {
    for (const modo of ["moradia", "familia", "multipro", "temporada"]) {
      const e = estadoDeCriacao({ modo, voce: "Ana" });
      const p = periodoDe(e);
      const hoje = new Date();
      const mes = String(hoje.getMonth() + 1).padStart(2, "0");
      expect(p.de).toBe(`${hoje.getFullYear()}-${mes}-01`);
      // O fim é o dia 1 do mês seguinte, sem contar: o último dia contado é o fim do mês.
      const ultimo = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
      expect(p.ate).toBe(`${hoje.getFullYear()}-${mes}-${String(ultimo).padStart(2, "0")}`);
    }
  });
});

describe("fechar o período", () => {
  const casa = () => {
    const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia"] });
    e.periodo = { mes: 11, ano: 2026 };
    const ids = e.moradores.map((m) => m.id);
    e.itens = [{ ...criarItem(modeloPorChave("outra"), ids), id: "pizza", nome: "Pizza", especie: "reais", valor: "60", rateio: "igual", pagoPor: ids[0], data: "2026-11-10" }];
    return e;
  };

  it("guarda o período e abre o próximo no fim dele, com os mesmos 30 dias: de 01/12 a 30/12", () => {
    const e = casa();
    const depois = fecharPeriodo(e, calcular(e), "2026-12-01T10:00:00.000Z");
    expect(depois.periodosFechados).toHaveLength(1);
    expect(depois.periodosFechados[0]).toMatchObject({ de: "2026-11-01", ate: "2026-12-01", total: 6000 });
    expect(depois.periodosFechados[0].transferencias).toEqual([expect.objectContaining({ centavos: 3000, confirmada: false })]);
    expect(depois.corte).toEqual({ de: "2026-12-01", ate: "2026-12-31" });
    expect(periodoDe(depois).de).toBe("2026-12-01");
    expect(inicioTravado(depois)).toBe("2026-12-01");
  });

  it("as despesas do período fechado ficam como história, fora da conta", () => {
    const e = casa();
    const depois = fecharPeriodo(e, calcular(e));
    expect(depois.itens.find((i) => i.id === "pizza").fechadoEm).toBe("p-2026-11-01");
    expect(foraDaConta(depois).itens.has("pizza")).toBe(true);
    // Só fica na conta o que a Bia não pagou ainda (a transferência pendente, levada para o período novo).
    expect(calcular(depois).somaDevida).toBeCloseTo(30);
  });

  it("um mês depois, no último dia que existir", () => {
    expect(mesDepois("2026-01-31")).toBe("2026-02-28");
    expect(mesDepois("2026-12-01")).toBe("2027-01-01");
  });
});

describe("as transferências pendentes ao fechar", () => {
  const casa = () => {
    const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia"] });
    e.periodo = { mes: 11, ano: 2026 };
    const ids = e.moradores.map((m) => m.id);
    e.itens = [{ ...criarItem(modeloPorChave("outra"), ids), id: "pizza", nome: "Pizza", especie: "reais", valor: "60", rateio: "igual", pagoPor: ids[0], data: "2026-11-10" }];
    return { e, ids };
  };

  it("entram no período seguinte e são recalculadas com as outras despesas", () => {
    const { e, ids } = casa();
    const depois = fecharPeriodo(e, calcular(e), "2026-12-01T10:00:00.000Z");
    const levada = depois.itens.find((i) => i.transportada);
    expect(levada).toMatchObject({ especie: "reais", pagoPor: ids[0], participantes: [ids[1]], data: "2026-12-01" });
    expect(levada.nome).toMatch(/^Pendente de novembro\/2026/);
    // No período novo, a Bia continua devendo os 30 à Ana.
    const r = calcular(depois);
    expect(r.somaDevida).toBeCloseTo(30);
  });

  it("as já confirmadas não voltam", () => {
    const { e } = casa();
    const r = calcular(e);
    const confirmado = { ...e, pagamentos: { [chaveDe(e, r)]: { em: "x" } } };
    const depois = fecharPeriodo(confirmado, calcular(confirmado), "x");
    expect(depois.itens.some((i) => i.transportada)).toBe(false);
  });
});

describe("o período que vence", () => {
  it("passou da data final, fecha sozinho e o próximo começa no fim dele, com os mesmos dias", () => {
    const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia"] });
    e.periodo = { mes: 9, ano: 2026 };
    e.corte = { de: "2026-09-01", ate: "2026-10-01" };
    const depois = rolarPeriodos(e, calcular, "2026-11-15");
    // Setembro (30 dias) fechou; o seguinte (01/10 a 30/10) também; o vigente começa em 31/10.
    expect(depois.periodosFechados.map((p) => [p.de, p.ate, p.automatico])).toEqual([
      ["2026-09-01", "2026-10-01", true],
      ["2026-10-01", "2026-10-31", true],
    ]);
    expect(depois.corte).toEqual({ de: "2026-10-31", ate: "2026-11-30" });
    // Antes de vencer, nada muda.
    expect(rolarPeriodos(depois, calcular, "2026-11-20")).toBe(depois);
  });
});

describe("o ano da temporada", () => {
  it("criada em 15/11/2026, o período vai no máximo até 14/11/2027", () => {
    const e = { movimentos: [{ tipo: "criou", quando: "2026-11-15T10:00:00.000Z" }] };
    expect(ultimoDiaDaTemporada(e)).toBe("2027-11-14");
    expect(dentroDoAnoDaTemporada({ de: "2027-10-01", ate: "2027-12-30" }, e)).toEqual({ de: "2027-10-01", ate: "2027-11-15" });
    expect(dentroDoAnoDaTemporada({ de: "2027-01-01", ate: "2027-03-01" }, e)).toEqual({ de: "2027-01-01", ate: "2027-03-01" });
  });
});
