// "Você vai ceder?": o período que fechou sozinho com um centavo sem dono.
//
// Fechando na data, ninguém está ali para escolher quem cede. O período fecha
// assim mesmo e a pergunta vai para cada pessoa do conjunto. Quem responde sim
// primeiro cede. Se todos responderem não antes do último, o último cede.
//
//   periodo.cessao: { residuo, residuoDoAcerto, saldos, pagamentos, respostas: { [id]: bool }, quem, em, porUltimo }
//
// Enquanto ninguém cede, as transferências daquele período não existem (seriam
// de um valor que ainda vai mudar). Decidido, elas saem e as que não estavam
// confirmadas entram na conta do período que estiver aberto.

import { transferenciasDe } from "./acerto.js";
import { janelaDoFechamento } from "./agenda/datas.js";
import { periodosFechados, transportar } from "./periodos.js";
import { chaveDaTransferencia, nomeDe } from "./resumo.js";

/** Os períodos fechados que ainda esperam alguém ceder. */
export const cessoesEmAberto = (estado) => periodosFechados(estado).filter((p) => p.cessao && !p.cessao.quem);

/** Quem responde: as pessoas do período que continuam no conjunto. */
export function quemResponde(estado, periodo) {
  const vivos = new Set((estado.moradores ?? []).map((m) => m.id));
  return (periodo.cessao?.saldos ?? []).map((s) => s.moradorId).filter((id) => vivos.has(id));
}

/** Os períodos em que esta pessoa ainda não respondeu se cede. */
export const perguntasPara = (estado, id) =>
  id ? cessoesEmAberto(estado).filter((p) => quemResponde(estado, p).includes(id) && p.cessao.respostas?.[id] === undefined) : [];

/** A pessoa cede: a parte dela muda, as transferências saem e as não confirmadas entram no período aberto. */
function ceder(estado, periodo, quem, porUltimo, agora) {
  const { residuo, residuoDoAcerto, saldos, pagamentos = {} } = periodo.cessao;
  const daPessoa = (s) => (s.moradorId === quem ? { ...s, saldo: s.saldo - residuoDoAcerto } : s);
  const nome = (id) => saldos.find((s) => s.moradorId === id)?.nome ?? nomeDe(estado, id);
  const transferencias = transferenciasDe(saldos.map(daPessoa)).transferencias.map((t) => ({
    ...t,
    deNome: nome(t.de),
    paraNome: nome(t.para),
    confirmada: Boolean(pagamentos[chaveDaTransferencia(t)]),
  }));
  const decidido = {
    ...periodo,
    porPessoa: { ...periodo.porPessoa, [quem]: (periodo.porPessoa?.[quem] ?? 0) + residuo },
    transferencias,
    retrato: periodo.retrato && {
      ...periodo.retrato,
      emAberto: false,
      pessoas: periodo.retrato.pessoas.map((p) =>
        p.id === quem ? { ...p, parte: p.parte + residuo, saldo: p.saldo - residuoDoAcerto } : p,
      ),
    },
    cessao: { ...periodo.cessao, quem, porUltimo, em: agora },
  };
  const inicio = janelaDoFechamento(estado.ciclos ?? [], estado.periodo, estado.corte).de;
  return {
    ...estado,
    periodosFechados: periodosFechados(estado).map((p) => (p.id === periodo.id ? decidido : p)),
    itens: [...(estado.itens ?? []), ...transportar(transferencias.filter((t) => !t.confirmada), decidido, inicio, agora)],
  };
}

/** Só falta uma pessoa e todas as outras disseram não (ou só ela ficou no conjunto)? É ela quem cede. */
export function conferirCessoes(estado, agora = new Date().toISOString()) {
  return cessoesEmAberto(estado).reduce((e, p) => {
    const grupo = quemResponde(e, p);
    const faltam = grupo.filter((id) => p.cessao.respostas?.[id] === undefined);
    if (grupo.length === 0 || faltam.length > 1) return e;
    return ceder(e, p, faltam[0] ?? grupo[grupo.length - 1], true, agora);
  }, estado);
}

/** A resposta de uma pessoa a "Você vai ceder?". Depois de decidido, não muda mais nada. */
export function responderCessao(estado, idDoPeriodo, quem, cede, agora = new Date().toISOString()) {
  const p = perguntasPara(estado, quem).find((x) => x.id === idDoPeriodo);
  if (!p) return estado;
  if (cede) return ceder(estado, { ...p, cessao: { ...p.cessao, respostas: { ...p.cessao.respostas, [quem]: true } } }, quem, false, agora);
  const respondido = { ...p, cessao: { ...p.cessao, respostas: { ...p.cessao.respostas, [quem]: false } } };
  return conferirCessoes({ ...estado, periodosFechados: periodosFechados(estado).map((x) => (x.id === p.id ? respondido : x)) }, agora);
}
