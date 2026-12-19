import { describe, expect, it } from "vitest";
import { aceitaOTipo } from "./lancarEm.js";
import { estadoDeCriacao } from "./estadoInicial.js";

const conjunto = (modo, convidados) => ({ ...estadoDeCriacao({ modo, voce: "Ana", convidados }), itens: [] });

describe("Lançar pelo +: que conjunto recebe o lançamento", () => {
  it("a cíclica não cabe num evento; a avulsa e o lembrete cabem em qualquer um aberto", () => {
    const evento = conjunto("evento", ["Bia"]);
    const casa = conjunto("moradia", ["Bia"]);
    expect(aceitaOTipo(evento, "despesa", { ciclica: true })).toBe(false);
    expect(aceitaOTipo(casa, "despesa", { ciclica: true })).toBe(true);
    expect(aceitaOTipo(evento, "despesa")).toBe(true);
    expect(aceitaOTipo(evento, "lembrete")).toBe(true);
    expect(aceitaOTipo({ ...evento, encerrado: { em: "2026-12-01" } }, "lembrete")).toBe(false);
  });

  it("sem item registrável, o conjunto não recebe registro", () => {
    expect(aceitaOTipo(conjunto("moradia", ["Bia"]), "registro")).toBe(false);
  });
});
