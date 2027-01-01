const ITENS = [
  { id: "1", nome: "Arroz 5 kg", valor: 2890, categoria: "alimentacao" },
  { id: "2", nome: "Feijão 1 kg", valor: 849, categoria: "alimentacao" },
  { id: "3", nome: "Queijo muçarela 500 g", valor: 2990, categoria: "alimentacao" },
  { id: "4", nome: "Picanha 1,2 kg", valor: 9588, categoria: "carne" },
  { id: "5", nome: "Cerveja 12 un.", valor: 4788, categoria: "bebida" },
  { id: "6", nome: "Pão francês", valor: 960, categoria: "alimentacao" },
  { id: "7", nome: "Detergente", valor: 299, categoria: "faxina" },
  { id: "8", nome: "Shampoo", valor: 1890, categoria: "cosmeticos" },
];

const nota = { tipo: "nota", nome: "Mercado Bom Dia", quando: "28 dez", total: 24254 };

export const NOTA_PELO_QR = { ...nota, itens: ITENS };

export const NOTA_PELA_FOTO = {
  ...nota,
  itens: ITENS.map((i) => (i.id === "3" ? { ...i, nome: "Queijo muç 500", valor: 299, conferir: true } : i)),
};

export const CONTA_DE_LUZ = {
  tipo: "conta",
  nome: "Conta de luz",
  quando: "leitura de 28 nov a 28 dez",
  total: 16252,
  itens: [
    { id: "1", nome: "Energia elétrica · 182 kWh", valor: 14832, categoria: "luz" },
    { id: "2", nome: "Iluminação pública", valor: 1420, categoria: "luz" },
  ],
};

export const COMPRAS_DO_BANCO = [
  { id: "b1", nome: "Padaria Pão Quente", valor: 3250, categoria: "alimentacao", quando: "30 dez" },
  { id: "b2", nome: "Posto Estrada", valor: 18000, categoria: "transporte", quando: "29 dez" },
  { id: "b3", nome: "Mercado Bom Dia", valor: 24254, categoria: "compras", quando: "28 dez", parecida: true },
  { id: "b4", nome: "Farmácia Central", valor: 5670, categoria: "saude", quando: "27 dez" },
  { id: "b5", nome: "Cinema da Praça", valor: 6400, categoria: "entretenimento", quando: "26 dez" },
];
