export type * from "./dominio/tipos.ts";

export { TOLERANCIA } from "./dominio/numeros.ts";
export { diasDoPeriodo, diasDoCiclo, MAXIMO_DE_DIAS, NOMES_DOS_MESES } from "./dominio/ciclo.ts";
export { diasContadosEm } from "./dominio/morador.ts";
export { medirFatura, nomeGenericoDasTaxas, normalizarTaxas, recortarTaxas, somaDeTaxas } from "./dominio/fatura.ts";
export type { FaturaMedida } from "./dominio/fatura.ts";
export { usosPorPessoa, usosTotaisDe } from "./dominio/uso.ts";
export { consumoDe, consumoDeclaradoPorHora } from "./dominio/consumo.ts";
export type { ConsumoDoItem } from "./dominio/consumo.ts";
export { custoDe, origemDoCusto, totalDoBruto } from "./dominio/custo.ts";
export {
  ausentesEntre,
  fatiasPorPresenca,
  fatiasPorPresencaExata,
  temPresencaExata,
  MAXIMO_PARA_PRESENCA,
  pesosDe,
  rateiosPermitidos,
  rateiosSugeridos,
  regraDe,
  regraDeclarada,
  regraExata,
  REGRAS,
  somaDeclarada,
} from "./dominio/regras.ts";
export type { RegraDeAlocacao, ContextoDaRegra } from "./dominio/regras.ts";
export { alocar } from "./dominio/alocacao.ts";
export { calcular, cicloDe, conferir, conferirEmCentavos } from "./dominio/fechamento.ts";
