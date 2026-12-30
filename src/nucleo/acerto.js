// Acerto: de quem para quem, e quanto.
//
// O motor responde quanto cada um deve do fechamento; este arquivo, quem transfere para
// quem. Só as despesas com pagador entram: alguém pagou o todo, e os outros devem a essa
// pessoa. Sem pagador, cada um pagou a própria parte direto: a despesa pesa no
// fechamento, mas não gera dívida interna.
//
// Tudo em centavos inteiros, com o mesmo arredondamento do relatório. O resto que a
// divisão não fecha vai para quem a casa escolheu (`quemCede`).

import { simboloDe } from "./moedas.js";
import { estadoDaConta } from "./naConta.js";
import { nomeOu, num } from "./formato.js";
import { totalDaFatura } from "./traducao/fatura.js";
import { ciclosLigados, deConta, quemPagouAFatura } from "./ciclos.js";
import { emCentavos, quemCedeDe } from "./cessao.js";
import { dentroDaJanela, janelaDoFechamento } from "./agenda/datas.js";
import { temPrecos, valorDoRegistro } from "./precos.js";
import { pesosDoRegistro, registrosDe } from "./traducao/uso.js";

export { emCentavos, quemCedeDe };

/**
 * As despesas que alguém pode ter centralizado, com a parte de cada pessoa: as faturas
 * ligadas e os itens em reais. O que sai de dentro da fatura não aparece: já está no
 * valor da conta, e contaria duas vezes.
 */
export function despesasPagaveis(estado, resultado) {
  const lista = [];

  // A parte de cada um já vem somada no resultado, porque uma fatura se desmancha em
  // aparelhos, uso comum e taxas.
  for (const ciclo of ciclosLigados(estado)) {
    const centavos = emCentavos(totalDaFatura(ciclo));
    if (centavos === 0) continue;

    lista.push({
      id: `fatura-${ciclo.id}`,
      tipo: "fatura",
      nome: `Conta ${deConta(ciclo)}`,
      centavos,
      pagoPor: quemPagouAFatura(ciclo),
      porPessoa: Object.fromEntries(
        resultado.moradores.map((m) => [m.moradorId, m.porCiclo?.[ciclo.id] ?? 0]),
      ),
    });
  }

  for (const item of estado.itens ?? []) {
    if (!saiDoBolso(item)) continue;

    const calculado = resultado.itens.find((x) => x.id === item.id);
    const centavos = emCentavos(calculado?.custoTotal ?? 0);
    if (centavos === 0) continue;

    const porRegistro = porRegistroPagavel(estado, item);
    if (porRegistro) {
      lista.push(...porRegistro);
      continue;
    }

    lista.push({
      id: item.id,
      tipo: "item",
      nome: item.nome?.trim() || "Item sem nome",
      centavos,
      pagoPor: item.pagoPor ?? null,
      data: item.data ?? null,
      porPessoa: Object.fromEntries(
        (calculado?.fatias ?? []).map((f) => [f.moradorId, f.total]),
      ),
    });
  }

  return lista;
}

/**
 * As despesas de um equipamento tabelado, uma por registro, quando algum
 * registro diz quem pagou. Só os registros dentro do período do fechamento,
 * como o motor conta. Sem nenhum registro com pagador, devolve null e o item
 * entra inteiro, com o pagador do item.
 */
function porRegistroPagavel(estado, item) {
  if (!temPrecos(item) || !(item.rateio === "uso" || item.rateio === "horas")) return null;
  const registros = registrosDe(item).filter((r) => r.data);
  if (!registros.some((r) => "pagoPor" in r)) return null;
  const janela = janelaDoFechamento(estado.ciclos, estado.periodo, estado.corte);
  const lista = [];
  for (const r of registros) {
    if (!dentroDaJanela(r.data, janela)) continue;
    const valor = valorDoRegistro(item, r);
    const centavos = emCentavos(valor);
    if (centavos === 0) continue;
    const { pesos, soma } = pesosDoRegistro(r);
    lista.push({
      id: `${item.id}:${r.id}`,
      tipo: "item",
      nome: `${item.nome?.trim() || "Item sem nome"} · ${r.data.slice(8, 10)}/${r.data.slice(5, 7)}`,
      centavos,
      pagoPor: r.pagoPor ?? item.pagoPor ?? null,
      data: r.data,
      porPessoa: Object.fromEntries(Object.entries(pesos).map(([id, p]) => [id, (valor * p) / soma])),
    });
  }
  return lista;
}

/** Este item sai do bolso de alguém, ou sai de dentro de uma fatura? */
export const saiDoBolso = (item) =>
  item.especie === "reais" || (item.especie === "porUso" && item.origemUso === "reais");

/**
 * As transferências que zeram todo mundo, em centavos. Casa o maior devedor com o maior
 * credor e repete: no máximo n−1 transferências. Achar o mínimo absoluto é um problema
 * difícil (reduz a subset-sum); esta heurística basta na prática.
 */
