import type { Item, MoradorId, Mundo } from "./tipos.ts";

export function usosPorPessoa(item: Item, mundo: Mundo = null): Record<MoradorId, number> {
  if (item.rateio.tipo !== "uso" && item.rateio.tipo !== "horas") return {};

  const datados = mundo === null ? undefined : item.rateio.usosPorCiclo?.[mundo];
  return datados ?? item.rateio.usos;
}

export function usosTotaisDe(item: Item, mundo: Mundo = null): number {
  if (item.custo.tipo !== "porUso") return 0;

  if (item.rateio.tipo === "uso" || item.rateio.tipo === "horas") {
    const usos = usosPorPessoa(item, mundo);
    return item.participantes.reduce((s, id) => s + (usos[id] ?? 0), 0);
  }

  const datado = mundo === null ? undefined : item.custo.usosTotaisPorCiclo?.[mundo];
  return datado ?? item.custo.usosTotais ?? 0;
}

export const usosSeparadosPorCiclo = (item: Item): boolean =>
  (item.rateio.tipo === "uso" || item.rateio.tipo === "horas") &&
  Object.keys(item.rateio.usosPorCiclo ?? {}).length > 0;
