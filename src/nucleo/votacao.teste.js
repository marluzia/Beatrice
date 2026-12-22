import { describe, expect, it } from "vitest";
import { estadoDeCriacao } from "./estadoInicial.js";
import { calcular } from "./adaptador.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { rolarPeriodos } from "./periodos.js";
import { periodoDetalhado } from "./retrato.js";
import { sanear } from "./persistencia.js";
import { cessoesEmAberto, conferirCessoes, perguntasPara, responderCessao } from "./votacao.js";

/** R$ 100 entre três, pagos pela Ana, com o período já vencido: falta um centavo. */
function vencido(mudar = (e) => e) {
  const e = estadoDeCriacao({ modo: "moradia", voce: "Ana", convidados: ["Bia", "Caio"] });
  const ids = e.moradores.map((m) => m.id);
  e.periodo = { mes: 11, ano: 2026 };
  e.corte = { de: "2026-11-01", ate: "2026-12-01" };
  e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: false }));
  e.itens = [{ ...criarItem(modeloPorChave("outra"), ids), id: "gas", nome: "Gás", especie: "reais", valor: "100", rateio: "igual", pagoPor: ids[0], data: "2026-11-10" }];
  return { ids, e: sanear(rolarPeriodos(mudar(e, ids), calcular, "2026-12-02")) };
}
const levadas = (e) => e.itens.filter((i) => i.transportada).map((i) => i.valor);
const fechado = (e) => e.periodosFechados[0];

describe("o período que fecha sozinho com centavo sem dono", () => {
  it("pergunta a todos, e as transferências esperam", () => {
    const { e, ids } = vencido();
    expect(cessoesEmAberto(e)).toHaveLength(1);
    for (const id of ids) expect(perguntasPara(e, id)).toHaveLength(1);
    expect(fechado(e).transferencias).toEqual([]);
    expect(levadas(e)).toEqual([]);
    expect(periodoDetalhado(e, calcular(e), fechado(e).id, {}).emAberto).toBe(true);
  });

  it("não pergunta nada quando a divisão fecha, ou quando já se escolheu quem cede", () => {
    expect(cessoesEmAberto(vencido((e) => ({ ...e, itens: [{ ...e.itens[0], valor: "90" }] })).e)).toEqual([]);
    const { e } = vencido((x, ids) => ({ ...x, quemCede: ids[1] }));
    expect(cessoesEmAberto(e)).toEqual([]);
    expect(levadas(e).sort()).toEqual(["33,33", "33,34"]);
  });

  it("o primeiro sim cede: a parte muda e as transferências entram no período aberto", () => {
    const { e, ids } = vencido();
    const depois = responderCessao(responderCessao(e, fechado(e).id, ids[0], false), fechado(e).id, ids[2], true);
    expect(fechado(depois).cessao).toMatchObject({ quem: ids[2], porUltimo: false });
    expect(fechado(depois).porPessoa).toEqual({ [ids[0]]: 3333, [ids[1]]: 3333, [ids[2]]: 3334 });
    expect(levadas(depois).sort()).toEqual(["33,33", "33,34"]);
    expect(depois.itens.filter((i) => i.transportada).every((i) => i.data === "2026-12-01" && i.pagoPor === ids[0])).toBe(true);
    const d = periodoDetalhado(depois, calcular(depois), fechado(depois).id, {});
    expect(d.emAberto).toBe(false);
    expect(d.pessoas.reduce((s, p) => s + p.saldo, 0)).toBe(0);
    // Decidido, ninguém mais é perguntado, e responder de novo não muda nada.
    expect(perguntasPara(depois, ids[1])).toEqual([]);
    expect(responderCessao(depois, fechado(depois).id, ids[1], true)).toBe(depois);
  });

  it("se todos dizem não, o último a responder cede, sem precisar responder", () => {
    const { e, ids } = vencido();
    const um = responderCessao(e, fechado(e).id, ids[1], false);
    expect(fechado(um).cessao.quem).toBeNull();
    expect(perguntasPara(um, ids[1])).toEqual([]);
    const dois = responderCessao(um, fechado(e).id, ids[0], false);
    expect(fechado(dois).cessao).toMatchObject({ quem: ids[2], porUltimo: true });
    expect(levadas(dois)).toHaveLength(2);
  });

  it("quem sai do conjunto não segura a decisão", () => {
    const { e, ids } = vencido();
    const um = responderCessao(e, fechado(e).id, ids[0], false);
    const sem = conferirCessoes({ ...um, moradores: um.moradores.filter((m) => m.id !== ids[2]) });
    expect(fechado(sem).cessao.quem).toBe(ids[1]);
  });
});
