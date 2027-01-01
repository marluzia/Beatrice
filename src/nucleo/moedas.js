export const MOEDAS = {
  BRL: { codigo: "BRL", bandeira: "🇧🇷", nome: "Real", simbolo: "R$" },
  USD: { codigo: "USD", bandeira: "🇺🇸", nome: "Dólar americano", simbolo: "US$" },
  EUR: { codigo: "EUR", bandeira: "🇪🇺", nome: "Euro", simbolo: "€" },
  GBP: { codigo: "GBP", bandeira: "🇬🇧", nome: "Libra esterlina", simbolo: "£" },
  ARS: { codigo: "ARS", bandeira: "🇦🇷", nome: "Peso argentino", simbolo: "AR$" },
  UYU: { codigo: "UYU", bandeira: "🇺🇾", nome: "Peso uruguaio", simbolo: "$U" },
  MXN: { codigo: "MXN", bandeira: "🇲🇽", nome: "Peso mexicano", simbolo: "MX$" },
  COP: { codigo: "COP", bandeira: "🇨🇴", nome: "Peso colombiano", simbolo: "COL$" },
  PEN: { codigo: "PEN", bandeira: "🇵🇪", nome: "Sol peruano", simbolo: "S/" },
  CAD: { codigo: "CAD", bandeira: "🇨🇦", nome: "Dólar canadense", simbolo: "CA$" },
  AUD: { codigo: "AUD", bandeira: "🇦🇺", nome: "Dólar australiano", simbolo: "AU$" },
  CHF: { codigo: "CHF", bandeira: "🇨🇭", nome: "Franco suíço", simbolo: "CHF" },
  JPY: { codigo: "JPY", bandeira: "🇯🇵", nome: "Iene japonês", simbolo: "JP¥" },
  CNY: { codigo: "CNY", bandeira: "🇨🇳", nome: "Yuan chinês", simbolo: "CN¥" },
  INR: { codigo: "INR", bandeira: "🇮🇳", nome: "Rupia indiana", simbolo: "₹" },
};

export const MOEDA_PADRAO = "BRL";

export const LISTA_DE_MOEDAS = Object.values(MOEDAS);

export const moedaValida = (codigo) => (MOEDAS[codigo] ? codigo : MOEDA_PADRAO);

let atual = MOEDA_PADRAO;

export function definirMoedaAtual(codigo) {
  atual = moedaValida(codigo);
}

export const simboloDe = (codigo = atual) => MOEDAS[moedaValida(codigo)].simbolo;

export const nomeDaMoeda = (codigo) => {
  const m = MOEDAS[moedaValida(codigo)];
  return `${m.bandeira} ${m.nome} (${m.simbolo})`;
};

export const trocarSimbolo = (texto, codigo = atual) =>
  moedaValida(codigo) === MOEDA_PADRAO || typeof texto !== "string" ? texto : texto.replace(/R\$(\s)/g, (_, espaco) => `${simboloDe(codigo)}${espaco}`);
