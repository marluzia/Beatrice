import { beforeEach, describe, expect, it } from "vitest";
import { rateiosDoItem } from "./adaptador.js";
import { modoDe } from "./modos.js";

const EVENTO = modoDe("evento");
const MORADIA = modoDe("moradia");

const item = (extra = {}) => ({
  id: "i1", nome: "Churrasco", especie: "reais", valor: "120",
  rateio: "igual", rateios: ["igual", "dias", "uso"],
  usosPorPessoa: {}, porcentagens: {}, valores: {},
  data: null, ate: null, pagoPor: null, eventos: [], participantes: ["m1"],
  ...extra,
});

beforeEach(() => window.localStorage.clear());

// Num evento ninguém mora em lugar nenhum: não há ciclo nem dia contado, e as
// divisões por tempo não teriam de onde tirar peso.
describe("evento não oferece divisão por tempo", () => {
  it("por dias e por presença não aparecem", () => {
    const oferecidas = rateiosDoItem(item(), EVENTO);
    expect(oferecidas).not.toContain("dias");
    expect(oferecidas).not.toContain("presenca");
  });

  it("as outras continuam todas lá", () => {
    const oferecidas = rateiosDoItem(item(), EVENTO);
    for (const r of ["igual", "uso", "horas", "porcentagem", "valor"]) {
      expect(oferecidas, r).toContain(r);
    }
  });

  it("numa moradia elas continuam disponíveis", () => {
    const oferecidas = rateiosDoItem(item(), MORADIA);
    expect(oferecidas).toContain("dias");
    expect(oferecidas).toContain("presenca");
  });

  it("sem modo informado, nada é escondido", () => {
    expect(rateiosDoItem(item())).toContain("dias");
  });

  // Esconder a regra em vigor deixaria a barra sem nada marcado.
  it("item antigo já dividido por dias ainda mostra a regra dele", () => {
    const oferecidas = rateiosDoItem(item({ rateio: "dias" }), EVENTO);
    expect(oferecidas[0]).toBe("dias");
    expect(oferecidas.filter((r) => r === "dias")).toHaveLength(1);
  });
});
