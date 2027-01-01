import { transferenciasDe } from "./acerto.js";
import { janelaDoFechamento } from "./agenda/datas.js";
import { periodosFechados, transportar } from "./periodos.js";
import { chaveDaTransferencia, nomeDe } from "./resumo.js";

export const cessoesEmAberto = (estado) => periodosFechados(estado).filter((p) => p.cessao && !p.cessao.quem);

export function quemResponde(estado, periodo) {
  const vivos = new Set((estado.moradores ?? []).map((m) => m.id));
  return (periodo.cessao?.saldos ?? []).map((s) => s.moradorId).filter((id) => vivos.has(id));
}

export const perguntasPara = (estado, id) =>
  id ? cessoesEmAberto(estado).filter((p) => quemResponde(estado, p).includes(id) && p.cessao.respostas?.[id] === undefined) : [];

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

export function conferirCessoes(estado, agora = new Date().toISOString()) {
  return cessoesEmAberto(estado).reduce((e, p) => {
    const grupo = quemResponde(e, p);
    const faltam = grupo.filter((id) => p.cessao.respostas?.[id] === undefined);
    if (grupo.length === 0 || faltam.length > 1) return e;
    return ceder(e, p, faltam[0] ?? grupo[grupo.length - 1], true, agora);
  }, estado);
}

export function responderCessao(estado, idDoPeriodo, quem, cede, agora = new Date().toISOString()) {
  const p = perguntasPara(estado, quem).find((x) => x.id === idDoPeriodo);
  if (!p) return estado;
  if (cede) return ceder(estado, { ...p, cessao: { ...p.cessao, respostas: { ...p.cessao.respostas, [quem]: true } } }, quem, false, agora);
  const respondido = { ...p, cessao: { ...p.cessao, respostas: { ...p.cessao.respostas, [quem]: false } } };
  return conferirCessoes({ ...estado, periodosFechados: periodosFechados(estado).map((x) => (x.id === p.id ? respondido : x)) }, agora);
}
