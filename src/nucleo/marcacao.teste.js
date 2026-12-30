import { describe, expect, it } from "vitest";
import { comContasLigadas } from "./teste/conjuntoAntigo.js";
import { cicloPorId } from "./ciclos.js";
import { estadoInicial } from "./estadoInicial.js";
import { comMarcacao } from "./marcacao.js";
import { agendaDe, rotuloDaMarcacao } from "./agenda/marcacoes.js";
import { paraMotor } from "./traducao/conjunto.js";
import { calcular, diasContadosNaFatura, polaridadeDaPessoa } from "./adaptador.js";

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
    const fora = comMarcacao(e, e.moradores[0].id, "ausencia");
    expect(polaridadeDaPessoa(fora, fora.moradores[0])).toBe("ausencia");
    expect(fora.moradores[0].ausencias ?? []).toEqual([]);
    expect(fora.moradores[0].presencas).toEqual(["2026-06-29"]);
    const luz = cicloPorId(fora, "luz");
    expect(diasContadosNaFatura(fora.moradores[0], luz, fora.periodo, "ausencia")).toBe(30);
  });

  it("ida e volta devolve as mesmas estadias e as mesmas faltas", () => {
    const e = multi();
    e.moradores[0].presencas = dias("05", 3);
    e.moradores[0].ausencias = dias("20", 2);
    const volta = comMarcacao(comMarcacao(e, e.moradores[0].id, "ausencia"), e.moradores[0].id, "presenca");
    expect(volta.moradores[0].presencas).toEqual(dias("05", 3));
    expect(volta.moradores[0].ausencias).toEqual(dias("20", 2));
    expect(calcular(volta).moradores.map((m) => m.total)).toEqual(calcular(e).moradores.map((m) => m.total));
  });

  it("vale só para a pessoa: as outras seguem como marcavam, e cada uma conta do seu jeito", () => {
    const e = multi();
    const [a, b, c] = e.moradores;
    a.ausencias = dias("10", 3);
    b.presencas = dias("05", 6);
    const misto = comMarcacao(e, a.id, "ausencia");
    expect(misto.moradores.map((m) => polaridadeDaPessoa(misto, m))).toEqual(["ausencia", "presenca", "presenca"]);
    // A saiu 3 dias dos 30; B esteve 6; C não marcou nenhuma estadia.
    const motor = paraMotor(misto);
    expect(motor.moradores.map((m) => m.diasForaPorCiclo.luz)).toEqual([3, 24, 30]);
    // Dia 5: A (não faltou) e B (esteve). Dia 10: só B. Dia 20: só A.
    const noDia = (n) => motor.presencas.porCiclo.luz[n - 1];
    expect([noDia(5), noDia(10), noDia(20)]).toEqual([[a.id, b.id], [b.id], [a.id]]);
    expect(agendaDe(misto).filter((x) => x.moradorId !== c.id).map(rotuloDaMarcacao).filter((r) => r === "Falta")).toHaveLength(3);
  });

  it("quem não escolheu segue a marcação que o conjunto tinha", () => {
    const e = { ...multi(), marcacao: "ausencia" };
    expect(e.moradores.map((m) => polaridadeDaPessoa(e, m))).toEqual(["ausencia", "ausencia", "ausencia"]);
    const f = comMarcacao(e, e.moradores[1].id, "presenca");
    expect(f.moradores.map((m) => polaridadeDaPessoa(f, m))).toEqual(["ausencia", "presenca", "ausencia"]);
  });

  it("nos outros tipos a troca não faz nada", () => {
    const rep = estadoInicial("moradia", 2);
    expect(comMarcacao(rep, rep.moradores[0].id, "presenca")).toBe(rep);
  });
});
