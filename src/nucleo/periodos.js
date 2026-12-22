// Os períodos de um conjunto: o que está aberto e os que já foram fechados.
//
// O período nasce do dia 1 do mês vigente ao dia 1 do mês seguinte (o dia 1
// seguinte não conta: é onde o próximo começa). Fechar o conjunto (concluir o
// Fechar contas) guarda o período como ficou: as datas, o total, a parte de
// cada um e as transferências. O próximo período começa exatamente no fim do
// anterior; dali em diante o início fica travado, e só o fim se escolhe.
//
//   periodosFechados: [{ id, de, ate, mes, ano, total, porPessoa, transferencias, retrato, fechadoEm }]
//
// O `retrato` (nucleo/retrato.js) guarda cada pessoa com a parte, o saldo e o
// relatório individual: depois de fechado, o período não tem mais como refazer a conta.
//
// Só fica de fora do fechamento a despesa pendente (que ninguém pagou): ela
// continua pendente no período seguinte. As pagas ficam no conjunto (são
// história), mas saem da conta (`fechadoEm`): nenhuma é cobrada duas vezes. Os
// registros e os lembretes do período ganham a mesma marca, e nada marcado se
// altera mais (`podeEditar`).

import { calcular } from "./adaptador.js";
import { acertoDe } from "./acerto.js";
import { dataAgendada } from "./lembretes.js";
import { semPendentes } from "./naConta.js";
import { retratoSeguro } from "./retrato.js";
import { cessaoDe } from "./cessao.js";
import { janelaDoFechamento, mesDaMaiorParte, somarDias } from "./agenda/datas.js";
import { chaveDaTransferencia, diasAte, todasAsDespesas } from "./resumo.js";

/** Quantos dias vão de um dia ao outro (o fim não conta), pelo menos um. */
const duracaoEmDias = (de, ate) => Math.max(1, diasAte(de, ate));
import { totalDaFatura } from "./traducao/fatura.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { MESES } from "./formato.js";

/** Um período tem no mínimo 25 e no máximo 40 dias. */
export const DIAS_MINIMOS = 25;
export const DIAS_MAXIMOS = 40;
/** A temporada tem de 2 a 90 dias. */
export const DIAS_MINIMOS_DA_TEMPORADA = 2;
export const DIAS_DA_TEMPORADA = 90;

/**
 * Traz a janela [de, ate) para o tamanho permitido. Mexe no lado que não foi
 * mudado: se só o início mudou (em relação a `anterior`), acerta o início;
 * senão, o fim.
 */
export function noTamanhoDoPeriodo(janela, anterior = null, maximo = DIAS_MAXIMOS, minimo = DIAS_MINIMOS) {
  if (!janela?.de || !janela?.ate) return janela;
  const dias = duracaoEmDias(janela.de, janela.ate);
  if (dias >= minimo && dias <= maximo) return janela;
  const alvo = Math.min(maximo, Math.max(minimo, dias));
  const mexeuNoInicio = anterior && anterior.de !== janela.de && anterior.ate === janela.ate;
  return mexeuNoInicio ? { de: somarDias(janela.ate, -alvo), ate: janela.ate } : { de: janela.de, ate: somarDias(janela.de, alvo) };
}

/** Os períodos fechados, do mais antigo ao mais novo. */
export const periodosFechados = (estado) => (Array.isArray(estado?.periodosFechados) ? estado.periodosFechados : []);

/** Depois de um fechamento, o início do período fica travado: é o fim do anterior. */
export function inicioTravado(estado) {
  const fechados = periodosFechados(estado);
  return fechados.length > 0 ? fechados[fechados.length - 1].ate : null;
}

/**
 * As partes de cada um em centavos que somam o total: o que o arredondamento
 * deixa vai para quem cede ou, sem ninguém escolhido, para a maior parte.
 */
function emPartes(porPessoa, total, quemCede) {
  const partes = Object.entries(porPessoa)
    .map(([id, v]) => [id, Math.round((v ?? 0) * 100)])
    .filter(([, c]) => c !== 0);
  const dono = partes.find(([id]) => id === quemCede) ?? [...partes].sort((a, b) => b[1] - a[1])[0];
  if (dono) dono[1] += total - partes.reduce((s, [, c]) => s + c, 0);
  return partes;
}

