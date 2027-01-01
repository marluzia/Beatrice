import type {
  CicloId,
  CustoBruto,
  Fatia,
  Item,
  ItemCalculado,
  MoradorId,
  Morador,
  PresencaPorDia,
} from "./tipos.ts";
import type { DiasContados } from "./morador.ts";
import { dividir } from "./numeros.ts";
import { pesosDe } from "./regras.ts";
import { usosSeparadosPorCiclo } from "./uso.ts";
import { origemDoCusto, totalDoBruto } from "./custo.ts";
import { mesmaContagem } from "./morador.ts";

export interface Janela {
  dias: number;
  contados: DiasContados;
  presentes?: PresencaPorDia;
}

export interface Janelas {
  mes: Janela;
  porCiclo: Record<CicloId, Janela>;
  segueOMes: Record<CicloId, boolean>;
}

export function medirJanelas(
  moradores: Morador[],
  mes: Janela,
  porCiclo: Record<CicloId, Janela>,
): Janelas {
  const segueOMes: Record<CicloId, boolean> = {};
  for (const [id, janela] of Object.entries(porCiclo)) {
    segueOMes[id] = mesmaContagem(moradores, janela, mes);
  }
  return { mes, porCiclo, segueOMes };
}

export interface Parcela {
  moradorId: MoradorId;
  porCiclo: Record<CicloId, number>;
  reais: number;
  total: number;
}

export interface ItemAlocado {
  calculado: ItemCalculado;
  parcelas: Parcela[];
}

export function alocar(
  item: Item,
  bruto: CustoBruto,
  janelas: Janelas,
  automatico: boolean,
): ItemAlocado {
  const separado = usosSeparadosPorCiclo(item);

  const porPresenca = item.rateio.tipo === "presenca";
  const custoTotal = totalDoBruto(bruto);

  const noMes = pesosDe({
    custoTotal,
    item,
    diasContados: janelas.mes.contados,
    diasNoCiclo: janelas.mes.dias,
    mundo: null,
    presentes: janelas.mes.presentes,
  });

  const ciclos = Object.keys(bruto.porCiclo);
  const pesosPorCiclo = Object.fromEntries(
    ciclos.map((ciclo) => {
      const janela = janelas.porCiclo[ciclo];
      const reaproveita = !janela || (janelas.segueOMes[ciclo] && !separado && !porPresenca);
      return [
        ciclo,
        reaproveita
          ? noMes
          : pesosDe({
              custoTotal,
              item,
              diasContados: janela.contados,
              diasNoCiclo: janela.dias,
              mundo: ciclo,
              presentes: janela.presentes,
            }),
      ];
    }),
  );

  const fatias: Fatia[] = [];
  const parcelas: Parcela[] = [];

  for (const id of item.participantes) {
    const porCiclo: Record<CicloId, number> = {};
    let total = 0;

    for (const ciclo of ciclos) {
      const pesos = pesosPorCiclo[ciclo];
      porCiclo[ciclo] = bruto.porCiclo[ciclo] * dividir(pesos.pesos[id], pesos.soma);
      total += porCiclo[ciclo];
    }

    const reais = bruto.reais * dividir(noMes.pesos[id], noMes.soma);
    total += reais;

    const proporcao =
      Math.abs(custoTotal) > 1e-12 ? total / custoTotal : dividir(noMes.pesos[id], noMes.soma);

    fatias.push({ moradorId: id, peso: noMes.pesos[id], proporcao, total });
    parcelas.push({ moradorId: id, porCiclo, reais, total });
  }

  if (item.cede && ciclos.length === 0 && item.participantes.includes(item.cede)) {
    const centavos = (v: number) => Math.round(v * 100);
    const resto = centavos(custoTotal) - parcelas.reduce((s, p) => s + centavos(p.total), 0);
    parcelas.forEach((p, i) => {
      const exato = (centavos(p.total) + (p.moradorId === item.cede ? resto : 0)) / 100;
      p.reais = exato;
      p.total = exato;
      fatias[i].total = exato;
      fatias[i].proporcao = Math.abs(custoTotal) > 1e-12 ? exato / custoTotal : fatias[i].proporcao;
    });
  }

  return {
    calculado: {
      id: item.id,
      nome: item.nome,
      automatico,
      origem: origemDoCusto(bruto),
      custoTotal,
      fatias,
    },
    parcelas,
  };
}
