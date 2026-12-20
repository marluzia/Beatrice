// A moeda de um conjunto: escolhida ao criar, fixa depois.
//
// O cálculo não muda com a moeda   o motor trabalha em centavos de qualquer
// coisa. Muda o símbolo que as telas, o relatório e as mensagens escrevem.
// A lista fica nas moedas de duas casas decimais, que é o que o motor arredonda.
//
// Dentro de um conjunto, a tela escreve na moeda dele (`definirMoedaAtual`,
// chamado pelo App ao abrir o conjunto). Fora dele (o Início, a busca), quem
// escreve diz a moeda de cada valor.

// A bandeira vem antes do nome em toda lista de moedas (o euro, a da União Europeia).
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
};

export const MOEDA_PADRAO = "BRL";

export const LISTA_DE_MOEDAS = Object.values(MOEDAS);

/** Um código de moeda que existe, ou o real. */
export const moedaValida = (codigo) => (MOEDAS[codigo] ? codigo : MOEDA_PADRAO);

let atual = MOEDA_PADRAO;

/** A moeda em que a tela está escrevendo agora (a do conjunto aberto). */
export const moedaAtual = () => atual;

export function definirMoedaAtual(codigo) {
  atual = moedaValida(codigo);
}

/** "R$", "US$", "€"… */
export const simboloDe = (codigo = atual) => MOEDAS[moedaValida(codigo)].simbolo;

/** "🇺🇸 Dólar americano (US$)": a bandeira do país (ou do bloco), o nome e o símbolo. */
export const nomeDaMoeda = (codigo) => {
  const m = MOEDAS[moedaValida(codigo)];
  return `${m.bandeira} ${m.nome} (${m.simbolo})`;
};

/**
 * Troca o "R$ " de um texto pronto (os avisos do motor, que escrevem em
 * reais) pelo símbolo da moeda. Em real, devolve o texto como veio.
 */
export const trocarSimbolo = (texto, codigo = atual) =>
  moedaValida(codigo) === MOEDA_PADRAO || typeof texto !== "string" ? texto : texto.replace(/R\$(\s)/g, (_, espaco) => `${simboloDe(codigo)}${espaco}`);
