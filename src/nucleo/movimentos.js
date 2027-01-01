import { nomeOu } from "./formato.js";

function nomeDe(estado, id) {
  const i = (estado?.moradores ?? []).findIndex((m) => m.id === id);
  return i < 0 ? "" : nomeOu(estado.moradores[i].nome, i);
}

export const TIPOS_DE_MOVIMENTO = ["criou", "adicionou", "entrou", "saiu", "removeu"];

const agora = () => new Date().toISOString();

export function comMovimento(estado, { tipo, quem = null, alvo = null, nomeDeQuem, nomeDoAlvo, quando = agora() }) {
  const antes = Array.isArray(estado.movimentos) ? estado.movimentos : [];
  const novo = {
    tipo,
    quem,
    nomeDeQuem: nomeDeQuem ?? (quem ? nomeDe(estado, quem) : ""),
    alvo,
    nomeDoAlvo: nomeDoAlvo ?? (alvo ? nomeDe(estado, alvo) : ""),
    quando,
  };
  if (tipo === "entrou") {
    if (antes.some((m) => m.tipo === "entrou" && m.alvo === alvo)) return estado;
    return { ...estado, movimentos: [...antes.filter((m) => !(m.tipo === "adicionou" && m.alvo === alvo)), novo] };
  }
  return { ...estado, movimentos: [...antes, novo] };
}

export const movimentosLimpos = (lista) =>
  Array.isArray(lista)
    ? lista.filter((m) => m && TIPOS_DE_MOVIMENTO.includes(m.tipo) && typeof m.quando === "string")
    : [];

export function textoDoMovimento(m) {
  const quem = m.nomeDeQuem || "Alguém";
  const alvo = m.nomeDoAlvo || "uma pessoa";
  switch (m.tipo) {
    case "criou":
      return `${quem} criou o conjunto`;
    case "adicionou":
      return `${quem} adicionou ${alvo}`;
    case "entrou":
      return `${m.nomeDoAlvo || quem} entrou no conjunto`;
    case "saiu":
      return `${m.nomeDoAlvo || quem} saiu do conjunto`;
    default:
      return `${quem} tirou ${alvo} do conjunto`;
  }
}

export const autorDoMovimento = (m) =>
  (m.tipo === "entrou" || m.tipo === "saiu" ? m.nomeDoAlvo || m.nomeDeQuem : m.nomeDeQuem) || "Alguém";

export function entradaNoConjunto(estado, idDaPessoa) {
  const movimentos = Array.isArray(estado?.movimentos) ? estado.movimentos : [];
  const propria = movimentos.find((m) => (m.tipo === "adicionou" || m.tipo === "entrou") && m.alvo === idDaPessoa);
  if (propria?.quando) return propria.quando;
  const criou = movimentos.find((m) => m.tipo === "criou");
  return criou?.quando ?? estado?.criadoEm ?? null;
}
