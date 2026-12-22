import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cicloPorId } from "../nucleo/ciclos.js";
import { limitesDaTemporada, somarDias } from "../nucleo/agenda/datas.js";
import { hojeISO } from "../nucleo/resumo.js";
import { useCDR } from "./useCDR.js";
import { modeloPorChave } from "../nucleo/catalogo.js";

// O programa abre no painel. Os casos daqui trabalham dentro de uma república
// recém-criada, com luz e água ligadas (o conjunto novo nasce com elas
// desligadas).
const abrirPainel = () => renderHook(() => useCDR());

const montar = () => {
  const montado = abrirPainel();
  act(() => montado.result.current.acoes.novoConjunto("Teste", "moradia", 3));
  const { corte, periodo, ciclos } = montado.result.current.estado;
  act(() => montado.result.current.acoes.restaurarPeriodo({ corte, periodo, ciclos: ciclos.map((c) => ({ ...c, ativa: true })) }));
  return montado;
};

const entram = (montado, quantas) => {
  for (let i = 0; i < quantas; i += 1) act(() => montado.result.current.acoes.adicionarPessoa(`Pessoa nova ${i + 1}`));
};

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
});

describe("moradores", () => {
  it("abre com três moradores e itens de partida", () => {
    const { result } = montar();
    expect(result.current.estado.moradores).toHaveLength(3);
    expect(result.current.estado.itens.length).toBeGreaterThan(0);
  });

  it("quem entra depois passa a participar dos itens que já existiam", () => {
    const montado = montar();
    entram(montado, 2);
    const { result } = montado;

    const ids = result.current.estado.moradores.map((m) => m.id);
    expect(ids).toHaveLength(5);
    for (const item of result.current.estado.itens) {
      expect(item.participantes.sort()).toEqual([...ids].sort());
    }
  });

  it("quem sai é apagado de todos os itens", () => {
    const { result } = montar();
    const saiu = result.current.estado.moradores[2].id;

    act(() => result.current.acoes.removerPessoa(saiu));

    for (const item of result.current.estado.itens) {
      expect(item.participantes).not.toContain(saiu);
    }
  });

  it("uma casa vazia não quebra o cálculo", () => {
    const { result } = montar();
    for (const m of result.current.estado.moradores) act(() => result.current.acoes.removerPessoa(m.id));
    expect(result.current.resultado.moradores).toEqual([]);
    expect(Number.isFinite(result.current.resultado.somaCobrada)).toBe(true);
  });

  it("a cor de cada morador segue a posição na lista", () => {
    const { result } = montar();
    const ids = result.current.estado.moradores.map((m) => m.id);
    expect(result.current.indicePorId[ids[0]]).toBe(0);
    expect(result.current.indicePorId[ids[2]]).toBe(2);
  });
});

describe("itens", () => {
  it("item adicionado já vem com todo mundo marcado", () => {
    const { result } = montar();
    act(() => result.current.acoes.adicionarItem(modeloPorChave("ar")));

    const ids = result.current.estado.moradores.map((m) => m.id);
    const adicionado = result.current.estado.itens.at(-1);
    expect(adicionado.participantes.sort()).toEqual([...ids].sort());
  });

  it("alternar participante tira e devolve", () => {
    const { result } = montar();
    const item = result.current.estado.itens[0];
    const alvo = result.current.estado.moradores[1].id;

    act(() => result.current.acoes.alternarParticipante(item.id, alvo));
    expect(result.current.estado.itens[0].participantes).not.toContain(alvo);

    act(() => result.current.acoes.alternarParticipante(item.id, alvo));
    expect(result.current.estado.itens[0].participantes).toContain(alvo);
  });

  it("remover item não mexe nos outros", () => {
    const { result } = montar();
    const antes = result.current.estado.itens.map((i) => i.id);

    act(() => result.current.acoes.removerItem(antes[1]));

    const depois = result.current.estado.itens.map((i) => i.id);
    expect(depois).toEqual(antes.filter((id) => id !== antes[1]));
  });

  it("editar campo de item mantém os demais campos", () => {
    const { result } = montar();
    const item = result.current.estado.itens[0];

    act(() => result.current.acoes.editarItem(item.id, "nome", "Faxina do prédio"));

    const editado = result.current.estado.itens[0];
    expect(editado.nome).toBe("Faxina do prédio");
    expect(editado.participantes).toEqual(item.participantes);
    expect(editado.rateio).toBe(item.rateio);
  });
});

describe("linhas da fatura", () => {
  it("a luz abre com energia e iluminação pública", () => {
    const { result } = montar();
    const linhas = cicloPorId(result.current.estado, "luz").linhas;
    expect(linhas.map((l) => l.nome)).toEqual(["Energia elétrica", "Iluminação pública"]);
    expect(linhas.map((l) => l.comportamento)).toEqual(["consumo", "igual"]);
  });

});

