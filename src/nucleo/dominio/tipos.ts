export type MoradorId = string;

export type CicloId = string;

export interface Morador {
  id: MoradorId;
  nome: string;
  diasFora: number;
  diasForaPorCiclo?: Record<CicloId, number>;
}

export type Unidade = "kwh" | "m3";

export type Recurso = Unidade | null;

export type Mundo = CicloId | null;

export type Custo =
  | { tipo: "consumo"; porCiclo: Record<CicloId, number> }
  | {
      tipo: "porUso";
      usosTotais?: number;
      usosTotaisPorCiclo?: Record<CicloId, number>;
      unitario:
        | { origem: "fatura"; porCiclo: Record<CicloId, number> }
        | { origem: "reais"; valorPorUso: number };
    }
  | { tipo: "porHora"; horas: number; porCiclo: Record<CicloId, number> }
  | { tipo: "reais"; valor: number };

export interface CustoBruto {
  porCiclo: Record<CicloId, number>;
  reais: number;
}

export type Rateio =
  | { tipo: "igual" }
  | { tipo: "dias" }
  | { tipo: "presenca" }
  | { tipo: "misto"; igual: number }
  | { tipo: "porcentagem"; porcentagens: Record<MoradorId, number> }
  | { tipo: "valor"; valores: Record<MoradorId, number> }
  | { tipo: "cotas"; cotas: Record<MoradorId, number> }
  | { tipo: "ajuste"; ajustes: Record<MoradorId, number> }
  | {
      tipo: "uso" | "horas";
      usos: Record<MoradorId, number>;
      usosPorCiclo?: Record<CicloId, Record<MoradorId, number>>;
    };

export type TipoDeRateio = Rateio["tipo"];

export interface Item {
  id: string;
  nome: string;
  custo: Custo;
  participantes: MoradorId[];
  rateio: Rateio;
  rateiosDoItem?: TipoDeRateio[];
  cede?: MoradorId;
}

export interface TaxaFixa {
  nome: string;
  valor: number;
}

export interface Fatura {
  id: CicloId;
  nome: string;
  recurso: Recurso;
  quantidade: number;
  valor: number;
  taxas?: TaxaFixa[];
  taxasFixas?: number;
  dias?: number;
  rateio?: Rateio;
  participantes?: MoradorId[];
}

export interface Periodo {
  dias?: number;
  mes: number;
  ano: number;
}

export type PresencaPorDia = MoradorId[][];

export interface Presencas {
  mes?: PresencaPorDia;
  porCiclo?: Record<CicloId, PresencaPorDia | undefined>;
}

export interface Estado {
  calibragem?: number;
  periodo: Periodo;
  faturas: Fatura[];
  moradores: Morador[];
  itens: Item[];
  presencas?: Presencas;
}

export interface Fatia {
  moradorId: MoradorId;
  peso: number;
  proporcao: number;
  total: number;
}

export interface ItemCalculado {
  id: string;
  nome: string;
  automatico: boolean;
  origem: CicloId | "reais" | "mista";
  custoTotal: number;
  fatias: Fatia[];
}

export interface TotalMorador {
  moradorId: MoradorId;
  nome: string;
  diasContados: number;
  porCiclo: Record<CicloId, number>;
  reais: number;
  total: number;
  linhas: { nome: string; valor: number }[];
}

export interface Alerta {
  nivel: "aviso" | "erro";
  texto: string;
}

export interface CicloCalculado {
  id: CicloId;
  nome: string;
  recurso: Recurso;
  dias: number;
  diasContados: Record<MoradorId, number>;
  tarifa: number;
  valor: number;
  sobra: number;
}

export interface Resultado {
  diasNoPeriodo: number;
  diasContados: Record<MoradorId, number>;
  somaDiasContados: number;
  ciclos: CicloCalculado[];
  itens: ItemCalculado[];
  moradores: TotalMorador[];
  totalEmReais: number;
  somaCobrada: number;
  somaDevida: number;
  diferenca: number;
  somaCobradaArredondada: number;
  residuoDeCentavos: number;
  alertas: Alerta[];
}
