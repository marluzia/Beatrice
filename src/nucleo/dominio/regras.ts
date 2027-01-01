import type { Item, MoradorId, Mundo, PresencaPorDia, TipoDeRateio } from "./tipos.ts";
import type { DiasContados } from "./morador.ts";
import { entreZeroEUm, somar } from "./numeros.ts";
import { usosPorPessoa } from "./uso.ts";

export interface ContextoDaRegra {
  item: Item;
  diasContados: DiasContados;
  diasNoCiclo: number;
  mundo: Mundo;
  presentes?: PresencaPorDia;
  custoTotal?: number;
}

export type Pesos = Record<MoradorId, number>;

export interface RegraDeAlocacao {
  chave: TipoDeRateio;
  oferecida: boolean;
  serveParaPorUso: boolean;
  pesos: (ctx: ContextoDaRegra) => Pesos;
  exata?: (ctx: ContextoDaRegra) => boolean;
}

const cadaUm = (item: Item, peso: (id: MoradorId) => number): Pesos =>
  Object.fromEntries(item.participantes.map((id) => [id, peso(id)]));

export function somaDeclarada(item: Item): number {
  const tabela =
    item.rateio.tipo === "porcentagem"
      ? item.rateio.porcentagens
      : item.rateio.tipo === "valor"
        ? item.rateio.valores
        : null;

  if (!tabela) return 0;
  return somar(item.participantes.map((id) => Math.max(0, tabela[id] ?? 0)));
}

export const regraDeclarada = (item: Item): boolean =>
  item.rateio.tipo === "porcentagem" || item.rateio.tipo === "valor";

export function fatiasPorPresencaExata(
  participantes: MoradorId[],
  presentes: PresencaPorDia,
): Pesos {
  const fatias: Pesos = {};
  for (const id of participantes) fatias[id] = 0;

  const quantos = participantes.length;
  if (quantos === 0 || presentes.length === 0) return fatias;

  const doItem = new Set(participantes);

  for (const noDia of presentes) {
    const presentesDoItem = noDia.filter((id) => doItem.has(id));

    if (presentesDoItem.length === 0) {
      for (const id of participantes) fatias[id] += 1 / quantos;
      continue;
    }

    const porCabeca = 1 / presentesDoItem.length;
    for (const id of presentesDoItem) fatias[id] += porCabeca;
  }

  return fatias;
}

export const MAXIMO_PARA_PRESENCA = 12;

export function ausentesEntre(
  participantes: MoradorId[],
  diasContados: DiasContados,
  diasNoPeriodo: number,
): number {
  return participantes.filter((id) => (diasContados[id] ?? 0) < diasNoPeriodo).length;
}

export function fatiasPorPresenca(
  participantes: MoradorId[],
  diasContados: DiasContados,
  diasNoCiclo: number,
): Pesos {
  const fatias: Pesos = {};
  for (const id of participantes) fatias[id] = 0;

  const quantos = participantes.length;
  if (quantos === 0) return fatias;

  if (diasNoCiclo <= 0) {
    for (const id of participantes) fatias[id] = 1 / quantos;
    return fatias;
  }

  const presenca = participantes.map((id) =>
    entreZeroEUm((diasContados[id] ?? 0) / diasNoCiclo),
  );

  let ninguem = 0;
  const combinacoes = 1 << quantos;

  for (let mascara = 0; mascara < combinacoes; mascara++) {
    let probabilidade = 1;
    let presentes = 0;

    for (let i = 0; i < quantos; i++) {
      const estaPresente = (mascara >> i) & 1;
      probabilidade *= estaPresente ? presenca[i] : 1 - presenca[i];
      if (estaPresente) presentes++;
    }

    if (probabilidade === 0) continue;

    if (presentes === 0) {
      ninguem += probabilidade;
      continue;
    }

    const porCabeca = probabilidade / presentes;
    for (let i = 0; i < quantos; i++) {
      if ((mascara >> i) & 1) fatias[participantes[i]] += porCabeca;
    }
  }

  if (ninguem > 0) {
    for (const id of participantes) fatias[id] += ninguem / quantos;
  }

  return fatias;
}

const pelosDias = ({ item, diasContados }: ContextoDaRegra): Pesos =>
  cadaUm(item, (id) => diasContados[id] ?? 0);

export const temPresencaExata = (ctx: ContextoDaRegra): boolean =>
  Array.isArray(ctx.presentes) &&
  ctx.presentes.length > 0 &&
  ctx.presentes.length === ctx.diasNoCiclo;

export function partesDoAjuste(item: Item, custoTotal: number): Pesos {
  const ajustes = item.rateio.tipo === "ajuste" ? item.rateio.ajustes : {};
  const quantos = item.participantes.length;
  if (quantos === 0) return {};
  const soma = somar(item.participantes.map((id) => ajustes[id] ?? 0));
  const base = (custoTotal - soma) / quantos;
  return cadaUm(item, (id) => base + (ajustes[id] ?? 0));
}

