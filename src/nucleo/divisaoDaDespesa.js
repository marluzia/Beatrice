// A divisão de uma despesa e os avisos que ela gera.
//
// Toda despesa (avulsa ou cíclica) tem a relação final de divisão do custo: a
// parte de cada um, como o motor calculou. As transferências da despesa (quem
// passa quanto para quem) só existem depois que alguém pagou: cada um que
// divide passa a sua parte para quem pagou. Sem pagador, não há para quem
// transferir.
//
// Os avisos de despesa são só estes: atraso, o dia do vencimento (ou os dias
// antes dele), o dia agendado, e pagar ou receber no acerto.

import { calcular } from "./adaptador.js";
import { curta, diasAte, nomeDe, todasAsDespesas } from "./resumo.js";

const CENTAVO = 0.004;

/**
 * A parte de cada um numa despesa e, se alguém pagou, as transferências.
 * Devolve null se a despesa não existe.
 */
export function divisaoDaDespesa(estado, resultado, tipo, id) {
  let partes = [];
  let pagoPor = null;
  if (tipo === "avulsa") {
    const item = (estado.itens ?? []).find((i) => i.id === id);
    if (!item) return null;
    pagoPor = item.pagoPor ?? null;
    const calculado = (resultado?.itens ?? []).find((x) => x.id === id);
    partes = (calculado?.fatias ?? []).map((f) => ({ moradorId: f.moradorId, valor: f.total }));
  } else if (tipo === "ciclica") {
    const ciclo = (estado.ciclos ?? []).find((c) => c.id === id);
    if (!ciclo) return null;
    pagoPor = ciclo.pagoPor ?? null;
    partes = (resultado?.moradores ?? []).map((m) => ({ moradorId: m.moradorId, valor: m.porCiclo?.[id] ?? 0 }));
  } else return null;

  // Na ordem das pessoas do conjunto.
  const ordem = new Map((estado.moradores ?? []).map((m, i) => [m.id, i]));
  partes = partes.filter((p) => p.valor > CENTAVO).sort((a, b) => (ordem.get(a.moradorId) ?? 0) - (ordem.get(b.moradorId) ?? 0));
  const total = partes.reduce((s, p) => s + p.valor, 0);
  const transferencias = pagoPor
    ? partes.filter((p) => p.moradorId !== pagoPor).map((p) => ({ de: p.moradorId, para: pagoPor, valor: p.valor }))
    : [];
  return { partes, total, pagoPor, transferencias };
}

/**
 * Quantos centavos a divisão de uma despesa nova não fecha, antes de lançar:
 * o total em centavos menos a soma das partes arredondadas. Zero quando fecha.
 * Junto, a parte de cada um (arredondada), para o modal Quem cede mostrar.
 */
export function centavosQueSobram(estado, item) {
  const previa = { ...item, quemCede: undefined };
  const r = calcular({ ...estado, itens: [...(estado.itens ?? []), previa] });
  const c = (r.itens ?? []).find((x) => x.id === item.id);
  if (!c) return { sobra: 0, partes: [] };
  const partes = c.fatias.filter((f) => Math.abs(f.total) > 1e-9).map((f) => ({ moradorId: f.moradorId, centavos: Math.round(f.total * 100) }));
  const sobra = Math.round(c.custoTotal * 100) - partes.reduce((s, p) => s + p.centavos, 0);
  return { sobra, partes };
}

/** O que a despesa é para você: quanto é a sua parte, e se você paga ou recebe nela. */
export function voceNaDespesa(divisao, eu) {
  if (!divisao || !eu) return null;
  const parte = divisao.partes.find((p) => p.moradorId === eu)?.valor ?? 0;
  if (!divisao.pagoPor) return { parte, paga: 0, recebe: 0 };
  const paga = divisao.transferencias.filter((t) => t.de === eu).reduce((s, t) => s + t.valor, 0);
  const recebe = divisao.transferencias.filter((t) => t.para === eu).reduce((s, t) => s + t.valor, 0);
  return { parte, paga, recebe };
}