export function transferenciasDe(saldos) {
  const credores = saldos
    .filter((s) => s.saldo > 0)
    .map((s) => ({ id: s.moradorId, resta: s.saldo }))
    .sort((a, b) => b.resta - a.resta);

  const devedores = saldos
    .filter((s) => s.saldo < 0)
    .map((s) => ({ id: s.moradorId, resta: -s.saldo }))
    .sort((a, b) => b.resta - a.resta);

  const transferencias = [];
  let i = 0;
  let j = 0;

  while (i < devedores.length && j < credores.length) {
    const quanto = Math.min(devedores[i].resta, credores[j].resta);

    if (quanto > 0) {
      transferencias.push({ de: devedores[i].id, para: credores[j].id, centavos: quanto });
      devedores[i].resta -= quanto;
      credores[j].resta -= quanto;
    }

    if (devedores[i].resta === 0) i += 1;
    if (credores[j].resta === 0) j += 1;
  }

  return {
    transferencias,
    sobraDevendo: devedores.slice(i).reduce((s, d) => s + d.resta, 0),
    sobraRecebendo: credores.slice(j).reduce((s, c) => s + c.resta, 0),
  };
}

/**
 * O acerto completo do conjunto, em centavos, a partir do estado (quem pagou o quê) e do
 * resultado do motor (quanto cada um deve).
 */
export function acertoDe(estadoCompleto, resultado) {
  // O que ficou de fora da conta não é cobrado de ninguém, nem creditado a quem pagou.
  const estado = estadoDaConta(estadoCompleto);
  const moradores = estado.moradores ?? [];
  const despesas = despesasPagaveis(estado, resultado);

  const nomeDe = (id) => {
    const i = moradores.findIndex((m) => m.id === id);
    return i < 0 ? null : nomeOu(moradores[i].nome, i);
  };

  const mora = (quem) => Boolean(quem) && moradores.some((m) => m.id === quem);

  // Centralizada: alguém de dentro pagou o todo e os outros devem a ela.
  // Direta: cada um pagou a própria parte para fora, e ninguém deve a ninguém.
  const centralizadas = despesas.filter((d) => mora(d.pagoPor));
  const diretas = despesas.filter((d) => !mora(d.pagoPor));

  const pagou = {};
  const deveFloat = {};
  const centralizouQuais = {};

  for (const m of moradores) {
    pagou[m.id] = 0;
    deveFloat[m.id] = 0;
    centralizouQuais[m.id] = [];
  }

  for (const d of centralizadas) {
    pagou[d.pagoPor] += d.centavos;
    centralizouQuais[d.pagoPor].push(d);

    for (const m of moradores) {
      deveFloat[m.id] += num(d.porPessoa?.[m.id]);
    }
  }

  // Arredonda uma vez por pessoa, e o que sobrar do total centralizado vai
  // para quem cede. Assim os saldos somam zero exato e as transferências
  // fecham no centavo.
  const parciais = moradores.map((m, i) => ({
    moradorId: m.id,
    nome: nomeOu(m.nome, i),
    pagou: pagou[m.id],
    deve: emCentavos(deveFloat[m.id]),
    centralizou: centralizouQuais[m.id],
  }));

  const totalCentralizado = centralizadas.reduce((s, d) => s + d.centavos, 0);
  const somaArredondada = parciais.reduce((s, p) => s + p.deve, 0);
  const residuo = totalCentralizado - somaArredondada;

  const cede = quemCedeDe(estado, parciais);

  const saldos = parciais.map((p) => {
    const deve = p.deve + (p.moradorId === cede.id ? residuo : 0);
    return { ...p, deve, saldo: p.pagou - deve, cedeu: p.moradorId === cede.id ? residuo : 0 };
  });

  const { transferencias, sobraDevendo, sobraRecebendo } = transferenciasDe(saldos);

  return {
    saldos,
    transferencias: transferencias.map((t) => ({
      ...t,
      deNome: nomeDe(t.de),
      paraNome: nomeDe(t.para),
    })),
    despesas,
    centralizadas,
    diretas,
    totalCentralizado,
    totalDireto: diretas.reduce((s, d) => s + d.centavos, 0),
    residuo,
    quemCede: cede.id,
    /** Há centavo sem dono: os saldos não zeram, e a tela trava as transferências. */
    precisaCeder: residuo !== 0 && cede.id === null,
    /** Sobras do casamento devedor-credor. Devem ser zero; se não forem, é bug. */
    sobraDevendo,
    sobraRecebendo,
  };
}

export function mensagemDoAcerto(acerto, periodo, nomeDoConjunto) {
  const linhas = [];
  const reais = (c) => (c / 100).toFixed(2).replace(".", ",");

  linhas.push(`${nomeDoConjunto ?? "Fechamento"}   ${periodo.mes}/${periodo.ano}`, "");

  if (acerto.transferencias.length === 0) {
    linhas.push(
      acerto.totalCentralizado === 0
        ? "Cada um pagou a própria parte direto. Ninguém deve ninguém."
        : "Ninguém deve ninguém neste fechamento.",
    );
  } else {
    linhas.push("Acerto:");
    for (const t of acerto.transferencias) {
      linhas.push(`  ${t.deNome} → ${t.paraNome}: ${simboloDe()} ${reais(t.centavos)}`);
    }
  }

  if (acerto.residuo !== 0) {
    const quem = acerto.saldos.find((s) => s.moradorId === acerto.quemCede)?.nome;
    const quantos = Math.abs(acerto.residuo);
    linhas.push(
      "",
      `A divisão não fecha em dinheiro por ${quantos} ${quantos === 1 ? "centavo" : "centavos"}. ` +
        `${quem} cedeu.`,
    );
  }

  if (acerto.diretas.length > 0) {
    linhas.push(
      "",
      `Fora do acerto (cada um pagou a sua parte direto): ${acerto.diretas
        .map((d) => d.nome)
        .join(", ")}.`,
    );
  }

  return linhas.join("\n");
}
