import { describe, expect, it } from "vitest";
import { comContasLigadas } from "./teste/conjuntoAntigo.js";
import { cicloPorId } from "./ciclos.js";
import { estadoInicial } from "./estadoInicial.js";
import { comMarcacao } from "./marcacao.js";
import { calcular, diasContadosNaFatura, polaridadeDoConjunto } from "./adaptador.js";

/** Uma Multi de três pessoas, luz de 01/06 a 30/06. */
function multi() {
  const e = comContasLigadas(estadoInicial("multipro", 3));
  e.periodo = { mes: 6, ano: 2026 };
  const luz = cicloPorId(e, "luz");
  luz.janela = { de: "2026-06-01", ate: "2026-07-01" };
  luz.linhas = [{ id: "l1", nome: "Energia", quantidade: "300", valor: "300", comportamento: "consumo" }];
  cicloPorId(e, "agua").ativa = false;
  e.itens = [];
  return e;
}

const dias = (de, n) => Array.from({ length: n }, (_, i) => `2026-06-${String(Number(de) + i).padStart(2, "0")}`);

describe("na Multi, trocar estadia por falta", () => {
  it("não converte as marcas: cada lista guarda os dias marcados nela", () => {
    const e = multi();
    e.moradores[0].presencas = ["2026-06-29"];
    const fora = comMarcacao(e, "ausencia");
    expect(polaridadeDoConjunto(fora)).toBe("ausencia");
    // O 29 não vira falta: a lista de faltas fica como estava (vazia).
    expect(fora.moradores[0].ausencias ?? []).toEqual([]);
    expect(fora.moradores[0].presencas).toEqual(["2026-06-29"]);
    const luz = cicloPorId(fora, "luz");
    // Sem falta marcada, conta o mês inteiro.
    expect(diasContadosNaFatura(fora.moradores[0], luz, fora.periodo, "ausencia")).toBe(30);
  });

  it("ida e volta devolve as mesmas estadias e as mesmas faltas", () => {
    const e = multi();
    e.moradores[0].presencas = dias("05", 3);
    e.moradores[0].ausencias = dias("20", 2);
    const volta = comMarcacao(comMarcacao(e, "ausencia"), "presenca");
    expect(volta.moradores[0].presencas).toEqual(dias("05", 3));
    expect(volta.moradores[0].ausencias).toEqual(dias("20", 2));
    expect(calcular(volta).moradores.map((m) => m.total)).toEqual(calcular(e).moradores.map((m) => m.total));
  });

  it("nos outros tipos a troca não faz nada", () => {
    const rep = estadoInicial("moradia", 2);
    expect(comMarcacao(rep, "presenca")).toBe(rep);
  });
});
