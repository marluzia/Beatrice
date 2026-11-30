import { beforeEach, describe, expect, it } from "vitest";
import {
  carregarConjunto,
  conjuntoAtual,
  criarConjunto,
  definirConjuntoAtual,
  exportarConjunto,
  importarConjunto,
  listarConjuntos,
  removerConjunto,
  renomearConjunto,
  salvarConjunto,
} from "./persistencia.js";
import { estadoInicial } from "./estadoInicial.js";

beforeEach(() => window.localStorage.clear());

describe("várias casas no mesmo navegador", () => {
  it("começa sem casa nenhuma", () => {
    expect(listarConjuntos()).toEqual([]);
    expect(conjuntoAtual()).toBeNull();
  });

  it("guarda cada casa separada, com o próprio modo", () => {
    const serra = criarConjunto("República da Serra", estadoInicial("moradia"));
    const buzios = criarConjunto("Casa de Búzios", estadoInicial("multipro"));

    expect(listarConjuntos()).toHaveLength(2);
    expect(carregarConjunto(serra).modo).toBe("moradia");
    expect(carregarConjunto(buzios).modo).toBe("multipro");
  });

  it("salvar uma casa não encosta na outra", () => {
    const serra = criarConjunto("Serra", estadoInicial("moradia"));
    const buzios = criarConjunto("Búzios", estadoInicial("multipro"));

    const estado = carregarConjunto(serra);
    estado.moradores[0].nome = "Marialuzia";
    salvarConjunto(serra, estado);

    expect(carregarConjunto(serra).moradores[0].nome).toBe("Marialuzia");
    expect(carregarConjunto(buzios).moradores[0].nome).toBe("");
  });

  it("a ficha do painel acompanha o estado salvo", () => {
    const id = criarConjunto("Serra", estadoInicial("moradia", 3));

    const estado = carregarConjunto(id);
    estado.moradores.push({ id: "extra", nome: "Nova", diasFora: "", ausencias: [] });
    estado.periodo = { mes: 7, ano: 2027 };
    salvarConjunto(id, estado);

    const ficha = listarConjuntos().find((c) => c.id === id);
    expect(ficha.pessoas).toBe(4);
    expect(ficha.mes).toBe(7);
    expect(ficha.ano).toBe(2027);
  });

  it("renomeia sem tocar no estado", () => {
    const id = criarConjunto("Sem nome", estadoInicial("moradia"));
    renomearConjunto(id, "República da Serra");

    expect(listarConjuntos().find((c) => c.id === id).nome).toBe("República da Serra");
    expect(carregarConjunto(id)).not.toBeNull();
  });

  it("nome em branco não apaga o nome que já existia", () => {
    const id = criarConjunto("Serra", estadoInicial("moradia"));
    renomearConjunto(id, "   ");
    expect(listarConjuntos().find((c) => c.id === id).nome).toBe("Serra");
  });

  it("apagar tira a casa e o estado dela", () => {
    const id = criarConjunto("Serra", estadoInicial("moradia"));
    removerConjunto(id);

    expect(listarConjuntos()).toHaveLength(0);
    expect(carregarConjunto(id)).toBeNull();
  });

  it("apagar a casa aberta deixa o painel sem casa atual", () => {
    const id = criarConjunto("Serra", estadoInicial("moradia"));
    expect(conjuntoAtual()).toBe(id);

    removerConjunto(id);
    expect(conjuntoAtual()).toBeNull();
  });

  it("a casa atual some se ela deixou de existir", () => {
    const id = criarConjunto("Serra", estadoInicial("moradia"));
    definirConjuntoAtual(id);
    removerConjunto(id);
    expect(conjuntoAtual()).toBeNull();
  });

  it("casa que não existe carrega como null em vez de explodir", () => {
    expect(carregarConjunto("c-inventada")).toBeNull();
    expect(carregarConjunto(null)).toBeNull();
  });
});

describe("levar a casa para fora do navegador", () => {
  it("exporta e importa sem perder nada", () => {
    const id = criarConjunto("Serra", estadoInicial("moradia"));
    const estado = carregarConjunto(id);
    estado.moradores[0].nome = "Marialuzia";
    salvarConjunto(id, estado);

    const texto = exportarConjunto(id);
    const voltou = importarConjunto(texto);

    expect(voltou).not.toBeNull();
    expect(voltou).not.toBe(id);
    expect(carregarConjunto(voltou).moradores[0].nome).toBe("Marialuzia");
    expect(listarConjuntos()).toHaveLength(2);
  });

  it("arquivo que não é casa não vira casa", () => {
    expect(importarConjunto("{não é json")).toBeNull();
    expect(importarConjunto(JSON.stringify({ qualquer: "coisa" }))).toBeNull();
    expect(listarConjuntos()).toHaveLength(0);
  });
});

