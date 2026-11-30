import { describe, expect, it } from "vitest";
import { confirmarTransferencia, diasDeAtraso, marcarComoPaga, porAtraso } from "./acertoRapido.js";

describe("o acerto rápido", () => {
  const hoje = "2026-11-30";

  it("o atraso conta do vencimento ou, sem ele, do dia agendado", () => {
    expect(diasDeAtraso({ vencimento: "2026-11-25" }, hoje)).toBe(5);
    expect(diasDeAtraso({ dia: "2026-11-28" }, hoje)).toBe(2);
    expect(diasDeAtraso({ vencimento: "2026-12-05", dia: "2026-11-01" }, hoje)).toBe(0);
    expect(diasDeAtraso({}, hoje)).toBe(0);
  });

  it("o mais atrasado primeiro; empatado, o lançado antes", () => {
    const lista = [
      { nome: "novo", quando: "2026-11-20" },
      { nome: "atrasado", vencimento: "2026-11-10", quando: "2026-11-29" },
      { nome: "velho", quando: "2026-11-02" },
    ];
    expect(porAtraso(lista, hoje).map((d) => d.nome)).toEqual(["atrasado", "velho", "novo"]);
  });

  it("marca a despesa como paga e confirma a transferência, sem mexer no resto", () => {
    const e = { itens: [{ id: "a" }, { id: "b" }], ciclos: [{ id: "c" }] };
    expect(marcarComoPaga(e, "avulsa", "a", "m1").itens).toEqual([{ id: "a", pagoPor: "m1" }, { id: "b" }]);
    expect(marcarComoPaga(e, "ciclica", "c", "m1", "2026-11-30T10:00:00Z").ciclos[0]).toEqual({ id: "c", pagoPor: "m1", pagoEm: "2026-11-30T10:00:00Z" });
    const feito = confirmarTransferencia({}, "k", true, "x");
    expect(feito.pagamentos).toEqual({ k: { em: "x" } });
    expect(confirmarTransferencia(feito, "k", false).pagamentos).toEqual({});
  });
});
