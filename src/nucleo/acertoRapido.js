import { diasAte, hojeISO, todasAsDespesas } from "./resumo.js";
import { periodoAberto } from "./periodos.js";

export function diasDeAtraso(d, hoje = hojeISO()) {
  const referencia = d.vencimento ?? d.dia ?? null;
  if (!referencia || referencia >= hoje) return 0;
  return diasAte(referencia, hoje);
}

export function porAtraso(lista, hoje = hojeISO()) {
  return [...lista].sort(
    (a, b) => (b.atraso ?? diasDeAtraso(b, hoje)) - (a.atraso ?? diasDeAtraso(a, hoje)) || String(a.quando ?? "").localeCompare(String(b.quando ?? "")),
  );
}

export function despesasEmAberto(estado, resultado, hoje = hojeISO()) {
  return porAtraso(
    todasAsDespesas(estado, resultado, hoje)
      .filter((d) => (d.tipo === "avulsa" || d.tipo === "ciclica") && d.naConta !== false && d.status !== "paga")
      .map((d) => ({ ...d, atraso: diasDeAtraso(d, hoje) })),
    hoje,
  );
}

export function marcarComoPaga(estado, tipo, id, quem, agora = new Date().toISOString()) {
  if (tipo === "ciclica") {
    return {
      ...estado,
      ciclos: (estado.ciclos ?? []).map((c) => (c.id === id ? { ...c, pagoPor: quem, pagoEm: quem ? agora : null } : c)),
    };
  }
  return { ...estado, itens: (estado.itens ?? []).map((i) => (i.id === id ? { ...i, pagoPor: quem } : i)) };
}

export function confirmarTransferencia(estado, chave, feito = true, agora = new Date().toISOString()) {
  const pagamentos = { ...(estado.pagamentos ?? {}) };
  if (feito) pagamentos[chave] = { em: agora };
  else delete pagamentos[chave];
  return { ...estado, pagamentos };
}

export function acertoRapido(panorama, hoje = hojeISO()) {
  const despesas = [];
  const transferencias = [];
  for (const p of panorama) {
    const doConjunto = { conjunto: p.ficha.id, nomeDoConjunto: p.ficha.nome, estado: p.estado };
    if (!p.resumo) continue;
    for (const d of despesasEmAberto(p.estado, p.resumo.resultado, hoje)) despesas.push({ ...d, ...doConjunto });
    const eu = p.resumo.eu ?? null;
    if (!eu || p.resumo.acerto?.precisaCeder) continue;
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
