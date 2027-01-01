import { describe, expect, it } from "vitest";
import { calcular } from "./adaptador.js";
import { faturaComoAnterior } from "./ciclos.js";
import { estadoDeCriacao } from "./estadoInicial.js";
import { fecharPeriodo } from "./periodos.js";
import { sanear } from "./persistencia.js";

const casa = (fatura = {}) => {
  const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia"] });
  e.periodo = { mes: 11, ano: 2026 };
  const [ana, bia] = e.moradores.map((m) => m.id);
  e.ciclos = e.ciclos.map((c) =>
    c.id !== "luz"
      ? c
      : {
          ...c,
          ativa: true,
          divisao: "calculadora",
          rateio: "cotas",
          cotas: { [ana]: "2" },
          participantes: [ana, bia],
          pagoPor: bia,
          pagoEm: "2026-11-20T12:00:00.000Z",
          vencimento: "2026-10-31",
          janela: { de: "2026-10-20", ate: "2026-11-20" },
          linhas: c.linhas.map((l, i) => (i === 0 ? { ...l, valor: "100", quantidade: "50" } : l)),
          ...fatura,
        },
  );
  return { e, ana, bia };
};
const luz = (e) => e.ciclos.find((c) => c.id === "luz");

describe("a recorrente no período seguinte", () => {
  it("guarda quem paga, quem divide, como, o vencimento e onde a leitura parou; os valores não", () => {
    const { e, ana, bia } = casa();
    const depois = sanear(fecharPeriodo(e, calcular(e), "2026-12-01T10:00:00.000Z"));
    const c = luz(depois);
    expect(c).toMatchObject({ divisao: "calculadora", rateio: "cotas", cotas: { [ana]: "2" }, participantes: [ana, bia], pagoPor: null });
    expect(c.linhas[0].valor).toBe("");
    expect(faturaComoAnterior(c, { inicio: "2026-12-01", moradores: depois.moradores })).toEqual({ pagoPor: bia, vencimento: "2026-12-31", de: "2026-11-20" });
  });

  it("um período sem fatura não apaga o de antes, mas a leitura não se adivinha", () => {
    const { e, bia } = casa();
    const um = fecharPeriodo(e, calcular(e), "2026-12-01T10:00:00.000Z");
    const dois = fecharPeriodo(um, calcular(um), "2026-12-31T10:00:00.000Z");
    expect(faturaComoAnterior(luz(dois), { inicio: "2027-02-01", moradores: dois.moradores })).toMatchObject({ pagoPor: bia, de: null });
  });

  it("quem saiu do conjunto não volta como pagador; a primeira fatura não tem anterior", () => {
    const { e } = casa();
    const depois = fecharPeriodo(e, calcular(e));
    expect(faturaComoAnterior(luz(depois), { inicio: "2026-12-01", moradores: [] }).pagoPor).toBeNull();
    expect(faturaComoAnterior(luz(e), { inicio: "2026-11-01", moradores: e.moradores })).toBeNull();
  });
});
