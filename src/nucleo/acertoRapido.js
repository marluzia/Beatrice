import { diasAte, hojeISO, todasAsDespesas } from "./resumo.js";
import { periodoAberto } from "./periodos.js";

/**
 * O acerto rápido: o que está em aberto (despesas sem pagador, transferências
 * não confirmadas), em qualquer conjunto, na ordem de quem pede atenção.
 */

/**
 * Quantos dias a despesa está atrasada: passou do vencimento ou do dia em que
 * estava agendada e ninguém pagou. Zero quando não está.
 */
export function diasDeAtraso(d, hoje = hojeISO()) {
  const referencia = d.vencimento ?? d.dia ?? null;
  if (!referencia || referencia >= hoje) return 0;
  return diasAte(referencia, hoje);
}

/** Primeiro o mais atrasado; empatado, o lançamento mais antigo. */
export function porAtraso(lista, hoje = hojeISO()) {
  return [...lista].sort(
    (a, b) => (b.atraso ?? diasDeAtraso(b, hoje)) - (a.atraso ?? diasDeAtraso(a, hoje)) || String(a.quando ?? "").localeCompare(String(b.quando ?? "")),
  );
}

/** As despesas em aberto de um conjunto: na conta, sem pagador, já com o atraso. */
export function despesasEmAberto(estado, resultado, hoje = hojeISO()) {
  return porAtraso(
    todasAsDespesas(estado, resultado, hoje)
      .filter((d) => (d.tipo === "avulsa" || d.tipo === "ciclica") && d.naConta !== false && d.status !== "paga")
      .map((d) => ({ ...d, atraso: diasDeAtraso(d, hoje) })),
    hoje,
  );
}

/** Marca uma despesa (avulsa ou cíclica) como paga por alguém. */
export function marcarComoPaga(estado, tipo, id, quem, agora = new Date().toISOString()) {
  if (tipo === "ciclica") {
    return {
      ...estado,
      ciclos: (estado.ciclos ?? []).map((c) => (c.id === id ? { ...c, pagoPor: quem, pagoEm: quem ? agora : null } : c)),
    };
  }
  return { ...estado, itens: (estado.itens ?? []).map((i) => (i.id === id ? { ...i, pagoPor: quem } : i)) };
}

/** Confirma (ou desfaz) uma transferência do acerto. */
export function confirmarTransferencia(estado, chave, feito = true, agora = new Date().toISOString()) {
  const pagamentos = { ...(estado.pagamentos ?? {}) };
  if (feito) pagamentos[chave] = { em: agora };
  else delete pagamentos[chave];
  return { ...estado, pagamentos };
}

/**
 * O que entra no acerto rápido, dos conjuntos escolhidos (`ids` vazio é
 * todos). Despesas: as em aberto. Transferências: as pendentes que envolvem
 * você. Cada linha sabe de qual conjunto veio.
 */
export function acertoRapido(panorama, ids = [], hoje = hojeISO()) {
  const escolhidos = ids.length ? panorama.filter((p) => ids.includes(p.ficha.id)) : panorama;
  const despesas = [];
  const transferencias = [];
  for (const p of escolhidos) {
    const doConjunto = { conjunto: p.ficha.id, nomeDoConjunto: p.ficha.nome, estado: p.estado };
    if (!p.resumo) continue;
    for (const d of despesasEmAberto(p.estado, p.resumo.resultado, hoje)) despesas.push({ ...d, ...doConjunto });
    const eu = p.resumo.eu ?? null;
    if (!eu || p.resumo.acerto?.precisaCeder) continue;
    // O período da transferência acabou: o atraso conta do dia seguinte ao fim.
    let fim = null;
    try {
      fim = periodoAberto(p.estado).ultimoDia;
    } catch {
      fim = null;
    }
    for (const t of p.resumo.transferencias ?? []) {
      if (t.confirmada || (t.de !== eu && t.para !== eu)) continue;
      transferencias.push({
        ...t,
        ...doConjunto,
        pago: t.de === eu,
        atraso: fim && fim < hoje ? diasAte(fim, hoje) : 0,
        quando: fim ?? "",
      });
    }
  }
  return { despesas: porAtraso(despesas, hoje), transferencias: porAtraso(transferencias, hoje) };
}