/** O mês do período, para o nome do que passa dele para o seguinte. */
const mesDoPeriodo = (p) => (p.mes ? `${MESES[p.mes - 1]}${p.ano ? `/${p.ano}` : ""}` : "período anterior");

/** As transferências não confirmadas de um período fechado, como despesas do período aberto. */
export const transportar = (transferencias, fechado, data, agora) =>
  transferencias.map((t) => ({
    ...criarItem(modeloPorChave("outra"), [t.de]),
    nome: `Pendente de ${mesDoPeriodo(fechado)}: ${t.deNome ?? "alguém"} → ${t.paraNome ?? "alguém"}`,
    especie: "reais",
    valor: emTexto(t.centavos),
    rateio: "igual",
    participantes: [t.de],
    pagoPor: t.para,
    data,
    transportada: fechado.id,
    criadoEm: agora,
  }));

const emTexto = (centavos) => (centavos / 100).toFixed(2).replace(".", ",");

/**
 * Fecha o período aberto e abre o próximo, que começa no fim dele. Entra no
 * fechamento tudo o que alguém pagou. Fechando sozinho (`automatico`), depois
 * do fim, o que já é do período seguinte espera por ele. `dias` é quanto dura
 * o próximo (sem ele, o mesmo que este).
 *
 * Se falta alguém ceder, o período fecha assim mesmo e a pergunta vai para
 * todos (`cessao`, em nucleo/votacao.js); as transferências esperam a resposta.
 */
export function fecharPeriodo(estado, resultado, agora = new Date().toISOString(), { automatico = false, dias = null } = {}) {
  const janela = janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);
  const ehAvulsa = (i) => i.especie === "reais" || (i.especie === "porUso" && i.origemUso === "reais");
  const doSeguinte = (i) => automatico && ehAvulsa(i) && typeof i.data === "string" && i.data >= janela.ate;

  const noAcerto = semPendentes({ ...estado, itens: (estado.itens ?? []).filter((i) => !doSeguinte(i)) });
  const doAcerto = calcular(noAcerto);
  const acerto = acertoDe(noAcerto, doAcerto);
  const cessao = cessaoDe(noAcerto, doAcerto);
  const pagamentos = estado.pagamentos ?? {};
  const semDono = cessao.precisaEscolher || acerto.precisaCeder;
  const transferencias = semDono ? [] : acerto.transferencias;

  const fechado = {
    id: `p-${janela.de}`,
    de: janela.de,
    ate: janela.ate,
    mes: estado.periodo?.mes ?? null,
    ano: estado.periodo?.ano ?? null,
    total: Math.round((doAcerto?.somaDevida ?? 0) * 100),
    porPessoa: cessao.porMorador,
    transferencias: transferencias.map((t) => ({ de: t.de, para: t.para, deNome: t.deNome, paraNome: t.paraNome, centavos: t.centavos, confirmada: Boolean(pagamentos[chaveDaTransferencia(t)]) })),
    retrato: retratoSeguro(noAcerto, doAcerto),
    fechadoEm: agora,
    ...(semDono
      ? {
          cessao: {
            residuo: cessao.residuo || acerto.residuo,
            residuoDoAcerto: acerto.residuo,
            saldos: acerto.saldos.map((s) => ({ moradorId: s.moradorId, nome: s.nome, saldo: s.saldo })),
            pagamentos,
            respostas: {},
            quem: null,
          },
        }
      : {}),
    ...(automatico ? { automatico: true } : {}),
  };

  // O próximo período: começa no fim deste e dura os mesmos dias.
  const corte = noTamanhoDoPeriodo({ de: janela.ate, ate: somarDias(janela.ate, dias ?? duracaoEmDias(janela.de, janela.ate)) });

  // O que cada ciclo ligado custou fica para o gráfico "Os ciclos".
  const historico = {
    mes: fechado.mes,
    ano: fechado.ano,
    valores: Object.fromEntries((estado.ciclos ?? []).filter((c) => c.ativa !== false).map((c) => [c.id, totalDaFatura(c)])),
  };

  // As transferências que ficaram pendentes não somem: entram no período
  // seguinte como despesa (quem devia "deve" a quem ia receber) e são
  // recalculadas junto com as outras despesas.
  const mesDoFechado = mesDoPeriodo(fechado);
  const pendentes = transferencias.filter((t) => !pagamentos[chaveDaTransferencia(t)]);
  const transportadas = transportar(pendentes, fechado, janela.ate, agora);

  // A avulsa pendente fica onde está. A fatura recomeça e o registro de uso é
  // do período que fechou: o que ninguém pagou deles segue como uma despesa
  // pendente, com a parte de cada um como estava.
  const itemDe = (id) => (estado.itens ?? []).find((i) => i.id === id.split(":")[0]);
  const deRegistro = (i) => (i?.registrosDeUso ?? []).length > 0;
  const adiadas = acertoDe(estado, resultado)
    .diretas.filter((d) => d.tipo === "fatura" || deRegistro(itemDe(d.id)))
    .map((d) => {
      const partes = emPartes(d.porPessoa, d.centavos, estado.quemCede);
      const ciclo = d.tipo === "fatura" ? (estado.ciclos ?? []).find((c) => `fatura-${c.id}` === d.id) : null;
      return {
        ...criarItem(modeloPorChave("outra"), partes.map(([id]) => id)),
        nome: ciclo ? `${d.nome} de ${mesDoFechado}` : d.nome,
        especie: "reais",
        valor: emTexto(d.centavos),
        rateio: "valor",
        valores: Object.fromEntries(partes.map(([id, c]) => [id, emTexto(c)])),
        pagoPor: null,
        data: janela.ate,
        vencimento: ciclo?.vencimento ?? null,
        adiada: fechado.id,
        criadoEm: agora,
      };
    });

  // O valor de cada registro, que depende da tarifa da fatura, fica como estava.
  const valorDoUso = Object.fromEntries(
    todasAsDespesas(estado, resultado)
      .filter((d) => d.tipo === "registrada")
      .map((d) => [d.id, d.valor]),
  );
  const fecharRegistros = (i) =>
    deRegistro(i)
      ? {
          ...i,
          registrosDeUso: i.registrosDeUso.map((r) =>
            r.fechadoEm || !r.data || r.data >= janela.ate ? r : { ...r, fechadoEm: fechado.id, valorFechado: valorDoUso[`${i.id}:${r.id}`] ?? 0 },
          ),
        }
      : i;
  // O lembrete é do período pelo dia em que aparece na agenda. O fixado sem data continua no quadro.
  const lembreteDoPeriodo = (l) => (l.data || !l.fixado) && (dataAgendada(l) ?? janela.ate) < janela.ate;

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
    // As avulsas pagas ficam como história, fora da conta.
    itens: [
      ...(estado.itens ?? [])
        .map((i) => (ehAvulsa(i) && !i.equipamento && i.pagoPor && !doSeguinte(i) && !i.fechadoEm ? { ...i, fechadoEm: fechado.id } : i))
        .map(fecharRegistros),
      ...transportadas,
      ...adiadas,
    ],
    lembretes: (estado.lembretes ?? []).map((l) => (l.fechadoEm || !lembreteDoPeriodo(l) ? l : { ...l, fechadoEm: fechado.id })),
  };
}