describe("persistência", () => {
  it("recupera a casa salva ao montar de novo", () => {
    const primeira = montar();
    entram(primeira, 2);
    act(() => primeira.result.current.acoes.editarMorador(
      primeira.result.current.estado.moradores[0].id, "nome", "Marluzia",
    ));

    act(() => vi.advanceTimersByTime(600));

    // Montar de novo abre o painel; o conjunto salvo está nele, inteiro.
    const id = primeira.result.current.idDoConjunto;
    const segunda = abrirPainel();
    expect(segunda.result.current.estado).toBeNull();
    expect(segunda.result.current.conjuntos.map((c) => c.id)).toContain(id);
    act(() => segunda.result.current.acoes.abrirConjunto(id));
    expect(segunda.result.current.estado.moradores).toHaveLength(5);
    expect(segunda.result.current.estado.moradores[0].nome).toBe("Marluzia");
  });

  it("não escreve antes de a digitação parar", () => {
    const primeira = montar();
    entram(primeira, 4);
    act(() => vi.advanceTimersByTime(100));

    const id = primeira.result.current.idDoConjunto;
    const segunda = abrirPainel();
    act(() => segunda.result.current.acoes.abrirConjunto(id));
    expect(segunda.result.current.estado.moradores).toHaveLength(3);
  });

  it("recomeçar apaga os números e mantém quem é quem", () => {
    const primeira = montar();
    entram(primeira, 3);
    const [ana] = primeira.result.current.estado.moradores;
    act(() => primeira.result.current.acoes.editarMorador(ana.id, "nome", "Ana"));
    act(() => {
      const { corte, periodo, ciclos } = primeira.result.current.estado;
      const com150 = ciclos.map((c) => ({ ...c, linhas: c.linhas.map((l, i) => (i === 0 ? { ...l, valor: "150" } : l)) }));
      primeira.result.current.acoes.restaurarPeriodo({ corte, periodo, ciclos: com150 });
    });
    act(() => vi.advanceTimersByTime(600));
    act(() => primeira.result.current.acoes.recomecar());
    act(() => vi.advanceTimersByTime(600));

    const id = primeira.result.current.idDoConjunto;
    const segunda = abrirPainel();
    act(() => segunda.result.current.acoes.abrirConjunto(id));
    const e = segunda.result.current.estado;
    // As pessoas ficam, com nome e id; as contas voltam desligadas e em branco.
    expect(e.moradores).toHaveLength(6);
    expect(e.moradores[0]).toMatchObject({ id: ana.id, nome: "Ana" });
    expect(e.ciclos.every((c) => c.ativa === false)).toBe(true);
    expect(e.itens.every((i) => i.participantes.length === 6)).toBe(true);
  });
});

