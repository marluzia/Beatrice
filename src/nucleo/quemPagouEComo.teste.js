import { expect, it } from "vitest";
import { quemPagouEComo } from "./resumo.js";

it("o subtítulo da despesa diz quem pagou e como se divide", () => {
  const estado = { moradores: [{ id: "a", nome: "Ana" }, { id: "b", nome: "Bia" }] };
  const diz = (d) => quemPagouEComo(estado, { participantes: ["a", "b"], ...d });
  expect(diz({ pagoPor: "a", regra: "igual" })).toBe("Ana pagou por igual");
  expect(diz({ pagoPor: "b", regra: "cotas" })).toBe("Bia pagou por cotas");
  expect(diz({ pagoPor: "a", regra: "porcentagem" })).toBe("Ana pagou por percentual");
  expect(diz({ pagoPor: "a", regra: "registros" })).toBe("Ana pagou pelos registros");
  expect(diz({ pagoPor: null, regra: "igual" })).toBe("Ninguém pagou · por igual");
  expect(diz({ pagoPor: "a", regra: "igual", participantes: ["a"] })).toBe("Ana pagou só para si");
});
