import { num } from "./formato.js";

export const UNIDADES_DE_PRECO = [
  { chave: "mes", nome: "por mês", custa: "Cada mês custa", quantos: "Quantos meses", um: "mês", varios: "meses" },
  { chave: "dia", nome: "por dia", custa: "Cada dia custa", quantos: "Quantos dias", um: "dia", varios: "dias" },
  { chave: "hora", nome: "por hora", custa: "Cada hora custa", quantos: "Quantas horas", um: "hora", varios: "horas" },
  { chave: "uso", nome: "por uso", custa: "Cada uso custa", quantos: "Quantos usos", um: "uso", varios: "usos" },
];

export const unidadeDePreco = (chave) => UNIDADES_DE_PRECO.find((u) => u.chave === chave) ?? UNIDADES_DE_PRECO[3];

export const temPrecos = (item) =>
  Boolean(item?.equipamento) && item.especie === "porUso" && item.origemUso === "reais";

export function precosDe(item) {
  if (!temPrecos(item)) return {};
  if (item.precos && typeof item.precos === "object") {
    return Object.fromEntries(
      UNIDADES_DE_PRECO.filter((u) => u.chave in item.precos).map((u) => [u.chave, item.precos[u.chave] ?? ""]),
    );
  }
  return { [item.medida === "hora" ? "hora" : "uso"]: item.valorPorUso ?? "" };
}

export const unidadesDe = (item) => Object.keys(precosDe(item));

export function unidadeDoRegistro(item, registro) {
  const ligadas = unidadesDe(item);
  return ligadas.includes(registro?.unidade) ? registro.unidade : ligadas[0] ?? "uso";
}

export function valorDoRegistro(item, registro) {
  const quantidade = num(registro?.quantidade) > 0 ? num(registro.quantidade) : 1;
  return num(precosDe(item)[unidadeDoRegistro(item, registro)]) * quantidade;
}

export function quantidadeNaUnidade(item, registro) {
  const q = num(registro?.quantidade) > 0 ? num(registro.quantidade) : 1;
  const u = unidadeDePreco(unidadeDoRegistro(item, registro));
  return `${String(q).replace(".", ",")} ${q === 1 ? u.um : u.varios}`;
}

export function emDinheiroPorRegistro(item) {
  if (!temPrecos(item) || !item.precos) return item;
  const registros = (item.registrosDeUso ?? [])
    .map((r) => ({ ...r, quantidade: String(valorDoRegistro(item, r)) }))
    .filter((r) => num(r.quantidade) > 0);
  return { ...item, valorPorUso: "1", usos: "0", usosPorPessoa: {}, registrosDeUso: registros };
}
