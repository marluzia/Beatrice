import { describe, expect, it } from "vitest";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { aceitaOTipo, faltaParaRegistrar } from "./lancarEm.js";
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

  it("diz o que falta no item para se lançar registro nele", () => {
    const casa = conjunto("moradia", ["Bia"]);
    const com = (ativas) => ({ ...casa, ciclos: casa.ciclos.map((c) => ({ ...c, ativa: ativas.includes(c.id) })) });
    const maquina = (porUsoPorCiclo) => ({ ...criarItem(modeloPorChave("maquina")), porUsoPorCiclo });
    expect(faltaParaRegistrar(maquina({}), com([]))).toBe("a conta de onde ele puxa");
    expect(faltaParaRegistrar(maquina({ luz: "", agua: "" }), com([]))).toBe("o gasto de cada uso");
    // Basta o gasto das contas ativadas; sem nenhuma ativada, um deles.
    expect(faltaParaRegistrar(maquina({ luz: "0,5", agua: "" }), com([]))).toBeNull();
    expect(faltaParaRegistrar(maquina({ luz: "0,5", agua: "" }), com(["luz"]))).toBeNull();
    expect(faltaParaRegistrar(maquina({ luz: "0,5", agua: "" }), com(["luz", "agua"]))).toBe("o gasto de cada uso");
    const lancha = criarItem(modeloPorChave("embarcacao"));
    expect(faltaParaRegistrar({ ...lancha, precos: { hora: "180", dia: "" } }, casa)).toBe("o preço");
    expect(faltaParaRegistrar({ ...lancha, precos: { hora: "180" } }, casa)).toBeNull();
  });
});
