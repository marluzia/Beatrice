import type { CicloId, Fatura, Recurso, TaxaFixa } from "./tipos.ts";
import { dividir, somar } from "./numeros.ts";

export interface FaturaMedida {
  id: CicloId;
  nome: string;
  recurso: Recurso;
  valor: number;
  quantidade: number;
  taxas: TaxaFixa[];
  taxasCobradas: number;
  consumoEmReais: number;
  tarifa: number;
}

export function nomeGenericoDasTaxas(fatura: Pick<Fatura, "id" | "nome">): string {
  if (fatura.id === "luz") return "Taxas fixas da luz";
  if (fatura.id === "agua") return "Taxas fixas da água";
  return `Taxas fixas de ${fatura.nome}`;
}

export function normalizarTaxas(
  lista: TaxaFixa[] | undefined,
  total: number | undefined,
  nomeGenerico: string,
): TaxaFixa[] {
  if (lista && lista.length > 0) {
    return lista
      .filter((t) => Number.isFinite(t.valor) && t.valor !== 0)
      .map((t) => ({ nome: t.nome.trim() || nomeGenerico, valor: t.valor }));
  }
  const soma = total ?? 0;
  return soma > 0 ? [{ nome: nomeGenerico, valor: soma }] : [];
}

export const somaDeTaxas = (lista: TaxaFixa[]): number => somar(lista.map((t) => t.valor));

export function recortarTaxas(lista: TaxaFixa[], valorDaFatura: number, veioDeLista: boolean): number {
  const soma = somaDeTaxas(lista);
  return veioDeLista ? soma : Math.max(0, Math.min(valorDaFatura, soma));
}

export function medirFatura(fatura: Fatura): FaturaMedida {
  const valor = fatura.valor;
  const quantidade = fatura.recurso === null ? 0 : fatura.quantidade;

  const taxas = normalizarTaxas(fatura.taxas, fatura.taxasFixas, nomeGenericoDasTaxas(fatura));
  const taxasCobradas = recortarTaxas(taxas, valor, Boolean(fatura.taxas?.length));
  const consumoEmReais = valor - taxasCobradas;

  return {
    id: fatura.id,
    nome: fatura.nome,
    recurso: fatura.recurso,
    valor,
    quantidade,
    taxas,
    taxasCobradas,
    consumoEmReais,
    tarifa: dividir(consumoEmReais, quantidade),
  };
}
