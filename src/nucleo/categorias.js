import { novoId, normal } from "./formato.js";

export const CATEGORIAS = {
  agua: { nome: "Água", emoji: "💧" },
  agua_mineral: { nome: "Água mineral", emoji: "🚰" },
  alimentacao: { nome: "Alimentação", emoji: "🍽️" },
  aluguel: { nome: "Aluguel", emoji: "🔑" },
  bares: { nome: "Bares e restaurantes", emoji: "🍻" },
  bebida: { nome: "Bebida", emoji: "🥤" },
  bomba: { nome: "Bomba", emoji: "⚙️" },
  carne: { nome: "Carne", emoji: "🥩" },
  compras: { nome: "Compras", emoji: "🛍️" },
  cosmeticos: { nome: "Cosméticos", emoji: "🧴" },
  educacao: { nome: "Educação", emoji: "📚" },
  embarcacao: { nome: "Embarcação", emoji: "🚤" },
  entretenimento: { nome: "Entretenimento", emoji: "🎬" },
  equipamento: { nome: "Equipamento", emoji: "🛠️" },
  esporte: { nome: "Esporte", emoji: "⚽" },
  faxina: { nome: "Faxina", emoji: "🧹" },
  gas: { nome: "Gás", emoji: "🔥" },
  hospedagem: { nome: "Hospedagem", emoji: "🏨" },
  internet: { nome: "Internet", emoji: "📶" },
  lazer: { nome: "Lazer", emoji: "🏖️" },
  luz: { nome: "Luz", emoji: "💡" },
  manutencao: { nome: "Manutenção", emoji: "🔧" },
  maquiagem: { nome: "Maquiagem", emoji: "💄" },
  piscina: { nome: "Piscina", emoji: "🏊" },
  presentes: { nome: "Presentes", emoji: "🎁" },
  roupa: { nome: "Roupa", emoji: "👕" },
  sapato: { nome: "Sapato", emoji: "👟" },
  saude: { nome: "Saúde", emoji: "💊" },
  streaming: { nome: "Streaming", emoji: "📺" },
  transporte: { nome: "Transporte", emoji: "🚗" },
};

export const EMOJI_DA_CATEGORIA_NOVA = "🏷️";

const DO_EVENTO = [
  "alimentacao", "bebida", "bares", "compras", "educacao", "carne", "cosmeticos", "entretenimento",
  "presentes", "esporte", "maquiagem", "saude", "roupa", "sapato", "transporte", "manutencao",
];

const DA_MORADIA = [
  "agua", "luz", "agua_mineral", ...DO_EVENTO, "faxina", "gas", "internet", "streaming", "aluguel",
];

export const CATEGORIAS_DO_TIPO = {
  evento: DO_EVENTO,
  temporada: ["hospedagem", "transporte", "compras", "alimentacao", "lazer"],
  familia: DA_MORADIA,
  moradia: DA_MORADIA,
  multipro: [...DA_MORADIA, "embarcacao", "equipamento", "piscina", "bomba"],
};

const DO_MODELO_ANTIGO = {
  comida: "alimentacao",
  bebida: "bebida",
  transporte: "transporte",
  faxina: "faxina",
  gas: "gas",
  internet: "internet",
  streaming: "streaming",
  mineral: "agua_mineral",
};

const emOrdemAlfabetica = (lista) => [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt", { sensitivity: "base" }));

export const OUTRAS = { chave: null, nome: "Outras", emoji: "📦" };

export const categoriasGuardadas = (lista) =>
  Array.isArray(lista)
    ? lista
        .filter((c) => c && typeof c.chave === "string" && typeof c.nome === "string" && c.nome.trim())
        .map((c) => ({ chave: c.chave, nome: c.nome.trim(), emoji: typeof c.emoji === "string" && c.emoji ? c.emoji : EMOJI_DA_CATEGORIA_NOVA }))
    : null;

export function categoriasDoConjunto(estado) {
  const guardadas = categoriasGuardadas(estado?.categorias);
  const lista = guardadas ?? (CATEGORIAS_DO_TIPO[estado?.modo] ?? DA_MORADIA).map((chave) => ({ chave, ...CATEGORIAS[chave] }));
  return emOrdemAlfabetica(lista);
}

export const categoriaPorChave = (estado, chave) =>
  (chave && categoriasDoConjunto(estado).find((c) => c.chave === chave)) || null;

export const categoriaDoItem = (estado, item) =>
  categoriaPorChave(estado, item?.categoria ?? DO_MODELO_ANTIGO[item?.modelo] ?? null) ?? OUTRAS;

export const rotuloDaCategoria = (c) => `${(c ?? OUTRAS).emoji} ${(c ?? OUTRAS).nome}`;

export const categoriaPeloNome = (estado, nome) =>
  categoriasDoConjunto(estado).find((c) => normal(c.nome) === normal(nome)) ?? null;

const nomeLivre = (estado, nome, chave = null) => {
  const limpo = String(nome ?? "").trim();
  if (!limpo || normal(limpo) === normal(OUTRAS.nome)) return null;
  const igual = categoriaPeloNome(estado, limpo);
  return igual && igual.chave !== chave ? null : limpo;
};

export function comCategoriaNova(estado, nome, chave = novoId("cat")) {
  const limpo = nomeLivre(estado, nome);
  if (!limpo) return estado;
  return { ...estado, categorias: [...categoriasDoConjunto(estado), { chave, nome: limpo, emoji: EMOJI_DA_CATEGORIA_NOVA }] };
}

export function comCategoriaRenomeada(estado, chave, nome) {
  const limpo = nomeLivre(estado, nome, chave);
  if (!limpo || !categoriaPorChave(estado, chave)) return estado;
  return { ...estado, categorias: categoriasDoConjunto(estado).map((c) => (c.chave === chave ? { ...c, nome: limpo } : c)) };
}

export const despesasNaCategoria = (estado, chave) =>
  (estado?.itens ?? []).filter((i) => categoriaDoItem(estado, i).chave === chave).length;

export function semCategoria(estado, chave) {
  if (!categoriaPorChave(estado, chave)) return estado;
  const categorias = categoriasDoConjunto(estado).filter((c) => c.chave !== chave);
  const fica = { ...estado, categorias };
  return {
    ...fica,
    itens: (estado.itens ?? []).map((i) => (categoriaDoItem(estado, i).chave === chave ? { ...i, categoria: null } : i)),
  };
}