/**
 * Quem recebe o "Notificar" de uma despesa: paga, os envolvidos nas
 * transferências pendentes (quem paga e quem recebe); sem pagador, quem
 * divide. Você não se notifica.
 */
export function quemNotificar(divisao, eu) {
  if (!divisao) return [];
  const ids = divisao.pagoPor ? divisao.transferencias.flatMap((t) => [t.de, t.para]) : divisao.partes.map((p) => p.moradorId);
  return [...new Set(ids)].filter((id) => id && id !== eu);
}

const quandoVence = (dias) => (dias === 0 ? "hoje" : dias === 1 ? "amanhã" : `em ${dias} dias`);

/**
 * Os avisos de despesa de um conjunto, hoje: atrasos, vencimentos (até 3 dias
 * antes), despesas agendadas para hoje e o que você paga ou recebe no acerto.
 * `avisos` é o que a pessoa ligou no perfil (desligado só com false).
 */
export function avisosDasDespesas({ estado, resultado, resumo, eu, hoje, avisos = {} }) {
  const lista = [];
  const ligado = (chave) => avisos[chave] !== false;
  const nome = (id) => nomeDe(estado, id);

  for (const d of todasAsDespesas(estado, resultado, hoje)) {
    if (d.tipo === "registrada" || !d.naConta) continue;
    const ref = { tipo: d.tipo, id: d.id };
    const paga = Boolean(d.pagoPor);

    if (ligado("vencimento") && d.vencimento) {
      const dias = diasAte(hoje, d.vencimento);
      if (!paga && dias < 0) {
        lista.push({ id: `atraso-${d.id}`, tipo: "atraso", ref, valor: d.valor, titulo: `${d.nome} está atrasada`, texto: `venceu em ${curta(d.vencimento)}, ninguém pagou ainda` });
      } else if (dias >= 0 && dias <= 3) {
        lista.push(
          paga
            ? { id: `venc-${d.id}`, tipo: "ok", ref, valor: d.valor, titulo: `${d.nome} vence ${quandoVence(dias)}`, texto: `já paga por ${nome(d.pagoPor)}` }
            : { id: `venc-${d.id}`, tipo: "vencimento", ref, valor: d.valor, titulo: `${d.nome} vence ${quandoVence(dias)}`, texto: "ninguém pagou ainda" },
        );
      }
    }

    // A avulsa agendada para hoje (sem ter sido lançada hoje: essa já aparece como lançamento).
    if (ligado("lembrete") && d.tipo === "avulsa") {
      const item = (estado.itens ?? []).find((i) => i.id === d.id);
      const lancadaHoje = String(item?.criadoEm ?? "").startsWith(hoje);
      if (item?.data === hoje && !lancadaHoje) {
        lista.push({ id: `agenda-${d.id}`, tipo: "agendada", ref, valor: d.valor, titulo: `${d.nome} está agendada para hoje`, texto: paga ? `${nome(d.pagoPor)} pagou` : "ninguém pagou ainda" });
      }
    }
  }

  // Pagar ou receber: as transferências do acerto que ainda não foram confirmadas.
  if (ligado("pagamento") && eu && resumo) {
    const pendentes = (resumo.transferencias ?? []).filter((t) => !t.confirmada);
    for (const t of pendentes.filter((x) => x.de === eu)) {
      lista.push({ id: `pagar-${t.de}-${t.para}`, tipo: "pagar", centavos: t.centavos, titulo: `Você paga ${t.paraNome ?? nome(t.para)}`, texto: "no acerto do conjunto" });
    }
    for (const t of pendentes.filter((x) => x.para === eu)) {
      lista.push({ id: `receber-${t.de}-${t.para}`, tipo: "receber", centavos: t.centavos, titulo: `Você recebe de ${t.deNome ?? nome(t.de)}`, texto: "no acerto do conjunto" });
    }
  }

  return lista;
}