describe("a casa única que existia antes (v4 → v5)", () => {
  const casaAntiga = () => {
    const estado = estadoInicial("moradia");
    estado.moradores[0].nome = "Quem já usava";
    delete estado.modo; // v4 não sabia de modo
    return estado;
  };

  it("vira a primeira casa do índice, sem perder conteúdo", () => {
    window.localStorage.setItem(
      "cdr:casa",
      JSON.stringify({ versao: 4, estado: casaAntiga() }),
    );

    const casas = listarConjuntos();
    expect(casas).toHaveLength(1);
    expect(casas[0].modo).toBe("moradia");
    expect(carregarConjunto(casas[0].id).moradores[0].nome).toBe("Quem já usava");
  });

  it("a chave antiga sai do caminho e a casa fica aberta", () => {
    window.localStorage.setItem(
      "cdr:casa",
      JSON.stringify({ versao: 4, estado: casaAntiga() }),
    );

    const casas = listarConjuntos();
    expect(window.localStorage.getItem("cdr:casa")).toBeNull();
    expect(conjuntoAtual()).toBe(casas[0].id);
  });

  it("a adoção acontece uma vez só", () => {
    window.localStorage.setItem(
      "cdr:casa",
      JSON.stringify({ versao: 4, estado: casaAntiga() }),
    );

    listarConjuntos();
    listarConjuntos();
    listarConjuntos();

    expect(listarConjuntos()).toHaveLength(1);
  });

  it("chave antiga corrompida não impede o app de abrir", () => {
    window.localStorage.setItem("cdr:casa", "{lixo");
    expect(listarConjuntos()).toEqual([]);
  });
});

describe("v11 → v12: os cinco tipos", () => {
  it("a Multipropriedade gravada como `temporada` vira `multipro`", async () => {
    const { migrarEstado } = await import("./persistencia.js");
    const velho = { ...estadoInicial("multipro"), modo: "temporada" };
    expect(migrarEstado(velho, 11).modo).toBe("multipro");
  });

  it("o evento longo vira Temporada, e o evento curto continua evento", async () => {
    const { migrarEstado } = await import("./persistencia.js");
    const longo = { ...estadoInicial("evento"), eventoLongo: true };
    const curto = { ...estadoInicial("evento"), eventoLongo: false };
    expect(migrarEstado(longo, 11).modo).toBe("temporada");
    expect(migrarEstado(longo, 11).eventoLongo).toBe(false);
    expect(migrarEstado(curto, 11).modo).toBe("evento");
  });

  it("v13 → v14: as estadias de uma temporada viram as faltas dos outros dias do período", async () => {
    const { migrarEstado } = await import("./persistencia.js");
    const e = { ...estadoInicial("temporada", 2), periodo: { mes: 7, ano: 2026 }, corte: { de: "2026-07-01", ate: "2026-07-04" } };
    e.moradores[0].presencas = ["2026-07-01", "2026-07-02", "2026-07-03"];
    e.moradores[1].presencas = ["2026-07-02"];
    const migrado = migrarEstado(e, 13);
    expect(migrado.moradores[0].ausencias).toEqual([]);
    expect(migrado.moradores[1].ausencias).toEqual(["2026-07-01", "2026-07-03"]);
    // Sem nenhuma estadia, nada muda; e a Multi continua marcando estadia.
    expect(migrarEstado({ ...estadoInicial("temporada", 2), periodo: { mes: 7, ano: 2026 } }, 13).moradores[0].ausencias ?? []).toEqual([]);
    const multi = { ...estadoInicial("multipro", 2), periodo: { mes: 7, ano: 2026 } };
    multi.moradores[0].presencas = ["2026-07-02"];
    expect(migrarEstado(multi, 13).moradores[0].presencas).toEqual(["2026-07-02"]);
  });

  it("a ficha do painel acompanha a troca de chave", () => {
    const velho = { ...estadoInicial("multipro"), modo: "temporada" };
    window.localStorage.setItem("ceder:conjunto:c-x", JSON.stringify({ versao: 11, estado: velho }));
    window.localStorage.setItem(
      "ceder:conjuntos",
      JSON.stringify({ versao: 11, atual: null, conjuntos: [{ id: "c-x", nome: "Búzios", modo: "temporada" }] }),
    );
    expect(listarConjuntos()[0].modo).toBe("multipro");
    expect(carregarConjunto("c-x").modo).toBe("multipro");
  });
});

describe("as edições ficam guardadas", () => {
  it("guarda a edição com quem, quando e o que mudou, e descarta o que não tem forma", () => {
    const estado = estadoInicial();
    estado.edicoes = [
      {
        id: "ed1",
        ref: { tipo: "avulsa", id: "i1" },
        nome: "Gás",
        mudancas: [{ campo: "Valor", antes: "R$ 80,00", depois: "R$ 95,00" }, null],
        lancadoPor: "m1",
        lancadoEm: "2026-11-22T18:00:00.000Z",
      },
      { id: "sem-ref" },
      null,
    ];
    const id = criarConjunto("Casa", estado);
    const volta = carregarConjunto(id);
    expect(volta.edicoes).toEqual([
      {
        id: "ed1",
        ref: { tipo: "avulsa", id: "i1" },
        nome: "Gás",
        mudancas: [{ campo: "Valor", antes: "R$ 80,00", depois: "R$ 95,00" }],
        lancadoPor: "m1",
        lancadoEm: "2026-11-22T18:00:00.000Z",
      },
    ]);
  });

  it("conjunto antigo, sem edições, abre com a lista vazia", () => {
    const estado = estadoInicial();
    delete estado.edicoes;
    const id = criarConjunto("Antigo", estado);
    expect(carregarConjunto(id).edicoes).toEqual([]);
  });
});
