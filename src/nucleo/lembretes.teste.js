import { describe, expect, it } from "vitest";
import { ALTURA_MAXIMA_DO_BILHETE, alturaDoBilhete, colunasDoQuadro, dataAgendada, lembreteParaMim, noQuadro, registrosDaNota, vinculosNosRegistros } from "./lembretes.js";
import { sanear } from "./persistencia.js";
import { estadoDeCriacao } from "./estadoInicial.js";
import { eventosDoDia } from "./resumo.js";

describe("as datas de um lembrete", () => {
  it("a data agendada é a da agenda; sem ela, vale o dia do lançamento", () => {
    expect(dataAgendada({ data: "2026-12-01", lancadoEm: "2026-11-26T10:00:00Z" })).toBe("2026-12-01");
    expect(dataAgendada({ data: null, lancadoEm: "2026-11-26T10:00:00Z" })).toBe("2026-11-26");
    expect(dataAgendada({ criadoEm: "2026-11-20T10:00:00Z" })).toBe("2026-11-20");
  });

  it("sem data agendada, o lembrete aparece na agenda no dia em que foi lançado", () => {
    const e = estadoDeCriacao({ modo: "evento", voce: "Ana" });
    e.lembretes = [{ id: "l1", tipo: "nota", texto: "Gelo", data: null, lancadoEm: "2026-11-26T10:00:00Z", pessoas: [] }];
    expect(eventosDoDia(e, "2026-11-26").map((ev) => ev.tipo)).toContain("lembrete");
    expect(eventosDoDia(e, "2026-11-27").map((ev) => ev.tipo)).not.toContain("lembrete");
  });
});

describe("as pessoas marcadas", () => {
  it("o lembrete é de quem foi marcado; sem ninguém, de todos", () => {
    expect(lembreteParaMim({ pessoas: ["a"] }, "a")).toBe(true);
    expect(lembreteParaMim({ pessoas: ["a"] }, "b")).toBe(false);
    expect(lembreteParaMim({ pessoas: [] }, "b")).toBe(true);
  });

  it("sanear guarda as pessoas e tira o vínculo antigo da nota", () => {
    const e = estadoDeCriacao({ modo: "evento", voce: "Ana" });
    e.lembretes = [{ id: "l1", tipo: "nota", texto: "x", pessoas: ["m1", 3], registro: "i1", criadoEm: "2026-11-26T10:00:00Z" }];
    const [l] = sanear(e).lembretes;
    expect(l.pessoas).toEqual(["m1"]);
    expect(l).not.toHaveProperty("registro");
  });
});

describe("o vínculo mora no registro", () => {
  const notas = [{ id: "n1", tipo: "nota" }];
  const itens = [{ id: "i1", registrosDeUso: [{ id: "r1", data: "2026-11-10" }, { id: "r2", data: "2026-11-11" }] }];

  it("a nota antiga que apontava para um item passa para o registro daquele dia", () => {
    const [item] = vinculosNosRegistros(itens, [{ id: "n1", tipo: "nota", registro: "i1", data: "2026-11-10" }], notas);
    expect(item.registrosDeUso.map((r) => r.nota ?? null)).toEqual(["n1", null]);
  });

  it("vínculo para uma nota que não existe mais some", () => {
    const [item] = vinculosNosRegistros([{ id: "i1", registrosDeUso: [{ id: "r1", nota: "sumiu" }] }], [], notas);
    expect(item.registrosDeUso[0]).not.toHaveProperty("nota");
  });

  it("a nota sabe quais registros apontam para ela", () => {
    const estado = { itens: [{ id: "i1", nome: "Lavadora", registrosDeUso: [{ id: "r1", nota: "n1" }, { id: "r2" }] }] };
    expect(registrosDaNota(estado, "n1").map((x) => x.registro.id)).toEqual(["r1"]);
  });
});

describe("o registro aponta para qualquer lembrete", async () => {
  const { notasDe, notaDoRegistro, tituloDoLembrete, MAXIMO_DO_LEMBRETE } = await import("./lembretes.js");
  const estado = {
    lembretes: [
      { id: "n1", tipo: "nota", texto: "Gás acabou" },
      { id: "l1", tipo: "lista", titulo: "Mercado", itens: [] },
    ],
  };

  it("listas e notas podem ser vinculadas, cada uma pelo seu título", () => {
    expect(notasDe(estado).map(tituloDoLembrete)).toEqual(["Gás acabou", "Mercado"]);
    expect(notaDoRegistro(estado, { nota: "l1" })?.id).toBe("l1");
  });

  it("títulos e textos de lembrete vão até 50 caracteres", () => {
    expect(MAXIMO_DO_LEMBRETE).toBe(50);
  });
});

describe("o quadro de fixados", () => {
  const bilhete = (titulo, i) => ({ chave: `b${i}`, titulo, detalhe: null });

  it("cada bilhete tem a altura do que tem escrito", () => {
    expect(alturaDoBilhete({ titulo: "Gás" })).toBeLessThan(alturaDoBilhete({ titulo: "x".repeat(50) }));
    expect(alturaDoBilhete({ titulo: "x".repeat(50), detalhe: "02/11" })).toBe(ALTURA_MAXIMA_DO_BILHETE);
  });

  it("fechado, mostra no máximo oito bilhetes, mesmo os curtos; aberto, todos", () => {
    const cheios = Array.from({ length: 9 }, (_, i) => bilhete("x".repeat(50), i));
    expect(colunasDoQuadro(cheios.slice(0, 8)).escondidos).toBe(0);
    expect(colunasDoQuadro(cheios).escondidos).toBe(1);
    expect(colunasDoQuadro(cheios, true).colunas.flat()).toHaveLength(9);
    const curtos = Array.from({ length: 10 }, (_, i) => bilhete("Gás", i));
    expect(colunasDoQuadro(curtos).escondidos).toBe(2);
  });

  it("o registro fixado entra como nota azul: a data, o item e quem lançou", () => {
    const estado = {
      lembretes: [],
      itens: [{ id: "maq", nome: "Máquina", registrosDeUso: [{ id: "u1", data: "2026-11-02", fixado: true, lancadoPor: "m1", lancadoEm: "2026-11-02T10:00:00Z" }, { id: "u2", data: "2026-11-03" }] }],
    };
    expect(noQuadro(estado)).toEqual([
      expect.objectContaining({ cor: "azul", titulo: "Máquina", detalhe: "02/11", por: "m1", ref: { tipo: "registro", item: "maq", id: "u1" } }),
    ]);
  });
});
