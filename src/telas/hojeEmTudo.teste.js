import { describe, expect, it } from "vitest";
import { criarItem, modeloPorChave } from "../nucleo/catalogo.js";
import { estadoDeCriacao } from "../nucleo/estadoInicial.js";
import { atividadeDe, resumoDoConjunto } from "../nucleo/resumo.js";
import { EH_DESPESA_DE_HOJE, hojeEmTudo, novidadesDe, pessoasDoSaldo } from "./comum.js";

const HOJE = "2026-11-26";

function panoramaCom(despesas) {
  const e = estadoDeCriacao({ modo: "evento", voce: "Ana", convidados: ["Bia", "Caio"] });
  const [ana, bia, caio] = e.moradores.map((m) => m.id);
  const ids = { ana, bia, caio };
  e.voce = ana;
  e.itens = despesas.map((d, i) => ({
    ...criarItem(modeloPorChave("comida"), d.entre.map((n) => ids[n])),
    id: `d${i}`,
    nome: d.nome,
    valor: String(d.valor),
    data: HOJE,
    pagoPor: ids[d.pagou],
    rateio: "igual",
  }));
  const resumo = resumoDoConjunto(e);
  return [{ ficha: { id: "c1", nome: "Churrasco" }, estado: e, resumo, atividade: atividadeDe(e, { resultado: resumo.resultado }) }];
}

describe("o Hoje do Início, em Despesas", () => {
  it("só as despesas que envolvem você, mais o que você paga (Pagar fulano) ou recebe (Receber de fulano)", () => {
    const panorama = panoramaCom([
      { nome: "Carne", valor: 90, pagou: "bia", entre: ["ana", "bia", "caio"] },
      { nome: "Cerveja do Caio", valor: 40, pagou: "caio", entre: ["bia", "caio"] },
    ]);
    const despesas = hojeEmTudo(panorama, HOJE).filter((ev) => EH_DESPESA_DE_HOJE.has(ev.tipo));
    expect(despesas.map((d) => d.titulo)).toEqual(["Pagar Bia", "Carne"]);
    expect(despesas[0]).toMatchObject({ tipo: "transferencia", valor: 30, recebe: false });
  });

  it("quem pagou vê Receber de fulano", () => {
    const panorama = panoramaCom([{ nome: "Carne", valor: 90, pagou: "ana", entre: ["ana", "bia", "caio"] }]);
    const titulos = hojeEmTudo(panorama, HOJE).filter((ev) => ev.tipo === "transferencia").map((d) => d.titulo);
    expect(titulos.sort()).toEqual(["Receber de Bia", "Receber de Caio"]);
  });
});

describe("as novidades de cada conjunto", () => {
  const atividade = [{ quando: "2026-11-26T10:00:00.000Z" }, { quando: "2026-11-25T10:00:00.000Z" }, { quando: "2026-11-20T10:00:00.000Z" }];

  it("conta o que aconteceu depois da última vez que o conjunto foi aberto", () => {
    expect(novidadesDe({ ficha: { vistoEm: "2026-11-24T00:00:00.000Z" }, atividade })).toBe(2);
    expect(novidadesDe({ ficha: { vistoEm: "2026-11-27T00:00:00.000Z" }, atividade })).toBe(0);
  });

  it("conjunto nunca aberto neste aparelho não mostra número", () => {
    expect(novidadesDe({ ficha: {}, atividade })).toBe(0);
  });
});

describe("o vencimento de uma avulsa", () => {
  it("sem pagador e com o vencimento passado, é atraso no Hoje e atrasada na lista", async () => {
    const { todasAsDespesas } = await import("../nucleo/resumo.js");
    const panorama = panoramaCom([{ nome: "Aluguel do salão", valor: 300, pagou: "ana", entre: ["ana", "bia", "caio"] }]);
    const e = panorama[0].estado;
    e.itens[0].pagoPor = null;
    e.itens[0].vencimento = "2026-11-20";
    const atraso = hojeEmTudo(panorama, HOJE).find((ev) => ev.tipo === "atraso");
    expect(atraso).toMatchObject({ item: "d0", dias: 6 });
    expect(todasAsDespesas(e, null, HOJE).find((d) => d.id === "d0").status).toBe("atrasada");
  });

  it("sem vencimento, não vence: fica aberta", async () => {
    const { todasAsDespesas } = await import("../nucleo/resumo.js");
    const panorama = panoramaCom([{ nome: "Gelo", valor: 20, pagou: "ana", entre: ["ana", "bia"] }]);
    const e = panorama[0].estado;
    e.itens[0].pagoPor = null;
    expect(hojeEmTudo(panorama, HOJE).some((ev) => ev.tipo === "atraso")).toBe(false);
    expect(todasAsDespesas(e, null, HOJE).find((d) => d.id === "d0").status).toBe("aberta");
  });
});

describe("quantas pessoas no saldo", () => {
  const carne = (pagou) => panoramaCom([{ nome: "Carne", valor: 90, pagou, entre: ["ana", "bia", "caio"] }])[0];

  it("quem te deve e a quem você deve, pelas transferências em aberto", () => {
    expect(pessoasDoSaldo([carne("ana")])).toEqual({ devem: 2, devo: 0 });
    expect(pessoasDoSaldo([carne("bia")])).toEqual({ devem: 0, devo: 1 });
    expect(pessoasDoSaldo([])).toEqual({ devem: 0, devo: 0 });
  });

  it("a mesma pessoa em dois conjuntos conta uma vez; a transferência confirmada não conta", () => {
    expect(pessoasDoSaldo([carne("ana"), carne("ana")]).devem).toBe(2);
    const p = carne("ana");
    p.resumo.transferencias = p.resumo.transferencias.map((t, i) => ({ ...t, confirmada: i === 0 }));
    expect(pessoasDoSaldo([p]).devem).toBe(1);
  });
});
