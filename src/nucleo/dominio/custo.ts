import type { CicloId, CustoBruto, Item, ItemCalculado } from "./tipos.ts";
import { consumoDe } from "./consumo.ts";

export type Tarifas = Record<CicloId, number>;

export function custoDe(item: Item, tarifas: Tarifas): CustoBruto {
  const consumo = consumoDe(item);
  const porCiclo: Record<CicloId, number> = {};

  for (const [ciclo, quantidade] of Object.entries(consumo.porCiclo)) {
    porCiclo[ciclo] = quantidade * (tarifas[ciclo] ?? 0);
  }

  return { porCiclo, reais: consumo.reais ?? 0 };
}

export const totalDoBruto = (bruto: CustoBruto): number =>
  Object.values(bruto.porCiclo).reduce((s, v) => s + v, 0) + bruto.reais;

export function origemDoCusto(bruto: CustoBruto): ItemCalculado["origem"] {
  if (bruto.reais !== 0) return "reais";

  const ciclos = Object.keys(bruto.porCiclo);
  const comValor = ciclos.filter((c) => bruto.porCiclo[c] !== 0);

  if (comValor.length > 1) return "mista";
  if (comValor.length === 1) return comValor[0];
  return ciclos[0] ?? "reais";
}
