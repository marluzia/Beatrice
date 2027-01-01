import { num } from "./formato.js";

const pesoDe = (geral, id) => {
  if (geral.rateio === "porcentagem") return Math.max(0, num(geral.porcentagens?.[id]));
  if (geral.rateio === "cotas") {
    const escrito = String(geral.cotas?.[id] ?? "").trim();
    return escrito === "" ? 1 : Math.max(0, num(escrito));
  }
  return 1;
};

export const doConjunto = (itens) => itens.filter((i) => !i.fora);
export const somaDosItens = (itens) => itens.reduce((t, i) => t + i.valor, 0);

export const quemDivideOItem = (item, geral) => (item.quem ?? geral.participantes).filter((id) => !(item.sem ?? []).includes(id));

const pesosDoItem = (item, geral) => quemDivideOItem(item, geral).map((id) => [id, item.quem ? 1 : pesoDe(geral, id)]);

export const podeSairDoItem = (item, id, geral) =>
  quemDivideOItem(item, geral).includes(id) && pesosDoItem(item, geral).some(([outro, peso]) => outro !== id && peso > 0);

export const sairOuVoltar = (item, id, geral) => {
  const sem = item.sem ?? [];
  if (sem.includes(id)) return { ...item, sem: sem.filter((x) => x !== id) };
  return podeSairDoItem(item, id, geral) ? { ...item, sem: [...sem, id] } : item;
};

export function dividirEntrada(itens, geral) {
  const exato = {};
  for (const item of doConjunto(itens)) {
    const pesos = pesosDoItem(item, geral);
    const soma = pesos.reduce((t, [, p]) => t + p, 0);
    if (!(soma > 0)) continue;
    for (const [id, p] of pesos) exato[id] = (exato[id] ?? 0) + (item.valor * p) / soma;
  }
  const partes = Object.fromEntries(Object.entries(exato).map(([id, v]) => [id, Math.floor(v + 1e-6)]));
  const total = Math.round(Object.values(exato).reduce((t, v) => t + v, 0));
  let sobra = total - Object.values(partes).reduce((t, v) => t + v, 0);
  const porFracao = Object.keys(exato).sort((a, b) => exato[b] - partes[b] - (exato[a] - partes[a]));
  for (const id of porFracao) {
    if (sobra <= 0) break;
    partes[id] += 1;
    sobra -= 1;
  }
  return partes;
}
