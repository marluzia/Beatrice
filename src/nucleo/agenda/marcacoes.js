import { simboloDe } from "../moedas.js";
import { MESES, nomeOu, num, reais } from "../formato.js";
import { partesDoDia } from "./datas.js";
import { modoDoConjunto, polaridadeDaPessoa } from "../modos.js";

export const NATUREZAS = ["presenca", "uso", "despesa", "tarefa"];

export const ROTULO_DA_NATUREZA = {
  presenca: { ausencia: "Falta", presenca: "Estadia", nenhuma: "Presença" },
  uso: "Uso",
  despesa: "Despesa",
  tarefa: "Tarefa",
};

export const rotuloDaMarcacao = (e) => (e.natureza === "presenca" ? ROTULO_DA_NATUREZA.presenca[e.polaridade] : ROTULO_DA_NATUREZA[e.natureza]);

const listar = (nomes) => {
  if (nomes.length === 0) return "ninguém";
  if (nomes.length === 1) return nomes[0];
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
};

export function nomesDe(estado, ids) {
  const lista = ids ?? [];
  return estado.moradores
    .map((m, i) => (lista.includes(m.id) ? nomeOu(m.nome, i) : null))
    .filter(Boolean);
}

export const ehDespesaDatada = (item) =>
  typeof item.data === "string" && Boolean(partesDoDia(item.data));

export const fimDoItem = (item) =>
  typeof item.ate === "string" && partesDoDia(item.ate) && item.ate > item.data
    ? item.ate
    : null;

export function agendaDe(estado) {
  const marcacoes = [];
  const lugar = modoDoConjunto(estado).palavras.noLugar ?? "no espaço";

  estado.moradores.forEach((m, i) => {
    const polaridade = polaridadeDaPessoa(estado, m);
    if (polaridade === "nenhuma") return;
    const quem = nomeOu(m.nome, i);
    for (const dia of m[polaridade === "presenca" ? "presencas" : "ausencias"] ?? []) {
      if (!partesDoDia(dia)) continue;
      marcacoes.push({
        id: `p-${m.id}-${dia}`,
        natureza: "presenca",
        polaridade,
        dia,
        moradorId: m.id,
        indice: i,
        titulo: quem,
        detalhe: polaridade === "presenca" ? `esteve ${lugar}` : lugar === "em casa" ? "não dormiu em casa" : `faltou ${lugar}`,
      });
    }
  });

  for (const item of estado.itens ?? []) {
    for (const uso of item.registrosDeUso ?? []) {
      if (!partesDoDia(uso.data)) continue;
      const quantos = num(uso.quantidade) || 1;
      marcacoes.push({
        id: `u-${item.id}-${uso.id}`,
        natureza: "uso",
        dia: uso.data,
        itemId: item.id,
        usoId: uso.id,
        titulo: item.nome,
        detalhe:
          `${quantos === 1 ? "1 uso" : `${quantos} usos`}` +
          ` · ${listar(nomesDe(estado, uso.participantes))}`,
      });
    }

    if (ehDespesaDatada(item)) {
      const valor = num(item.valor);
      const ate = fimDoItem(item);
      const partes = [];

      if (item.especie === "reais") partes.push(valor ? `${simboloDe()} ${reais(valor)}` : "sem valor ainda");
      if (ate) partes.push(`até ${ate.slice(8, 10)}/${ate.slice(5, 7)}`);
      partes.push(listar(nomesDe(estado, item.participantes)));

      marcacoes.push({
        id: `d-${item.id}`,
        natureza: "despesa",
        dia: item.data,
        ate,
        itemId: item.id,
        titulo: item.nome,
        detalhe: partes.join(" · "),
      });
    }
  }

  for (const tarefa of estado.tarefas ?? []) {
    if (!partesDoDia(tarefa.data)) continue;
    marcacoes.push({
      id: `t-${tarefa.id}`,
      natureza: "tarefa",
      dia: tarefa.data,
      tarefaId: tarefa.id,
      titulo: tarefa.nome?.trim() || "Tarefa sem nome",
      detalhe: listar(nomesDe(estado, tarefa.responsaveis)),
    });
  }

  const ordem = (e) => NATUREZAS.indexOf(e.natureza);
  return marcacoes.sort((a, b) => a.dia.localeCompare(b.dia) || ordem(a) - ordem(b));
}

export function agendaPorDia(estado) {
  const mapa = {};
  for (const e of agendaDe(estado)) (mapa[e.dia] ??= []).push(e);
  return mapa;
}

const diaLongo = (iso) => {
  const p = partesDoDia(iso);
  return p ? `${p.dia} de ${MESES[p.mes - 1]}` : iso;
};

export function historicoEmTexto(estado) {
  const agenda = agendaDe(estado);
  if (agenda.length === 0) return [];

  const linhas = [];
  let ultimoDia = null;

  for (const e of agenda) {
    if (e.dia !== ultimoDia) {
      linhas.push(`  ${diaLongo(e.dia)}`);
      ultimoDia = e.dia;
    }
    linhas.push(`    ${rotuloDaMarcacao(e).padEnd(10)} ${e.titulo}   ${e.detalhe}`);
  }

  return linhas;
}