describe("pessoas pelo nome, lembretes e acerto", () => {
  it("criar com nomes põe você primeiro e os convidados depois", () => {
    const { result } = abrirPainel();
    act(() =>
      result.current.acoes.criarConjuntoNovo({ nome: "Casa", modo: "familia", voce: "Duda", convidados: ["Bia"] }),
    );
    const [eu, bia] = result.current.estado.moradores;
    expect(eu.nome).toBe("Duda");
    expect(bia).toMatchObject({ nome: "Bia", convidado: true });
    expect(result.current.estado.voce).toBe(eu.id);
  });

  it("adicionar e remover pessoa pelo nome mexe nas participações", () => {
    const { result } = montar();
    act(() => result.current.acoes.adicionarPessoa("Léo"));
    const leo = result.current.estado.moradores.at(-1);
    expect(leo).toMatchObject({ nome: "Léo", convidado: true });
    expect(result.current.estado.itens.every((i) => i.participantes.includes(leo.id))).toBe(true);
    act(() => result.current.acoes.removerPessoa(leo.id));
    expect(result.current.estado.moradores.some((m) => m.id === leo.id)).toBe(false);
    expect(result.current.estado.itens.some((i) => i.participantes.includes(leo.id))).toBe(false);
  });

  it("listas e notas não mexem em valor nenhum", () => {
    const { result } = montar();
    const antes = result.current.resultado.somaDevida;
    let id;
    act(() => {
      id = result.current.acoes.adicionarLembrete("lista", { titulo: "Mercado", itens: [{ id: "cafe", texto: "café", feito: false }] });
    });
    const [cafe] = result.current.estado.lembretes[0].itens;
    act(() => result.current.acoes.alternarItemDaLista(id, cafe.id));
    expect(result.current.estado.lembretes[0].itens[0].feito).toBe(true);
    expect(result.current.resultado.somaDevida).toBe(antes);
  });

  it("marcar a conta como paga guarda quando", () => {
    const { result } = montar();
    const [quem] = result.current.estado.moradores;
    act(() => result.current.acoes.definirPagador("fatura", "luz", quem.id));
    const luz = cicloPorId(result.current.estado, "luz");
    expect(luz.pagoPor).toBe(quem.id);
    expect(typeof luz.pagoEm).toBe("string");
    act(() => result.current.acoes.definirPagador("fatura", "luz", null));
    expect(cicloPorId(result.current.estado, "luz").pagoEm).toBeNull();
  });

  it("o período da temporada vai do início ao fim, dentro dos limites de hoje", () => {
    const hoje = hojeISO();
    const { result } = abrirPainel();
    act(() =>
      result.current.acoes.criarConjuntoNovo({
        nome: "Paraty",
        modo: "temporada",
        voce: "Ana",
        desde: somarDias(hoje, -5),
        ate: somarDias(hoje, 4),
      }),
    );
    expect(result.current.estado.corte).toEqual({ de: somarDias(hoje, -5), ate: somarDias(hoje, 5) });
    // A temporada tem no máximo 90 dias: o fim vem para 90 dias depois do início.
    act(() => result.current.acoes.definirPeriodoDaTemporada(somarDias(hoje, -10), somarDias(hoje, 100)));
    expect(result.current.estado.corte).toEqual({ de: somarDias(hoje, -10), ate: somarDias(hoje, 80) });
    expect(result.current.estado.itens).toHaveLength(0);

    // Início no máximo no dia 1 do mês passado; e o período, no máximo 90 dias.
    const { min, max } = limitesDaTemporada(hoje);
    act(() => result.current.acoes.definirPeriodoDaTemporada(somarDias(hoje, -100), somarDias(hoje, 3000)));
    expect(result.current.estado.corte).toEqual({ de: min, ate: somarDias(min, 90) });
    // São pelo menos dois dias; e o fim vai até um ano depois de hoje.
    act(() => result.current.acoes.definirPeriodoDaTemporada(hoje, hoje));
    expect(result.current.estado.corte).toEqual({ de: hoje, ate: somarDias(hoje, 2) });
    act(() => result.current.acoes.definirPeriodoDaTemporada(max, max));
    expect(result.current.estado.corte).toEqual({ de: somarDias(max, -1), ate: somarDias(max, 1) });
    act(() => result.current.acoes.definirPeriodoDaTemporada(somarDias(max, -5), somarDias(max, 20)));
    expect(result.current.estado.corte).toEqual({ de: somarDias(max, -5), ate: somarDias(max, 1) });
  });

  it("passada a data final, a temporada não abre outro período", () => {
    const hoje = hojeISO();
    const { result, unmount } = abrirPainel();
    let id;
    act(() => {
      id = result.current.acoes.criarConjuntoNovo({ nome: "Feriado", modo: "temporada", voce: "Ana", desde: somarDias(hoje, -9), ate: somarDias(hoje, -7) });
    });
    const corte = result.current.estado.corte;
    expect(corte).toEqual({ de: somarDias(hoje, -9), ate: somarDias(hoje, -6) });
    act(() => result.current.acoes.fecharConjunto());
    unmount();
    const outra = renderHook(() => useCDR());
    act(() => outra.result.current.acoes.abrirConjunto(id ?? outra.result.current.conjuntos[0].id));
    expect(outra.result.current.estado.corte).toEqual(corte);
    expect(outra.result.current.estado.periodosFechados ?? []).toEqual([]);
  });

  it("uma despesa de antes do período pode ficar fora da conta", () => {
    const hoje = hojeISO();
    const { result } = abrirPainel();
    act(() =>
      result.current.acoes.criarConjuntoNovo({ nome: "Ilha", modo: "temporada", voce: "Ana", convidados: ["Bia"], desde: hoje, ate: somarDias(hoje, 6) }),
    );
    let id;
    act(() => {
      id = result.current.acoes.adicionarItem(modeloPorChave("outra"), { valor: "300", data: somarDias(hoje, -3) });
    });
    expect(result.current.resultado.somaDevida).toBeCloseTo(300, 2);
    act(() => result.current.acoes.definirNaConta("avulsa", id, false));
    expect(result.current.resultado.somaDevida).toBeCloseTo(0, 2);
    act(() => result.current.acoes.definirNaConta("avulsa", id, true));
    expect(result.current.resultado.somaDevida).toBeCloseTo(300, 2);
  });
});

describe("as histórias de 02/11", () => {
  it("o programa abre no painel, mesmo com conjunto salvo", () => {
    montar();
    act(() => vi.advanceTimersByTime(600));
    expect(abrirPainel().result.current.estado).toBeNull();
  });

  it("todos e ninguém marcam quem paga de uma vez", () => {
    const { result } = montar();
    const item = result.current.estado.itens[0];
    act(() => result.current.acoes.definirParticipantes(item.id, []));
    expect(result.current.estado.itens[0].participantes).toEqual([]);
    const ids = result.current.estado.moradores.map((m) => m.id);
    act(() => result.current.acoes.definirParticipantes(item.id, ids));
    expect(result.current.estado.itens[0].participantes).toEqual(ids);
  });

  it("duplicar põe a cópia logo abaixo, com id e nome próprios", () => {
    const { result } = montar();
    const [primeiro] = result.current.estado.itens;
    act(() => result.current.acoes.duplicarItem(primeiro.id));
    const [a, b] = result.current.estado.itens;
    expect(a.id).toBe(primeiro.id);
    expect(b.id).not.toBe(primeiro.id);
    expect(b.nome).toBe(`${primeiro.nome} (cópia)`);
  });

});
