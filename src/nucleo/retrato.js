// O retrato de um período: o que a tela de um período mostra (Dados, Divisão
// e Transferências) e o que o relatório dele exporta.
//
// O período vigente se lê ao vivo, do estado. Um período fechado não tem mais
// as despesas na conta (as faturas recomeçam, as avulsas saem), então ao
// fechar guarda-se o retrato: cada pessoa com a parte, o que adiantou, o saldo
// e o relatório individual (de onde veio o valor, a participação em cada item,
// os dias contados). Período fechado antes do retrato existir tem só os
// totais: a divisão e as transferências aparecem, o relatório individual não.

import { acertoDe } from "./acerto.js";
import { calcular } from "./adaptador.js";
import { semPendentes } from "./naConta.js";
import { cessaoDe } from "./cessao.js";
import { janelaDoFechamento, partesDoDia, somarDias } from "./agenda/datas.js";
import { modoDoConjunto } from "./modos.js";
import { dadosDoRelatorio, montarRelatorio, tituloDoRelatorio } from "./relatorio.js";
import { balancoDasDespesas, chaveDaTransferencia, curta, diasAte, hojeISO } from "./resumo.js";
import { simboloDe } from "./moedas.js";
import { MESES, nomeOu, reais } from "./formato.js";

/** "Dezembro/2026". (Sem importar de periodos.js, que guarda o retrato ao fechar.) */
const mesEAnoDe = (p) => (p?.mes ? `${MESES[p.mes - 1].charAt(0).toUpperCase()}${MESES[p.mes - 1].slice(1)}${p.ano ? `/${p.ano}` : ""}` : "");

/**
 * As pessoas do período, já com o relatório individual. Guardado no período
 * fechado (`retrato`), e usado ao vivo no vigente.
 */
export function retratoDoPeriodo(estado, resultado) {
  const dados = dadosDoRelatorio(estado, resultado);
  const cessao = cessaoDe(estado, resultado);
  const acerto = acertoDe(estado, resultado);
  const pessoas = (resultado?.moradores ?? []).map((m, i) => {
    const d = dados.pessoas[i];
    const s = acerto.saldos.find((x) => x.moradorId === m.moradorId);
    return {
      id: m.moradorId,
      nome: d?.nome ?? m.nome,
      parte: cessao.porMorador[m.moradorId] ?? 0,
      pagou: s?.pagou ?? 0,
      saldo: s?.saldo ?? 0,
      individual: d
        ? {
            linhas: (d.linhas ?? []).map((l) => ({ nome: l.nome, valor: l.valor })),
            participacoes: d.participacoes.map((p) => ({ item: p.item, proporcao: p.proporcao, total: p.total, detalhe: p.detalhe })),
            presenca: d.presenca,
            ausencias: d.ausencias.length,
          }
        : null,
    };
  });
  return { pessoas, emAberto: dados.acerto.emAberto };
}

/** O retrato, sem derrubar o fechamento se algo do relatório falhar. */
export function retratoSeguro(estado, resultado) {
  try {
    return retratoDoPeriodo(estado, resultado);
  } catch {
    return null;
  }
}

const nomeDaPessoa = (estado, id) => {
  const i = (estado.moradores ?? []).findIndex((m) => m.id === id);
  return i < 0 ? "Alguém que saiu" : nomeOu(estado.moradores[i].nome, i);
};

/**
 * O mês e o ano que dão nome ao período de agora (e ao relatório dele). Nas
 * casas, o do período. Na temporada, o do primeiro dia dela, mesmo que a maior
 * parte caia no mês seguinte. No evento, o de quando se acertou o conjunto;
 * enquanto ninguém acertou, o de hoje, que é quando se acertaria.
 */
export function mesDoRelatorio(estado, hoje = hojeISO()) {
  const { chave } = modoDoConjunto(estado);
  if (chave === "temporada") {
    const { mes, ano } = partesDoDia(janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte).de);
    return { mes, ano };
  }
  if (chave === "evento") {
    const quando = estado.encerrado?.em ? new Date(estado.encerrado.em) : null;
    if (quando && !Number.isNaN(quando.getTime())) return { mes: quando.getMonth() + 1, ano: quando.getFullYear() };
    const { mes, ano } = partesDoDia(hoje);
    return { mes, ano };
  }
  return estado.periodo ?? {};
}

/**
 * O período de agora já fechou? Nas casas, quando passa da data final. O evento
 * e a temporada têm um só, que fica vigente até alguém acertar e encerrar.
 */
export function vigenteJaFechou(estado, ultimoDia, hoje) {
  if (modoDoConjunto(estado).faturas === false) return Boolean(estado.encerrado);
  return hoje ? ultimoDia < hoje : false;
}

/**
 * Um período da lista de Relatórios, pronto para a tela: `chave` é "aberto" (o
 * vigente) ou o id de um fechado. Devolve null se o período não existe.
 */
