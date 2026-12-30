// A moeda de um conjunto: escolhida ao criar, fixa depois. O cálculo não muda com ela (o
// motor arredonda em duas casas em todas, também no iene); muda o símbolo.
//
// Dentro de um conjunto, a tela escreve na moeda dele (`definirMoedaAtual`, chamado pelo
// App ao abri-lo). Fora, quem escreve diz a moeda de cada valor.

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
  // O iene e o yuan usam o mesmo ¥: as letras do país dizem qual é.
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
