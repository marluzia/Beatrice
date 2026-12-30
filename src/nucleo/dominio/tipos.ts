// O vocabulário do domínio.
//
// Aqui só há formas de dados, nenhuma regra. Cada CRC tem o seu arquivo e as
// suas funções; este arquivo é o que todos eles compartilham para conversar.

export type MoradorId = string;

/**
 * O id de um ciclo de fatura. Luz e água vêm de fábrica com os ids "luz" e
 * "agua"; os ciclos que a casa cria ganham um id próprio. O domínio não
 * distingue os de fábrica dos outros.
 */
export type CicloId = string;

// ── Morador ────────────────────────────────────────────────────────────────

export interface Morador {
  id: MoradorId;
  nome: string;
  diasFora: number;
  /** Dias fora dentro do ciclo de cada fatura, quando ele não coincide com o período. */
  diasForaPorCiclo?: Record<CicloId, number>;
}

// ── Recurso ────────────────────────────────────────────────────────────────

export type Unidade = "kwh" | "m3";

/**
 * `null` é um ciclo só monetário (aluguel, condomínio, internet): tem linhas e valor, mas
 * nenhuma grandeza física.
 */
export type Recurso = Unidade | null;

/**
 * Em qual intervalo uma regra mede os pesos: o ciclo de uma fatura, pelo id,
 * ou `null` para o período do fechamento, que é onde moram as despesas em
 * reais.
 */
export type Mundo = CicloId | null;

// ── Custo ──────────────────────────────────────────────────────────────────

export type Custo =
  /**
   * Sai de dentro da fatura de um ou mais ciclos medidos, cada quantidade na
   * unidade do seu ciclo: um chuveiro elétrico gasta kWh da luz e m³ da água.
   */
  | { tipo: "consumo"; porCiclo: Record<CicloId, number> }
  | {
      tipo: "porUso";
      usosTotais?: number;
      /** Usos que caíram dentro de cada ciclo, quando os usos têm data. */
      usosTotaisPorCiclo?: Record<CicloId, number>;
      unitario:
        /** Quanto cada uso puxa de cada ciclo: 0,8 kWh da luz e 0,05 m³ da água. */
        | { origem: "fatura"; porCiclo: Record<CicloId, number> }
        | { origem: "reais"; valorPorUso: number };
    }
  /** Quanto o aparelho gasta por hora em cada ciclo, vezes as horas ligado. */
  | { tipo: "porHora"; horas: number; porCiclo: Record<CicloId, number> }
  | { tipo: "reais"; valor: number };

export interface CustoBruto {
  /** Quanto sai de cada ciclo. Um ciclo que o item não toca não aparece. */
  porCiclo: Record<CicloId, number>;
  reais: number;
}

// ── Regra de alocação ──────────────────────────────────────────────────────

export type Rateio =
  | { tipo: "igual" }
  | { tipo: "dias" }
  | { tipo: "presenca" }
  | { tipo: "misto"; igual: number }
  /** Cada um declara a sua fatia em porcentagem. Deveria somar 100. */
  | { tipo: "porcentagem"; porcentagens: Record<MoradorId, number> }
  /**
   * Cada um declara quanto paga, em reais. Não é proporção: a soma precisa bater com o
   * custo do item, e o fechamento reclama quando não bate.
   */
  | { tipo: "valor"; valores: Record<MoradorId, number> }
  /**
   * Cada um tem um número de cotas: quem tem 2 paga o dobro de quem tem 1.
   * Quem não declarou tem 1, então a regra nasce igual a "igual".
   */
  | { tipo: "cotas"; cotas: Record<MoradorId, number> }
  /**
   * Como no Splitwise: divide por igual e cada um tem um ajuste em reais, para
   * mais ou para menos. A parte de cada um é (custo − soma dos ajustes) / n +
   * o ajuste dele. Sem ajuste nenhum, é "igual".
   */
  | { tipo: "ajuste"; ajustes: Record<MoradorId, number> }
  | {
      /**
       * `uso` conta vezes (inteiros); `horas` conta tempo (decimais). Para o motor são a
       * mesma coisa; muda o que a tela pede.
       */
      tipo: "uso" | "horas";
      usos: Record<MoradorId, number>;
      /** Os usos de cada um que caíram dentro de cada ciclo, quando os usos têm data. */
      usosPorCiclo?: Record<CicloId, Record<MoradorId, number>>;
    };

