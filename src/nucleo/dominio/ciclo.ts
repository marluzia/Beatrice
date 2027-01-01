import type { Periodo } from "./tipos.ts";

export const MAXIMO_DE_DIAS = 90;

export const NOMES_DOS_MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

const tamanhoInformado = (informado: number | undefined): number | null =>
  typeof informado === "number" && Number.isFinite(informado) && informado > 0
    ? Math.min(MAXIMO_DE_DIAS, Math.round(informado))
    : null;

export function diasDoPeriodo(periodo: Periodo): number {
  return tamanhoInformado(periodo.dias) ?? new Date(periodo.ano, periodo.mes, 0).getDate();
}

export function diasDoCiclo(informado: number | undefined, doFechamento: number): number {
  return tamanhoInformado(informado) ?? doFechamento;
}
