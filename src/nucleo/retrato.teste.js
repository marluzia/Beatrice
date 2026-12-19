import { describe, expect, it } from "vitest";
import { estadoDeCriacao } from "./estadoInicial.js";
import { calcular } from "./adaptador.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { fecharPeriodo } from "./periodos.js";
import { periodoDetalhado } from "./retrato.js";

const casa = () => {
  const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia"] });
  e.periodo = { mes: 11, ano: 2026 };
  const ids = e.moradores.map((m) => m.id);
  e.itens = [{ ...criarItem(modeloPorChave("outra"), ids), id: "pizza", nome: "Pizza", especie: "reais", valor: "60", rateio: "igual", pagoPor: ids[0], data: "2026-11-10" }];
  return e;
};

describe("o período detalhado", () => {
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
    expect(texto).toContain("Casa · Novembro/2026");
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