export type TipoDeRateio = Rateio["tipo"];

// ── Item: um custo, um grupo e uma regra ───────────────────────────────────

export interface Item {
  id: string;
  nome: string;
  custo: Custo;
  participantes: MoradorId[];
  rateio: Rateio;
  /** As regras que este item aceita, quando ele restringe as que o custo permitiria. */
  rateiosDoItem?: TipoDeRateio[];
  /**
   * Quem fica com o centavo que a divisão deste item não fecha. Num item só
   * em dinheiro, as partes saem em centavos inteiros e o resto vai para ele.
   */
  cede?: MoradorId;
}

// ── Fatura ─────────────────────────────────────────────────────────────────

export interface TaxaFixa {
  nome: string;
  valor: number;
}

/**
 * A fatura de um ciclo, como o domínio a recebe. Um ciclo desligado não chega
 * aqui: a tradução só manda os ativos.
 */
export interface Fatura {
  id: CicloId;
  nome: string;
  recurso: Recurso;
  /** Quanto foi consumido, na unidade do recurso. Zero num ciclo sem recurso. */
  quantidade: number;
  valor: number;
  /** Forma atual: as taxas linha a linha. */
  taxas?: TaxaFixa[];
  /** Forma antiga: as taxas como um total só. */
  taxasFixas?: number;
  /** Tamanho do ciclo em dias, quando ele não coincide com o período. */
  dias?: number;
  /**
   * Como se divide o que sobra deste ciclo. Sem regra, vai pela régua do uso comum
   * (`calibragem`).
   */
  rateio?: Rateio;
  /** Quem divide o que sobra da fatura (e as taxas). Sem a lista, todos os moradores. */
  participantes?: MoradorId[];
}

// ── Ciclo ──────────────────────────────────────────────────────────────────

export interface Periodo {
  /** Tamanho do fechamento em dias. Sem ele, vale o mês de referência. */
  dias?: number;
  mes: number;
  ano: number;
}

// ── Presença: quem estava em casa, dia a dia ───────────────────────────────

/**
 * Para cada dia de um ciclo, quem estava em casa. O domínio não sabe de datas: a tradução
 * converte as ausências e as estadias nestas listas. Sem elas, a divisão por presença
 * volta a estimar e o fechamento avisa.
 */
export type PresencaPorDia = MoradorId[][];

export interface Presencas {
  mes?: PresencaPorDia;
  porCiclo?: Record<CicloId, PresencaPorDia | undefined>;
}

// ── Casa: o agregado que o fechamento recebe ───────────────────────────────

export interface Estado {
  /** Quanto do uso comum divide por igual; o resto vai pelos dias. De 0 a 1. */
  calibragem?: number;
  periodo: Periodo;
  /** Os ciclos ativos, na ordem da casa. Até 8. */
  faturas: Fatura[];
  moradores: Morador[];
  itens: Item[];
  presencas?: Presencas;
}

// ── Alocação: o resultado de aplicar uma regra a um custo ──────────────────

export interface Fatia {
  moradorId: MoradorId;
  peso: number;
  proporcao: number;
  total: number;
}

export interface ItemCalculado {
  id: string;
  nome: string;
  /** Item que o fechamento criou sozinho: o uso comum e as taxas fixas. */
  automatico: boolean;
  /** O id do ciclo de onde o custo saiu, "reais", ou "mista" quando sai de mais de um. */
  origem: CicloId | "reais" | "mista";
  custoTotal: number;
  fatias: Fatia[];
}

// ── Explicação: o que cada um paga e por quê ───────────────────────────────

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

// ── Fechamento ─────────────────────────────────────────────────────────────

export interface CicloCalculado {
  id: CicloId;
  nome: string;
  recurso: Recurso;
  dias: number;
  diasContados: Record<MoradorId, number>;
  /** Reais por unidade consumida. Zero num ciclo sem recurso. */
  tarifa: number;
  valor: number;
  /** O que nenhum item explicou e virou uso comum. */
  sobra: number;
}

export interface Resultado {
  diasNoPeriodo: number;
  diasContados: Record<MoradorId, number>;
  somaDiasContados: number;
  /** Um por ciclo ativo, na ordem em que vieram. */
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
