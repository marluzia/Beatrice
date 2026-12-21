import { describe, expect, it } from "vitest";
import { estadoDeCriacao } from "./estadoInicial.js";
import { calcular } from "./adaptador.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { fecharPeriodo } from "./periodos.js";
import { mesDoRelatorio, periodoDetalhado } from "./retrato.js";

const casa = () => {
  const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia"] });
  e.periodo = { mes: 11, ano: 2026 };
  const ids = e.moradores.map((m) => m.id);
  e.itens = [{ ...criarItem(modeloPorChave("outra"), ids), id: "pizza", nome: "Pizza", especie: "reais", valor: "60", rateio: "igual", pagoPor: ids[0], data: "2026-11-10" }];
  return e;
};

describe("o período detalhado", () => {
  it("o vigente traz o total do conjunto, pago e pendente, e o título com o mês/ano e o conjunto", () => {
    const e = casa();
    const d = periodoDetalhado(e, calcular(e), "aberto", { hoje: "2026-11-15", nomeDoConjunto: "Casa" });
    expect([d.total, d.pago, d.pendente]).toEqual([6000, 6000, 0]);
    expect(d.texto()).toContain("Novembro/2026 · Casa");
  });

  it("o mês do relatório: o da casa é o do período; o da temporada, o do início; o do evento, o de quando se acertou", () => {
    const e = casa();
    expect(mesDoRelatorio(e, "2027-02-01")).toMatchObject({ mes: 11, ano: 2026 });
    // De 30/12 a 08/01: a maior parte é em janeiro, mas o nome é o do início.
    const temporada = { ...e, modo: "temporada", corte: { de: "2026-12-30", ate: "2027-01-09" }, periodo: { mes: 1, ano: 2027 } };
    expect(mesDoRelatorio(temporada, "2027-02-01")).toEqual({ mes: 12, ano: 2026 });
    expect(periodoDetalhado(temporada, calcular(temporada), "aberto", { hoje: "2027-02-01" }).titulo).toBe("Dezembro/2026");
    const evento = { ...e, modo: "evento" };
    expect(mesDoRelatorio(evento, "2027-02-01")).toEqual({ mes: 2, ano: 2027 });
    expect(mesDoRelatorio({ ...evento, encerrado: { em: "2027-01-15T12:00:00.000Z" } }, "2027-02-01")).toEqual({ mes: 1, ano: 2027 });
  });

  it("a casa fecha ao passar da data; a temporada só quando encerra", () => {
    const e = casa();
    const fechado = (estado) => periodoDetalhado(estado, calcular(estado), "aberto", { hoje: "2027-02-01" }).fechado;
    expect(fechado(e)).toBe(true);
    expect(fechado({ ...e, modo: "temporada" })).toBe(false);
    expect(fechado({ ...e, modo: "temporada", encerrado: { em: "2027-01-01" } })).toBe(true);
  });

  it("o vigente sai ao vivo: intervalo, a parte de cada um com o relatório individual e as transferências", () => {
    const e = casa();
    const d = periodoDetalhado(e, calcular(e), "aberto", { hoje: "2026-11-15" });
    expect(d).toMatchObject({ titulo: "Novembro/2026", de: "2026-11-01", ultimoDia: "2026-11-30", dias: 30, fechado: false });
    expect(d.pessoas.map((p) => [p.nome, p.parte])).toEqual([["Ana", 3000], ["Bia", 3000]]);
    expect(d.pessoas[0]).toMatchObject({ pagou: 6000, saldo: 3000 });
    expect(d.pessoas[1].individual.participacoes).toEqual([expect.objectContaining({ item: "Pizza", total: 30 })]);
    expect(d.transferencias).toEqual([{ deNome: "Bia", paraNome: "Ana", centavos: 3000, confirmada: false }]);
    expect(d.texto()).toContain("QUANTO CADA UM PAGA");
  });

  it("fechado, o período guarda o retrato e o relatório sai dele", () => {
    const e = casa();
    const depois = fecharPeriodo(e, calcular(e), "2026-12-01T10:00:00.000Z");
    const id = depois.periodosFechados[0].id;
    const d = periodoDetalhado(depois, calcular(depois), id, { nomeDoConjunto: "Casa" });
    expect(d).toMatchObject({ titulo: "Novembro/2026", fechado: true, dias: 30, total: 6000 });
    expect(d.pessoas.map((p) => [p.nome, p.parte])).toEqual([["Ana", 3000], ["Bia", 3000]]);
    expect(d.pessoas[1].individual.participacoes[0].item).toBe("Pizza");
    expect(d.transferencias).toEqual([{ deNome: "Bia", paraNome: "Ana", centavos: 3000, confirmada: false }]);
    const texto = d.texto();
    expect(texto).toContain("Novembro/2026 · Casa");
    expect(texto).toContain("Bia → Ana");
    expect(texto).toContain("participação em cada item");
  });

  it("um período fechado antes do retrato mostra a divisão e as transferências pelo que ficou guardado", () => {
    const e = casa();
    const [ana, bia] = e.moradores.map((m) => m.id);
    e.periodosFechados = [{ id: "p-velho", de: "2026-10-01", ate: "2026-11-01", mes: 10, ano: 2026, total: 1000, porPessoa: { [ana]: 500, [bia]: 500 }, transferencias: [{ de: bia, para: ana, centavos: 500, confirmada: true }] }];
    const d = periodoDetalhado(e, calcular(e), "p-velho");
    expect(d.pessoas.map((p) => [p.nome, p.parte, p.individual])).toEqual([["Ana", 500, null], ["Bia", 500, null]]);
    expect(d.transferencias).toEqual([{ deNome: "Bia", paraNome: "Ana", centavos: 500, confirmada: true }]);
    expect(d.texto()).toContain("antes de o app guardar o relatório de cada pessoa");
  });

  it("período que não existe dá null", () => {
    const e = casa();
    expect(periodoDetalhado(e, calcular(e), "nada")).toBeNull();
  });
});
