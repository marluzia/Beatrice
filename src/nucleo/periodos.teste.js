import { describe, expect, it } from "vitest";
import { estadoDeCriacao } from "./estadoInicial.js";
import { chaveDaTransferencia, periodoDe } from "./resumo.js";
import { acertoDe } from "./acerto.js";
const chaveDe = (e, r) => chaveDaTransferencia(acertoDe(e, r).transferencias[0]);
import { calcular } from "./adaptador.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { acertaDesde, acertarHoje, fecharPeriodo, rolarPeriodos, inicioTravado } from "./periodos.js";
import { foraDaConta } from "./naConta.js";
import { podeEditar, temRegistroFechado } from "./autoria.js";
import { sanear } from "./persistencia.js";
import { todasAsDespesas } from "./resumo.js";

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

describe("o que fica de fora do fechamento", () => {
  const conjunto = (modo = "moradia") => {
    const e = estadoDeCriacao({ modo, voce: "Ana", convidados: ["Bia"] });
    e.periodo = { mes: 11, ano: 2026 };
    e.corte = { de: "2026-11-01", ate: "2026-12-01" };
    const ids = e.moradores.map((m) => m.id);
    const avulsa = (id, valor, pagoPor, data = "2026-11-10") => ({ ...criarItem(modeloPorChave("outra"), ids), id, nome: id, especie: "reais", valor, rateio: "igual", pagoPor, data });
    return { e, ids, avulsa };
  };
  const fechar = (e, opcoes) => fecharPeriodo(e, calcular(e), "2026-12-01T10:00:00.000Z", opcoes);

  it("a avulsa pendente não entra no total e continua pendente no período seguinte", () => {
    const { e, ids, avulsa } = conjunto();
    e.itens = [avulsa("pizza", "60", ids[0]), avulsa("gas", "100", null)];
    const depois = fechar(e);
    expect(depois.periodosFechados[0].total).toBe(6000);
    expect(Object.values(depois.periodosFechados[0].porPessoa)).toEqual([3000, 3000]);
    const gas = depois.itens.find((i) => i.id === "gas");
    expect(gas.fechadoEm).toBeUndefined();
    expect(todasAsDespesas(depois, calcular(depois)).find((d) => d.id === "gas")).toMatchObject({ naConta: true, valor: 100, pagoPor: null });
  });

  it("a fatura que ninguém pagou não some: segue como despesa pendente, com a parte de cada um", () => {
    const { e, ids } = conjunto();
    e.itens = [];
    e.ciclos = e.ciclos.map((c) =>
      c.id === "luz" ? { ...c, ativa: true, vencimento: "2026-12-10", pagoPor: null, linhas: [{ id: "l", nome: "Consumo", comportamento: "consumo", quantidade: "100", valor: "100,01" }] } : { ...c, ativa: false },
    );
    const antes = calcular(e);
    const depois = fechar(e);
    expect(depois.periodosFechados[0].total).toBe(0);
    const luz = depois.itens.find((i) => i.adiada);
    expect(luz).toMatchObject({ valor: "100,01", pagoPor: null, vencimento: "2026-12-10", rateio: "valor" });
    expect(luz.nome).toMatch(/luz de novembro\/2026/);
    const r = calcular(depois);
    expect(r.somaDevida).toBeCloseTo(100.01);
    for (const id of ids) {
      const de = (x) => x.moradores.find((m) => m.moradorId === id).total;
      expect(Math.abs(de(r) - de(antes))).toBeLessThan(0.011);
    }
    expect(r.residuoDeCentavos).toBe(0);
  });

  it("no equipamento, o registro pago fecha e o pendente segue como despesa pendente", () => {
    const { e, ids } = conjunto("multipro");
    e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: false }));
    const uso = (id, pagoPor) => ({ id, data: "2026-11-12", quantidade: "1", unidade: "hora", participantes: ids, pagoPor });
    e.itens = [{ ...criarItem(modeloPorChave("embarcacao"), ids), id: "lancha", nome: "Lancha", rateio: "horas", precos: { hora: "180" }, registrosDeUso: [uso("a", ids[0]), uso("b", null)] }];
    const depois = fechar(e);
    expect(depois.periodosFechados[0].total).toBe(18000);
    const lancha = depois.itens.find((i) => i.id === "lancha");
    expect(lancha.fechadoEm).toBeUndefined();
    expect(temRegistroFechado(lancha)).toBe(true);
    expect(depois.itens.filter((i) => i.adiada).map((i) => [i.valor, i.pagoPor])).toEqual([["180,00", null]]);
    // O valor do registro fica como estava, mesmo se o preço mudar.
    lancha.precos = { hora: "500" };
    expect(todasAsDespesas(depois, calcular(depois)).filter((d) => d.tipo === "registrada").map((d) => d.valor)).toEqual([180, 180]);
  });

  it("despesas pagas, registros e lembretes do período não se alteram mais; os de depois, sim", () => {
    const { e, ids, avulsa } = conjunto();
    e.itens = [avulsa("pizza", "60", ids[0]), { ...criarItem(modeloPorChave("maquina"), ids), id: "maquina", registrosDeUso: [{ id: "u1", data: "2026-11-05", participantes: ids }, { id: "u2", data: "2026-12-05", participantes: ids }] }];
    const nota = (id, campos) => ({ id, tipo: "nota", texto: id, itens: [], lancadoEm: "2026-11-03T12:00:00.000Z", ...campos });
    e.lembretes = [nota("velho", {}), nota("agendado", { data: "2026-12-20" }), nota("fixo", { fixado: true })];
    const depois = sanear(fechar(e));
    const pode = (x) => podeEditar(depois, x, ids[0]);
    expect(pode(depois.itens.find((i) => i.id === "pizza"))).toBe(false);
    expect(depois.itens.find((i) => i.id === "maquina").registrosDeUso.map(pode)).toEqual([false, true]);
    expect(depois.lembretes.map((l) => [l.id, pode(l)])).toEqual([["velho", false], ["agendado", true], ["fixo", true]]);
  });

  it("fechando sozinho depois do fim, a despesa paga do período seguinte espera por ele", () => {
    const { e, ids, avulsa } = conjunto();
    e.itens = [avulsa("pizza", "60", ids[0]), avulsa("feira", "40", ids[0], "2026-12-05")];
    const depois = fechar(e, { automatico: true });
    expect(depois.periodosFechados[0].total).toBe(6000);
    expect(depois.itens.find((i) => i.id === "feira").fechadoEm).toBeUndefined();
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

describe("acertar antes da data", () => {
  const casa = () => {
    const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia"] });
    e.periodo = { mes: 12, ano: 2026 };
    e.corte = { de: "2026-12-01", ate: "2027-01-01" };
    e.itens = [];
    return e;
  };

  it("só com 25 dias de período; ele termina hoje, e o próximo começa amanhã com a duração de antes", () => {
    const e = casa();
    expect(acertaDesde(e, "2026-12-24")).toBe("2026-12-25");
    expect(acertarHoje(e, "2026-12-24")).toBe(e);
    expect(acertaDesde(e, "2026-12-25")).toBeNull();
    const depois = acertarHoje(e, "2026-12-25");
    expect(depois.periodosFechados[0]).toMatchObject({ de: "2026-12-01", ate: "2026-12-26", mes: 12 });
    expect(depois.corte).toEqual({ de: "2026-12-26", ate: "2027-01-26" });
    // De novo, só 25 dias depois do último fechamento.
    expect(acertaDesde(depois, "2026-12-26")).toBe("2027-01-19");
    expect(acertarHoje(depois, "2027-01-18")).toBe(depois);
  });

  it("no último dia, fecha na data marcada", () => {
    expect(acertarHoje(casa(), "2026-12-31").periodosFechados[0].ate).toBe("2027-01-01");
  });
});
