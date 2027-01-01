import type { Alerta, Item, Morador, MoradorId, Recurso, TotalMorador, Unidade } from "./tipos.ts";
import type { DiasContados } from "./morador.ts";
import type { ItemAlocado } from "./alocacao.ts";
import { escrito, plural } from "./numeros.ts";

export type Totais = Record<MoradorId, TotalMorador>;

export function totaisEmBranco(moradores: Morador[], diasContados: DiasContados): Totais {
  const totais: Totais = {};

  for (const m of moradores) {
    totais[m.id] = {
      moradorId: m.id,
      nome: m.nome,
      diasContados: diasContados[m.id],
      porCiclo: {},
      reais: 0,
      total: 0,
      linhas: [],
    };
  }

  return totais;
}

export function lancarNosTotais(totais: Totais, nome: string, alocado: ItemAlocado): void {
  for (const parcela of alocado.parcelas) {
    const alvo = totais[parcela.moradorId];
    if (!alvo) continue;

    for (const [ciclo, valor] of Object.entries(parcela.porCiclo)) {
      alvo.porCiclo[ciclo] = (alvo.porCiclo[ciclo] ?? 0) + valor;
    }
    alvo.reais += parcela.reais;
    alvo.total += parcela.total;

    if (Math.abs(parcela.total) > 1e-9) alvo.linhas.push({ nome, valor: parcela.total });
  }
}

export const itensSemNinguem = (quantos: number): Alerta => ({
  nivel: "aviso",
  texto:
    quantos === 1
      ? "Um item está sem ninguém marcado e ficou de fora do rateio."
      : `${quantos} itens estão sem ninguém marcado e ficaram de fora do rateio.`,
});

const NOME_DA_UNIDADE: Record<Unidade, string> = { kwh: "kWh", m3: "m³" };

export const consumoPassaDaFatura = (
  ciclo: { id: string; nome: string; recurso: Recurso },
  excesso: number,
): Alerta => {
  const unidade = ciclo.recurso ? NOME_DA_UNIDADE[ciclo.recurso] : "";
  const texto =
    ciclo.id === "luz"
      ? `Os itens de consumo elétrico passam em R$ ${escrito(excesso)} o valor da fatura de luz. Revise os kWh informados.`
      : ciclo.id === "agua"
        ? `Os itens de consumo de água passam em R$ ${escrito(excesso)} o valor da fatura de água. Revise os m³ informados.`
        : `Os itens que saem de ${ciclo.nome} passam em R$ ${escrito(excesso)} o valor da fatura. Revise os ${unidade} informados.`;
  return { nivel: "erro", texto };
};

export const ninguemEmCasa = (): Alerta => ({
  nivel: "aviso",
  texto: "Ninguém passou nenhum dia em casa no período. O uso comum foi dividido em partes iguais.",
});

export const presencaSuposta = (item: Item): Alerta => ({
  nivel: "aviso",
  texto: `"${item.nome}" divide por presença, mais de uma pessoa ficou fora e a agenda não diz quais dias foram. Sem isso a CEDER não sabe se as ausências coincidiram, e supôs que não. Marque os dias de cada um na agenda e esta divisão passa a ser exata.`,
});

export const porcentagemNaoFecha = (item: Pick<Item, "nome">, soma: number): Alerta => ({
  nivel: "aviso",
  texto:
    `As porcentagens de "${item.nome}" somam ${escrito(soma)}%, não 100%. ` +
    `A divisão saiu na proporção do que foi escrito, mas confira se é isso mesmo.`,
});

export const ajusteNaoFecha = (item: Pick<Item, "nome">, custo: number): Alerta => ({
  nivel: "aviso",
  texto:
    `Os ajustes de "${item.nome}" passam do que ele custa (R$ ${escrito(custo)}): alguém ficaria com parte negativa. ` +
    `Essa parte virou zero e o resto foi dividido na proporção do que sobrou. Confira os ajustes.`,
});

export const valorNaoFecha = (item: Item, soma: number, custo: number): Alerta => {
  const diferenca = custo - soma;

  return {
    nivel: "erro",
    texto:
      `"${item.nome}" custa R$ ${escrito(custo)} e os valores lançados somam ` +
      `R$ ${escrito(soma)}: ` +
      (diferenca > 0
        ? `faltam R$ ${escrito(diferenca)} sem dono.`
        : `sobram R$ ${escrito(-diferenca)} a mais do que o item custa.`) +
      " Acerte os valores ou troque a regra de divisão.",
  };
};

export const conjuntoSemPessoa = (somaDevida: number): Alerta => ({
  nivel: "erro",
  texto: `Há R$ ${escrito(somaDevida)} a dividir e nenhuma pessoa cadastrada. Cadastre quem participou do conjunto no período para o rateio existir.`,
});

export function centavosDeDiferenca(
  residuo: number,
  somaArredondada: number,
  somaDevida: number,
): Alerta {
  const quanto = plural(Math.abs(residuo), "centavo", "centavos");

  return {
    nivel: "aviso",
    texto:
      residuo > 0
        ? `Arredondando, a soma dá R$ ${escrito(somaArredondada)} e não os R$ ${escrito(somaDevida)} devidos: ${quanto} de menos. Fiz meu melhor, mas esse sistema monetário não cedeu para mim. Passo a moeda para vocês...`
        : `Arredondando, a soma dá R$ ${escrito(somaArredondada)} contra os R$ ${escrito(somaDevida)} devidos: ${quanto} de sobra. Fiz meu melhor, mas esse sistema monetário não cedeu para mim. Passo a moeda para vocês...`,
  };
}
