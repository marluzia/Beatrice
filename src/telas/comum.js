import { atrasosDe, diasAte, eventosDoDia, hojeISO, listaEmFrase, nomeDe, quandoNaLista } from "../nucleo/resumo.js";
import { adminsDe } from "../nucleo/autoria.js";
import { num } from "../nucleo/formato.js";
import { lembreteParaMim } from "../nucleo/lembretes.js";
import { normal } from "../nucleo/formato.js";

export function ultimaAtividade(p) {
  const a = (p.atividade ?? [])[0];
  if (a) return a;
  if (!p.ficha?.criadaEm) return null;
  const admin = adminsDe(p.estado)[0] ? nomeDe(p.estado, adminsDe(p.estado)[0]) : "";
  return { tipo: "conjunto", movimento: "criou", quando: p.ficha.criadaEm, autor: admin || "Alguém" };
}

export function novidadesDe(p) {
  const visto = p.ficha?.vistoEm;
  if (!visto) return 0;
  return (p.atividade ?? []).filter((a) => a.quando && String(a.quando) > visto).length;
}

export const porAtividade = (panorama) =>
  [...panorama].sort((a, b) =>
    String(ultimaAtividade(b)?.quando ?? b.ficha.salvaEm ?? "").localeCompare(String(ultimaAtividade(a)?.quando ?? a.ficha.salvaEm ?? "")),
  );

export function fraseDoConjunto(p, hoje = hojeISO()) {
  const a = ultimaAtividade(p);
  if (!a) return "Nada lançado ainda";
  return `${a.autor || "Alguém"} · ${quandoNaLista(a.quando, hoje)}`;
}

function envolve(e, eu, itemId, pagoPor) {
  if (!eu) return true;
  if (pagoPor === eu) return true;
  const item = itemId ? (e.itens ?? []).find((i) => i.id === itemId) : null;
  return !item || (item.participantes ?? []).includes(eu);
}

export const EH_DESPESA_DE_HOJE = new Set(["atraso", "vencimento", "despesa", "transferencia"]);

export function hojeEmTudo(panorama, hoje = hojeISO()) {
  const lista = [];
  for (const p of panorama) {
    const e = p.estado;
    const eu = p.resumo?.eu ?? null;
    const doConjunto = { conjunto: p.ficha.id, nomeDoConjunto: p.ficha.nome, estado: e };
    const vistos = new Set();
    for (const a of atrasosDe(e, hoje)) {
      lista.push({
        tipo: "atraso",
        id: `a-${a.ciclo.id}`,
        ciclo: a.ciclo.id,
        titulo: `${a.ciclo.nome || "Conta"} atrasada · ${a.dias} ${a.dias === 1 ? "dia" : "dias"}`,
        valor: a.valor,
        vencimento: a.ciclo.vencimento,
        dias: a.dias,
        ...doConjunto,
      });
    }
    for (const i of e.itens ?? []) {
      if (i.especie !== "reais" || !i.vencimento || i.vencimento >= hoje || i.pagoPor) continue;
      const dias = diasAte(i.vencimento, hoje);
      lista.push({
        tipo: "atraso",
        id: `aa-${i.id}`,
        item: i.id,
        titulo: `${i.nome?.trim() || "Despesa"} atrasada · ${dias} ${dias === 1 ? "dia" : "dias"}`,
        valor: num(i.valor),
        vencimento: i.vencimento,
        dias,
        ...doConjunto,
      });
    }
    if (eu) {
      for (const t of p.resumo?.transferencias ?? []) {
        if (t.confirmada || (t.de !== eu && t.para !== eu)) continue;
        const pago = t.de === eu;
        lista.push({
          tipo: "transferencia",
          id: `t-${t.chave}`,
          titulo: pago ? `Pagar ${nomeDe(e, t.para)}` : `Receber de ${nomeDe(e, t.de)}`,
          valor: t.centavos / 100,
          recebe: !pago,
          de: t.de,
          para: t.para,
          ...doConjunto,
        });
      }
    }
    for (const ev of eventosDoDia(e, hoje)) {
      if (ev.tipo === "ausencia") continue;
      if (ev.item) vistos.add(ev.item);
      if (ev.tipo === "despesa" && !envolve(e, eu, ev.item, ev.pagoPor)) continue;
      if (ev.tipo === "lembrete" && !lembreteParaMim(ev, eu)) continue;
      lista.push({ ...ev, ...doConjunto });
    }
    for (const a of p.atividade ?? []) {
      if (a.tipo !== "despesa" || !String(a.quando).startsWith(hoje)) continue;
      const item = e.itens.find((i) => i.criadoEm === a.quando);
      if (item && vistos.has(item.id)) continue;
      if (!envolve(e, eu, item?.id, a.quem)) continue;
      lista.push({
        tipo: "despesa",
        id: `n-${item?.id ?? a.quando}`,
        item: item?.id,
        titulo: a.titulo,
        valor: a.valor,
        pagoPor: a.quem,
        ...doConjunto,
      });
    }
  }
  const ordem = { atraso: 0, transferencia: 1, vencimento: 2, despesa: 3, registro: 4, lembrete: 5 };
  return lista.sort((a, b) => (ordem[a.tipo] ?? 9) - (ordem[b.tipo] ?? 9));
}

export function pessoasDoSaldo(panorama) {
  const contar = (meu, outro) => {
    const porNome = new Map();
    let semNome = 0;
    for (const p of panorama) {
      const eu = p.resumo?.eu;
      if (!eu) continue;
      const ids = new Set((p.resumo.transferencias ?? []).filter((t) => !t.confirmada && t[meu] === eu).map((t) => t[outro]));
      const aqui = new Map();
      for (const id of ids) {
        const nome = normal(p.estado.moradores.find((m) => m.id === id)?.nome).trim();
        if (nome) aqui.set(nome, (aqui.get(nome) ?? 0) + 1);
        else semNome += 1;
      }
      for (const [nome, n] of aqui) porNome.set(nome, Math.max(porNome.get(nome) ?? 0, n));
    }
    return [...porNome.values()].reduce((s, n) => s + n, semNome);
  };
  return { devem: contar("para", "de"), devo: contar("de", "para") };
}

export function destinoDoEvento(ev) {
  if ((ev.tipo === "vencimento" || ev.tipo === "atraso") && ev.item) return { tela: "lancamento", tipo: "avulsa", id: ev.item };
  if (ev.tipo === "vencimento" || ev.tipo === "atraso") return { tela: "lancamento", tipo: "ciclica", id: ev.ciclo };
  if (ev.tipo === "registro") return { tela: "lancamento", tipo: "registro", item: ev.item, id: ev.registro };
  if (ev.tipo === "lembrete") return { tela: "lancamento", tipo: "lembrete", id: ev.lembrete };
  if (ev.tipo === "transferencia") return { tela: "hub", aba: "acertos", acertar: ev.recebe ? "receber" : "pagar" };
  if (ev.item) return { tela: "lancamento", tipo: "avulsa", id: ev.item };
  return { tela: "ver", simbolo: "despesas" };
}

export function ouOsAdmins(estado, por) {
  const nomes = adminsDe(estado).filter((a) => a !== por).map((a) => nomeDe(estado, a));
  return nomes.length ? ` ou ${listaEmFrase(nomes)} (${nomes.length === 1 ? "admin" : "admins"})` : "";
}
