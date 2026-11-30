// Os períodos de um conjunto: o que está aberto e os que já foram fechados.
//
// O período nasce do dia 1 do mês vigente ao dia 1 do mês seguinte (o dia 1
// seguinte não conta: é onde o próximo começa). Fechar o conjunto (concluir o
// Fechar contas) guarda o período como ficou: as datas, o total, a parte de
// cada um e as transferências. O próximo período começa exatamente no fim do
// anterior; dali em diante o início fica travado, e só o fim se escolhe.
//
//   periodosFechados: [{ id, de, ate, mes, ano, total, porPessoa, transferencias, fechadoEm }]
//
// As despesas avulsas do período fechado ficam no conjunto (são história), mas
// saem da conta (`fechadoEm`): nenhuma é cobrada duas vezes.

import { acertoDe } from "./acerto.js";
import { cessaoDe } from "./cessao.js";
import { janelaDoFechamento, mesDaMaiorParte, somarAnos, somarDias } from "./calendario.js";
import { chaveDaTransferencia, diasAte } from "./resumo.js";

/** Quantos dias vão de um dia ao outro (o fim não conta), pelo menos um. */
const diasEntre = (de, ate) => Math.max(1, diasAte(de, ate));
import { totalDaFatura } from "./traducao/fatura.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { MESES } from "./formato.js";

/** Um período tem no mínimo 25 e no máximo 40 dias. */
export const DIAS_MINIMOS = 25;
export const DIAS_MAXIMOS = 40;
/** A temporada vai até 90 dias. */
export const DIAS_DA_TEMPORADA = 90;

/**
 * Traz a janela [de, ate) para o tamanho permitido. Mexe no lado que não foi
 * mudado: se só o início mudou (em relação a `anterior`), acerta o início;
 * senão, o fim.
 */
export function noTamanhoDoPeriodo(janela, anterior = null, maximo = DIAS_MAXIMOS) {
  if (!janela?.de || !janela?.ate) return janela;
  const dias = diasEntre(janela.de, janela.ate);
  if (dias >= DIAS_MINIMOS && dias <= maximo) return janela;
  const alvo = Math.min(maximo, Math.max(DIAS_MINIMOS, dias));
  const mexeuNoInicio = anterior && anterior.de !== janela.de && anterior.ate === janela.ate;
  return mexeuNoInicio ? { de: somarDias(janela.ate, -alvo), ate: janela.ate } : { de: janela.de, ate: somarDias(janela.de, alvo) };
}

/**
 * A temporada vale por um ano desde que o conjunto foi criado: o período (de
 * até 90 dias) não passa do último dia desse ano. Criada em 15/11/2026, o fim
 * vai no máximo até 14/11/2027. Sem data de criação, sem limite.
 */
export function ultimoDiaDaTemporada(estado) {
  const criou = (Array.isArray(estado?.movimentos) ? estado.movimentos : []).find((m) => m.tipo === "criou")?.quando;
  const criado = criou || (typeof estado?.desde === "string" && estado.desde) || null;
  return criado ? somarDias(somarAnos(criado.slice(0, 10), 1), -1) : null;
}

/** A janela da temporada dentro do ano dela: o fim não passa do último dia. */
export function dentroDoAnoDaTemporada(janela, estado) {
  const ultimo = ultimoDiaDaTemporada(estado);
  if (!janela || !ultimo) return janela;
  const teto = somarDias(ultimo, 1);
  return janela.ate > teto ? { ...janela, ate: teto } : janela;
}

/** O mesmo dia no mês seguinte (31/01 → 28/02, o último dia que existir). */
export function mesDepois(iso) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  const alvo = new Date(Date.UTC(ano, mes, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(dia, ultimo));
  return alvo.toISOString().slice(0, 10);
}

/** Os períodos fechados, do mais antigo ao mais novo. */
export const periodosFechados = (estado) => (Array.isArray(estado?.periodosFechados) ? estado.periodosFechados : []);

/** Depois de um fechamento, o início do período fica travado: é o fim do anterior. */
export function inicioTravado(estado) {
  const fechados = periodosFechados(estado);
  return fechados.length > 0 ? fechados[fechados.length - 1].ate : null;
}

