import { calcular } from "./adaptador.js";
import { acertoDe } from "./acerto.js";
import { dataAgendada } from "./lembretes.js";
import { semPendentes } from "./naConta.js";
import { retratoSeguro } from "./retrato.js";
import { cessaoDe } from "./cessao.js";
import { janelaDoFechamento, mesDaMaiorParte, somarDias } from "./agenda/datas.js";
import { chaveDaTransferencia, diasAte, todasAsDespesas } from "./resumo.js";

const duracaoEmDias = (de, ate) => Math.max(1, diasAte(de, ate));
import { configuracaoDaFatura } from "./ciclos.js";
import { totalDaFatura } from "./traducao/fatura.js";
import { criarItem, modeloPorChave } from "./catalogo.js";
import { MESES } from "./formato.js";

export const DIAS_MINIMOS = 25;
export const DIAS_MAXIMOS = 40;
export const DIAS_MINIMOS_DA_TEMPORADA = 2;
export const DIAS_DA_TEMPORADA = 90;

export function noTamanhoDoPeriodo(janela, anterior = null, maximo = DIAS_MAXIMOS, minimo = DIAS_MINIMOS) {
  if (!janela?.de || !janela?.ate) return janela;
  const dias = duracaoEmDias(janela.de, janela.ate);
  if (dias >= minimo && dias <= maximo) return janela;
  const alvo = Math.min(maximo, Math.max(minimo, dias));
  const mexeuNoInicio = anterior && anterior.de !== janela.de && anterior.ate === janela.ate;
  return mexeuNoInicio ? { de: somarDias(janela.ate, -alvo), ate: janela.ate } : { de: janela.de, ate: somarDias(janela.de, alvo) };
}

export const periodosFechados = (estado) => (Array.isArray(estado?.periodosFechados) ? estado.periodosFechados : []);

export function inicioTravado(estado) {
  const fechados = periodosFechados(estado);
  return fechados.length > 0 ? fechados[fechados.length - 1].ate : null;
}

function emPartes(porPessoa, total, quemCede) {
  const partes = Object.entries(porPessoa)
    .map(([id, v]) => [id, Math.round((v ?? 0) * 100)])
    .filter(([, c]) => c !== 0);
  const dono = partes.find(([id]) => id === quemCede) ?? [...partes].sort((a, b) => b[1] - a[1])[0];
  if (dono) dono[1] += total - partes.reduce((s, [, c]) => s + c, 0);
  return partes;
}

const mesDoPeriodo = (p) => (p.mes ? `${MESES[p.mes - 1]}${p.ano ? `/${p.ano}` : ""}` : "período anterior");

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

  const corte = noTamanhoDoPeriodo({ de: janela.ate, ate: somarDias(janela.ate, dias ?? duracaoEmDias(janela.de, janela.ate)) });

  const historico = {
    mes: fechado.mes,
    ano: fechado.ano,
    valores: Object.fromEntries((estado.ciclos ?? []).filter((c) => c.ativa !== false).map((c) => [c.id, totalDaFatura(c)])),
  };

  const mesDoFechado = mesDoPeriodo(fechado);
  const pendentes = transferencias.filter((t) => !pagamentos[chaveDaTransferencia(t)]);
  const transportadas = transportar(pendentes, fechado, janela.ate, agora);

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
  const lembreteDoPeriodo = (l) => (l.data || !l.fixado) && (dataAgendada(l) ?? janela.ate) < janela.ate;

  return {
    ...estado,
    periodosFechados: [...periodosFechados(estado), fechado],
    corte,
    periodo: { ...estado.periodo, ...(mesDaMaiorParte(corte) ?? {}), dias: undefined },
    historicoDeCiclos: [...(estado.historicoDeCiclos ?? []), historico].slice(-11),
    pagamentos: {},
    quemCede: null,
    ciclos: (estado.ciclos ?? []).map((c) => ({
      ...c,
      anterior: configuracaoDaFatura(c),
      janela: null,
      vencimento: null,
      pagoPor: null,
      pagoEm: null,
      linhas: (c.linhas ?? []).map((l) => ({ ...l, quantidade: "", valor: "" })),
    })),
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

const janelaAberta = (estado) => janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);

export function acertaDesde(estado, hoje) {
  const dia = somarDias(janelaAberta(estado).de, DIAS_MINIMOS - 1);
  return hoje >= dia ? null : dia;
}

export function janelaDoAcerto(estado, hoje) {
  const janela = janelaAberta(estado);
  const amanha = somarDias(hoje, 1);
  return acertaDesde(estado, hoje) || janela.ate <= amanha ? janela : { de: janela.de, ate: amanha };
}

export function ateHoje(estado, hoje) {
  const janela = janelaDoAcerto(estado, hoje);
  return janela.ate === janelaAberta(estado).ate ? estado : { ...estado, corte: janela };
}

export function acertarHoje(estado, hoje, agora) {
  if (acertaDesde(estado, hoje)) return estado;
  const { de, ate } = janelaAberta(estado);
  const cortado = ateHoje(estado, hoje);
  return fecharPeriodo(cortado, calcular(cortado), agora, { dias: duracaoEmDias(de, ate) });
}

export function rolarPeriodos(estado, calcular, hoje, limite = 24) {
  let e = estado;
  for (let i = 0; i < limite; i += 1) {
    const { ate } = janelaDoFechamento(e.ciclos ?? [], e.periodo, e.corte);
    if (!ate || ate > hoje) break;
    e = fecharPeriodo(e, calcular(e), `${ate}T00:00:00.000Z`, { automatico: true });
  }
  return e;
}

export function periodoAberto(estado) {
  const janela = janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte);
  return { de: janela.de, ate: janela.ate, ultimoDia: somarDias(janela.ate, -1) };
}