export const REGRAS: Record<TipoDeRateio, RegraDeAlocacao> = {
  igual: {
    chave: "igual",
    oferecida: true,
    serveParaPorUso: true,
    pesos: ({ item }) => cadaUm(item, () => 1),
  },

  porcentagem: {
    chave: "porcentagem",
    oferecida: true,
    serveParaPorUso: true,
    pesos: ({ item }) => {
      const declaradas = item.rateio.tipo === "porcentagem" ? item.rateio.porcentagens : {};
      return cadaUm(item, (id) => Math.max(0, declaradas[id] ?? 0));
    },
    exata: ({ item }) => Math.abs(somaDeclarada(item) - 100) < 0.005,
  },

  valor: {
    chave: "valor",
    oferecida: true,
    serveParaPorUso: true,
    pesos: ({ item }) => {
      const declarados = item.rateio.tipo === "valor" ? item.rateio.valores : {};
      return cadaUm(item, (id) => Math.max(0, declarados[id] ?? 0));
    },
  },

  cotas: {
    chave: "cotas",
    oferecida: true,
    serveParaPorUso: true,
    pesos: ({ item }) => {
      const cotas = item.rateio.tipo === "cotas" ? item.rateio.cotas : {};
      return cadaUm(item, (id) => {
        const c = cotas[id];
        return typeof c === "number" && Number.isFinite(c) ? Math.max(0, c) : 1;
      });
    },
  },

  ajuste: {
    chave: "ajuste",
    oferecida: true,
    serveParaPorUso: true,
    pesos: ({ item, custoTotal }) => {
      const partes = partesDoAjuste(item, custoTotal ?? 0);
      return cadaUm(item, (id) => Math.max(0, partes[id] ?? 0));
    },
    exata: ({ item, custoTotal }) =>
      Object.values(partesDoAjuste(item, custoTotal ?? 0)).every((v) => v >= -0.005),
  },

  dias: {
    chave: "dias",
    oferecida: true,
    serveParaPorUso: false,
    pesos: pelosDias,
  },

  horas: {
    chave: "horas",
    oferecida: true,
    serveParaPorUso: true,
    pesos: (ctx) => {
      const horas = usosPorPessoa(ctx.item, ctx.mundo);
      return cadaUm(ctx.item, (id) => horas[id] ?? 0);
    },
  },

  presenca: {
    chave: "presenca",
    oferecida: true,
    serveParaPorUso: false,
    pesos: (ctx) => {
      if (temPresencaExata(ctx)) {
        const fatias = fatiasPorPresencaExata(ctx.item.participantes, ctx.presentes!);
        return cadaUm(ctx.item, (id) => fatias[id]);
      }

      if (ctx.item.participantes.length > MAXIMO_PARA_PRESENCA) return pelosDias(ctx);

      const fatias = fatiasPorPresenca(ctx.item.participantes, ctx.diasContados, ctx.diasNoCiclo);
      return cadaUm(ctx.item, (id) => fatias[id]);
    },
    exata: (ctx) =>
      temPresencaExata(ctx) ||
      ausentesEntre(ctx.item.participantes, ctx.diasContados, ctx.diasNoCiclo) <= 1,
  },

  uso: {
    chave: "uso",
    oferecida: true,
    serveParaPorUso: true,
    pesos: (ctx) => {
      const usos = usosPorPessoa(ctx.item, ctx.mundo);
      return cadaUm(ctx.item, (id) => usos[id] ?? 0);
    },
  },

  misto: {
    chave: "misto",
    oferecida: false,
    serveParaPorUso: false,
    pesos: ({ item, diasContados }) => {
      const k = entreZeroEUm(item.rateio.tipo === "misto" ? item.rateio.igual : 0);
      const quantos = item.participantes.length;
      const soma = item.participantes.reduce((t, x) => t + (diasContados[x] ?? 0), 0);

      return cadaUm(item, (id) => {
        const porDias = soma > 0 ? (diasContados[id] ?? 0) / soma : 1 / quantos;
        return (1 - k) * porDias + k / quantos;
      });
    },
  },
};

export const regraDe = (tipo: TipoDeRateio): RegraDeAlocacao => REGRAS[tipo] ?? REGRAS.igual;

export function rateiosPermitidos(_item: Item): TipoDeRateio[] {
  return Object.values(REGRAS)
    .filter((r) => r.oferecida)
    .map((r) => r.chave);
}

export function rateiosSugeridos(item: Item): TipoDeRateio[] {
  const permitidas = rateiosPermitidos(item);
  const doItem = item.rateiosDoItem;
  return doItem ? permitidas.filter((r) => doItem.includes(r)) : permitidas;
}

export function pesosDe(ctx: ContextoDaRegra): { pesos: Pesos; soma: number } {
  const pesos = regraDe(ctx.item.rateio.tipo).pesos(ctx);
  const { participantes } = ctx.item;

  let soma = somar(Object.values(pesos));

  if (soma <= 0 && participantes.length > 0) {
    for (const id of participantes) pesos[id] = 1;
    soma = participantes.length;
  }

  return { pesos, soma };
}

export function regraExata(ctx: ContextoDaRegra): boolean {
  const regra = regraDe(ctx.item.rateio.tipo);
  return regra.exata ? regra.exata(ctx) : true;
}