export function periodoDetalhado(estado, resultado, chave, { hoje, nomeDoConjunto = "" } = {}) {
  if (chave === "aberto") {
    const { de, ate } = janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);
    const ultimoDia = somarDias(ate, -1);
    const balanco = balancoDasDespesas(estado, resultado, hoje);
    // Acertado e encerrado (evento, temporada), as despesas pendentes não entram na divisão.
    if (estado.encerrado) {
      estado = semPendentes(estado);
      resultado = calcular(estado);
    }
    const retrato = retratoSeguro(estado, resultado);
    const acerto = acertoDe(estado, resultado);
    const pagamentos = estado.pagamentos ?? {};
    const titulo = mesEAnoDe(mesDoRelatorio(estado, hoje)) || "Período";
    const pago = Math.round(balanco.pago * 100);
    const pendente = Math.round(balanco.aberto * 100);
    return {
      chave,
      titulo,
      de,
      ultimoDia,
      dias: diasAte(de, ate),
      fechado: vigenteJaFechou(estado, ultimoDia, hoje),
      total: pago + pendente,
      pago,
      pendente,
      pessoas: retrato?.pessoas ?? [],
      emAberto: retrato?.emAberto ?? false,
      transferencias: acerto.precisaCeder
        ? []
        : acerto.transferencias.map((t) => ({ deNome: t.deNome, paraNome: t.paraNome, centavos: t.centavos, confirmada: Boolean(pagamentos[chaveDaTransferencia(t)]) })),
      arquivo: arquivoDoPeriodo(titulo, de),
      texto: () => montarRelatorio(estado, resultado, tituloDoRelatorio(titulo, nomeDoConjunto)),
    };
  }

  const p = (Array.isArray(estado.periodosFechados) ? estado.periodosFechados : []).find((x) => x.id === chave);
  if (!p) return null;
  const titulo = mesEAnoDe(p) || "Período";
  const pessoas =
    p.retrato?.pessoas ??
    Object.entries(p.porPessoa ?? {}).map(([id, parte]) => ({ id, nome: nomeDaPessoa(estado, id), parte, pagou: null, saldo: null, individual: null }));
  const transferencias = (p.transferencias ?? []).map((t) => ({
    deNome: t.deNome ?? nomeDaPessoa(estado, t.de),
    paraNome: t.paraNome ?? nomeDaPessoa(estado, t.para),
    centavos: t.centavos,
    confirmada: Boolean(t.confirmada),
  }));
  const detalhe = {
    chave,
    titulo,
    de: p.de,
    ultimoDia: somarDias(p.ate, -1),
    dias: diasAte(p.de, p.ate),
    fechado: true,
    total: p.total,
    pessoas,
    emAberto: Boolean(p.cessao && !p.cessao.quem),
    transferencias,
    arquivo: arquivoDoPeriodo(titulo, p.de),
  };
  detalhe.texto = () => textoDoPeriodo(detalhe, nomeDoConjunto);
  return detalhe;
}

const arquivoDoPeriodo = (titulo, de) => `ceder-periodo-${de}-${titulo.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.txt`;

const regua = (texto) => `${texto}\n${"=".repeat(texto.length)}`;
const dinheiroTxt = (centavos) => `${simboloDe()} ${reais((centavos ?? 0) / 100)}`;

/** O relatório de um período fechado, a partir do que ficou guardado nele. */
export function textoDoPeriodo(d, nomeDoConjunto = "") {
  const linhas = [
    regua(`CEDER   ${tituloDoRelatorio(d.titulo, nomeDoConjunto)}`),
    "",
    `Período: ${curta(d.de)} a ${curta(d.ultimoDia)} · ${d.dias} ${d.dias === 1 ? "dia" : "dias"} · fechado`,
    `Pessoas: ${d.pessoas.map((p) => p.nome).join(", ") || " "}`,
  ];
  if (d.total != null) linhas.push(`Total do período: ${dinheiroTxt(d.total)}`);

  linhas.push("", regua("DIVISÃO"), "");
  for (const p of d.pessoas) {
    const extra = p.saldo == null ? "" : `  adiantou ${dinheiroTxt(p.pagou)}  saldo ${p.saldo > 0 ? "+" : ""}${dinheiroTxt(p.saldo)}`;
    linhas.push(`  ${p.nome.padEnd(20)} parte ${dinheiroTxt(p.parte).padStart(12)}${extra}`);
  }

  linhas.push("", regua("TRANSFERÊNCIAS"), "");
  if (d.transferencias.length === 0) linhas.push(d.emAberto ? "  Falta alguém ceder o centavo que não fecha." : "  Nenhuma transferência.");
  for (const t of d.transferencias) linhas.push(`  ${t.deNome} → ${t.paraNome}: ${dinheiroTxt(t.centavos)}${t.confirmada ? "  (confirmada)" : "  (pendente)"}`);

  const comIndividual = d.pessoas.filter((p) => p.individual);
  if (comIndividual.length) {
    linhas.push("", regua("CADA PESSOA"), "");
    for (const p of comIndividual) {
      const r = p.individual;
      linhas.push(regua(`${p.nome}   ${dinheiroTxt(p.parte)}`), "");
      if (r.presenca.length) {
        linhas.push("  presença");
        for (const pr of r.presenca) linhas.push(`    dias contados na ${pr.conta}: ${pr.contados} de ${pr.de}`);
        linhas.push("");
      }
      if (r.linhas.length) {
        linhas.push("  de onde veio o valor");
        for (const l of r.linhas) linhas.push(`    ${l.nome.padEnd(38)} ${simboloDe()} ${reais(l.valor).padStart(10)}`);
        linhas.push("");
      }
      if (r.participacoes.length) {
        linhas.push("  participação em cada item");
        for (const t of r.participacoes) {
          linhas.push(`    ${t.item.padEnd(30)} ${`${(t.proporcao * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`.padStart(7)}  ${simboloDe()} ${reais(t.total).padStart(10)}${t.detalhe ? `  · ${t.detalhe}` : ""}`);
        }
        linhas.push("");
      }
    }
  } else {
    linhas.push("", "Este período fechou antes de o app guardar o relatório de cada pessoa: ficaram a divisão e as transferências.");
  }
  return linhas.join("\n");
}