/** Fecha o período aberto e abre o próximo, que começa no fim dele. */
export function fecharPeriodo(estado, resultado, agora = new Date().toISOString(), { automatico = false } = {}) {
  const janela = janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);
  const acerto = acertoDe(estado, resultado);
  const cessao = cessaoDe(estado, resultado);
  const pagamentos = estado.pagamentos ?? {};

  const fechado = {
    id: `p-${janela.de}`,
    de: janela.de,
    ate: janela.ate,
    mes: estado.periodo?.mes ?? null,
    ano: estado.periodo?.ano ?? null,
    total: Math.round((resultado?.somaDevida ?? 0) * 100),
    porPessoa: cessao.porMorador,
    transferencias: acerto.precisaCeder
      ? []
      : acerto.transferencias.map((t) => ({ de: t.de, para: t.para, centavos: t.centavos, confirmada: Boolean(pagamentos[chaveDaTransferencia(t)]) })),
    fechadoEm: agora,
    ...(automatico ? { automatico: true } : {}),
  };

  // O próximo período: começa no fim deste e dura os mesmos dias.
  const corte = noTamanhoDoPeriodo({ de: janela.ate, ate: somarDias(janela.ate, diasEntre(janela.de, janela.ate)) });

  // O que cada ciclo ligado custou fica para o gráfico "Os ciclos".
  const historico = {
    mes: fechado.mes,
    ano: fechado.ano,
    valores: Object.fromEntries((estado.ciclos ?? []).filter((c) => c.ativa !== false).map((c) => [c.id, totalDaFatura(c)])),
  };

  const ehAvulsa = (i) => i.especie === "reais" || (i.especie === "porUso" && i.origemUso === "reais");
  const doPeriodo = (i) => typeof i.data === "string" && i.data < janela.ate;

  // As transferências que ficaram pendentes não somem: entram no período
  // seguinte como despesa (quem devia "deve" a quem ia receber) e são
  // recalculadas junto com as outras despesas.
  const mesDoFechado = fechado.mes ? `${MESES[fechado.mes - 1]}${fechado.ano ? `/${fechado.ano}` : ""}` : "período anterior";
  const pendentes = acerto.precisaCeder ? [] : acerto.transferencias.filter((t) => !pagamentos[chaveDaTransferencia(t)]);
  const transportadas = pendentes.map((t) => ({
    ...criarItem(modeloPorChave("outra"), [t.de]),
    nome: `Pendente de ${mesDoFechado}: ${t.deNome ?? "alguém"} → ${t.paraNome ?? "alguém"}`,
    especie: "reais",
    valor: (t.centavos / 100).toFixed(2).replace(".", ","),
    rateio: "igual",
    participantes: [t.de],
    pagoPor: t.para,
    data: janela.ate,
    transportada: fechado.id,
    criadoEm: agora,
  }));

  return {
    ...estado,
    periodosFechados: [...periodosFechados(estado), fechado],
    corte,
    periodo: { ...estado.periodo, ...(mesDaMaiorParte(corte) ?? {}), dias: undefined },
    historicoDeCiclos: [...(estado.historicoDeCiclos ?? []), historico].slice(-11),
    // As transferências confirmadas e quem cede são do período que fechou.
    pagamentos: {},
    quemCede: null,
    // As faturas recomeçam: cada ciclo tem uma por período.
    ciclos: (estado.ciclos ?? []).map((c) => ({
      ...c,
      janela: null,
      vencimento: null,
      pagoPor: null,
      pagoEm: null,
      linhas: (c.linhas ?? []).map((l) => ({ ...l, quantidade: "", valor: "" })),
    })),
    // As avulsas do período ficam como história, fora da conta.
    itens: [
      ...(estado.itens ?? []).map((i) => (ehAvulsa(i) && doPeriodo(i) && !i.fechadoEm ? { ...i, fechadoEm: fechado.id } : i)),
      ...transportadas,
    ],
  };
}

/**
 * Passou da data final, o período fecha sozinho e o próximo começa no fim
 * dele, com os mesmos dias, quantas vezes for preciso até chegar a hoje.
 * `calcular` é o motor (recebe o estado, devolve o resultado).
 */
export function rolarPeriodos(estado, calcular, hoje, limite = 24) {
  let e = estado;
  for (let i = 0; i < limite; i += 1) {
    const { ate } = janelaDoFechamento(e.ciclos ?? [], e.periodo, e.corte);
    if (!ate || ate > hoje) break;
    e = fecharPeriodo(e, calcular(e), `${ate}T00:00:00.000Z`, { automatico: true });
  }
  return e;
}

/** O período aberto, para a lista do Financeiro: as datas e se já houve fechamento antes. */
export function periodoAberto(estado) {
  const janela = janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);
  return { de: janela.de, ate: janela.ate, ultimoDia: somarDias(janela.ate, -1) };
}