/** O período aberto como [de, ate). */
const janelaAberta = (estado) => janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);

/**
 * Desde quando dá para acertar: o dia em que o período completa 25 dias. Como
 * ele começa onde o último fechou, é também o mínimo entre dois acertos.
 * Devolve null se já dá.
 */
export function acertaDesde(estado, hoje) {
  const dia = somarDias(janelaAberta(estado).de, DIAS_MINIMOS - 1);
  return hoje >= dia ? null : dia;
}

/** A janela que se acerta hoje: antes da data final, o período termina hoje. */
export function janelaDoAcerto(estado, hoje) {
  const janela = janelaAberta(estado);
  const amanha = somarDias(hoje, 1);
  return acertaDesde(estado, hoje) || janela.ate <= amanha ? janela : { de: janela.de, ate: amanha };
}

/** O conjunto com o período até hoje, como o acerto o vê. */
export function ateHoje(estado, hoje) {
  const janela = janelaDoAcerto(estado, hoje);
  return janela.ate === janelaAberta(estado).ate ? estado : { ...estado, corte: janela };
}

/** Acerta o conjunto hoje: fecha o período e o próximo começa amanhã, com a duração que este teria. */
export function acertarHoje(estado, hoje, agora) {
  if (acertaDesde(estado, hoje)) return estado;
  const { de, ate } = janelaAberta(estado);
  const cortado = ateHoje(estado, hoje);
  return fecharPeriodo(cortado, calcular(cortado), agora, { dias: duracaoEmDias(de, ate) });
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
