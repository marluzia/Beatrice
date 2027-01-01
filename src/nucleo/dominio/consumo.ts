import type { CicloId, Item } from "./tipos.ts";
import { usosTotaisDe } from "./uso.ts";

export interface ConsumoDoItem {
  porCiclo: Record<CicloId, number>;
  reais?: number;
}

export function consumoDeclaradoPorHora(custo: { porHora: number; horas: number }): number {
  return custo.porHora * custo.horas;
}

export function consumoDe(item: Item): ConsumoDoItem {
  const { custo } = item;

  switch (custo.tipo) {
    case "consumo":
      return { porCiclo: { ...custo.porCiclo } };

    case "porHora": {
      const porCiclo: Record<CicloId, number> = {};
      for (const [ciclo, porHora] of Object.entries(custo.porCiclo)) {
        porCiclo[ciclo] = consumoDeclaradoPorHora({ porHora, horas: custo.horas });
      }
      return { porCiclo };
    }

    case "porUso": {
      if (custo.unitario.origem !== "fatura") {
        return { porCiclo: {}, reais: usosTotaisDe(item) * custo.unitario.valorPorUso };
      }
      const porCiclo: Record<CicloId, number> = {};
      for (const [ciclo, porUso] of Object.entries(custo.unitario.porCiclo)) {
        porCiclo[ciclo] = usosTotaisDe(item, ciclo) * porUso;
      }
      return { porCiclo };
    }

    case "reais":
      return { porCiclo: {}, reais: custo.valor };
  }
}
