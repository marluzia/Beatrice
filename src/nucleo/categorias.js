import { novoId } from "./formato.js";

/**
 * As categorias das despesas: cada tipo de conjunto nasce com as suas, e o
 * grupo cria, renomeia e apaga dentro do próprio conjunto. Enquanto ninguém
 * mexe, valem as do tipo; na primeira mudança, o conjunto passa a guardar a
 * lista inteira (`estado.categorias`). A despesa guarda só a chave
 * (`item.categoria`); sem categoria, ou com uma que foi apagada, ela fica em
 * Outras. Mais adiante, a Atividade usa as categorias para os relatórios
 * individuais.
 */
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

/** O emoji de uma categoria criada pelo grupo. */
export const EMOJI_DA_CATEGORIA_NOVA = "🏷️";

const DO_EVENTO = [
  "alimentacao", "bebida", "bares", "compras", "educacao", "carne", "cosmeticos", "entretenimento",
  "presentes", "esporte", "maquiagem", "saude", "roupa", "sapato", "transporte", "manutencao",
];

const DA_MORADIA = [
  "agua", "luz", "agua_mineral", ...DO_EVENTO, "faxina", "gas", "internet", "streaming", "aluguel",
];

/** As categorias com que cada tipo de conjunto nasce. O Familiar é uma moradia. */
export const CATEGORIAS_DO_TIPO = {
  evento: DO_EVENTO,
  temporada: ["hospedagem", "transporte", "compras", "alimentacao", "lazer"],
  familia: DA_MORADIA,
  moradia: DA_MORADIA,
  multipro: [...DA_MORADIA, "embarcacao", "equipamento", "piscina", "bomba"],
};

/** As despesas de antes das categorias levavam o modelo do catálogo: qual categoria ele era. */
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

const normal = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const emOrdemAlfabetica = (lista) => [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt", { sensitivity: "base" }));

/** Onde cai a despesa sem categoria, ou cuja categoria foi apagada. Não se apaga nem se renomeia. */
export const OUTRAS = { chave: null, nome: "Outras", emoji: "📦" };

/** A lista guardada no conjunto, limpa (para a persistência); null enquanto valem as do tipo. */
export const categoriasGuardadas = (lista) =>
  Array.isArray(lista)
    ? lista
        .filter((c) => c && typeof c.chave === "string" && typeof c.nome === "string" && c.nome.trim())
        .map((c) => ({ chave: c.chave, nome: c.nome.trim(), emoji: typeof c.emoji === "string" && c.emoji ? c.emoji : EMOJI_DA_CATEGORIA_NOVA }))
    : null;

/** As categorias do conjunto, em ordem alfabética: as guardadas nele ou, se nunca mudaram, as do tipo. */
export function categoriasDoConjunto(estado) {
  const guardadas = categoriasGuardadas(estado?.categorias);
  const lista = guardadas ?? (CATEGORIAS_DO_TIPO[estado?.modo] ?? DA_MORADIA).map((chave) => ({ chave, ...CATEGORIAS[chave] }));
  return emOrdemAlfabetica(lista);
}

/** A categoria pela chave, se ela ainda existe no conjunto. */
export const categoriaPorChave = (estado, chave) =>
  (chave && categoriasDoConjunto(estado).find((c) => c.chave === chave)) || null;

/** A categoria de uma despesa (nas antigas, a do modelo do catálogo); sem nenhuma, Outras. */
export const categoriaDoItem = (estado, item) =>
  categoriaPorChave(estado, item?.categoria ?? DO_MODELO_ANTIGO[item?.modelo] ?? null) ?? OUTRAS;

/** "🍽️ Alimentação". */
export const rotuloDaCategoria = (c) => `${(c ?? OUTRAS).emoji} ${(c ?? OUTRAS).nome}`;

/** A categoria do conjunto com este nome, sem contar acento nem maiúscula. */
export const categoriaPeloNome = (estado, nome) =>
  categoriasDoConjunto(estado).find((c) => normal(c.nome) === normal(nome)) ?? null;

/** Um nome que serve: não vazio, nem "Outras", nem igual ao de outra categoria. */
const nomeLivre = (estado, nome, chave = null) => {
  const limpo = String(nome ?? "").trim();
  if (!limpo || normal(limpo) === normal(OUTRAS.nome)) return null;
  const igual = categoriaPeloNome(estado, limpo);
  return igual && igual.chave !== chave ? null : limpo;
};

/** Uma categoria nova no conjunto, com a chave dada. Com um nome que já existe, nada muda. */
export function comCategoriaNova(estado, nome, chave = novoId("cat")) {
  const limpo = nomeLivre(estado, nome);
  if (!limpo) return estado;
  return { ...estado, categorias: [...categoriasDoConjunto(estado), { chave, nome: limpo, emoji: EMOJI_DA_CATEGORIA_NOVA }] };
}

/** Outro nome para uma categoria (o emoji fica). Com um nome vazio ou de outra, nada muda. */
export function comCategoriaRenomeada(estado, chave, nome) {
  const limpo = nomeLivre(estado, nome, chave);
  if (!limpo || !categoriaPorChave(estado, chave)) return estado;
  return { ...estado, categorias: categoriasDoConjunto(estado).map((c) => (c.chave === chave ? { ...c, nome: limpo } : c)) };
}

/** Quantas despesas estão nesta categoria. */
export const despesasNaCategoria = (estado, chave) =>
  (estado?.itens ?? []).filter((i) => categoriaDoItem(estado, i).chave === chave).length;

/** Apaga uma categoria: as despesas dela ficam em Outras. */
export function semCategoria(estado, chave) {
  if (!categoriaPorChave(estado, chave)) return estado;
  const categorias = categoriasDoConjunto(estado).filter((c) => c.chave !== chave);
  const fica = { ...estado, categorias };
  return {
    ...fica,
    itens: (estado.itens ?? []).map((i) => (categoriaDoItem(estado, i).chave === chave ? { ...i, categoria: null } : i)),
  };
}
