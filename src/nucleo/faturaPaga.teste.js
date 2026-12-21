import { describe, expect, it } from "vitest";
import { acertoDe } from "./acerto.js";
import { calcular } from "./adaptador.js";
import { marcarComoPaga } from "./acertoRapido.js";
import { cicloPorId } from "./ciclos.js";
import { divisaoDaDespesa } from "./divisaoDaDespesa.js";
import { estadoInicial } from "./estadoInicial.js";
import { migrarEstado, sanear } from "./persistencia.js";
import { atrasosDe, balancoDasDespesas, todasAsDespesas } from "./resumo.js";

const HOJE = "2026-06-20";

/** Uma casa de dois, com a luz de R$ 200 que venceu ontem e tem Ana em Quem paga. */
function casa(pago) {
  const e = estadoInicial("moradia", 2);
  e.periodo = { mes: 6, ano: 2026 };
  e.itens = [];
  cicloPorId(e, "agua").ativa = false;
  const luz = cicloPorId(e, "luz");
  Object.assign(luz, { ativa: true, janela: { de: "2026-06-01", ate: "2026-07-01" }, vencimento: "2026-06-19", pagoPor: e.moradores[0].id });
  luz.linhas = [{ id: "l1", nome: "Energia", quantidade: "100", valor: "200", comportamento: "consumo" }];
  if (pago !== undefined) luz.pagoEm = pago;
  return e;
}

function ver(e) {
  const r = calcular(e);
  return {
    status: todasAsDespesas(e, r, HOJE).find((d) => d.id === "luz").status,
    balanco: balancoDasDespesas(e, r, HOJE),
    atrasos: atrasosDe(e, HOJE).length,
    transferencias: divisaoDaDespesa(e, r, "ciclica", "luz").transferencias.length,
    adiantou: acertoDe(e, r).centralizadas.length,
  };
}

const PAGA = { status: "paga", atrasos: 0, transferencias: 1, adiantou: 1 };

describe("a fatura só está paga com a data em Pago", () => {
  it("em branco, está pendente em tudo: status, saldos, atraso e transferências", () => {
    const v = ver(sanear(casa(null)));
    expect(v).toMatchObject({ status: "atrasada", atrasos: 1, transferencias: 0, adiantou: 0 });
    expect(v.balanco).toMatchObject({ aberto: 200, pago: 0 });
  });

  it("com a data, está paga; marcar como paga põe a data", () => {
    expect(ver(sanear(casa("2026-06-18T12:00:00.000Z")))).toMatchObject(PAGA);
    const e = casa(null);
    expect(ver(marcarComoPaga(e, "ciclica", "luz", e.moradores[0].id))).toMatchObject(PAGA);
  });

  it("a que já estava paga antes da regra, sem data guardada, continua paga ao salvar e abrir", () => {
    const antiga = sanear(migrarEstado(casa(null), 14));
    expect(ver(antiga)).toMatchObject(PAGA);
    expect(ver(sanear(JSON.parse(JSON.stringify(antiga))))).toMatchObject(PAGA);
  });
});
