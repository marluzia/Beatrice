import { rateiosPermitidos, consumoDeclaradoPorHora } from "../motor.ts";
import { num } from "../formato.js";
import { faturaAtiva } from "../agenda/datas.js";
import { cicloPorId, deConta, doCiclo, unidadeDoRecurso } from "../ciclos.js";
import { ciclosDoItem } from "../catalogo.js";
import { emDinheiroPorRegistro } from "../precos.js";
import { consumoDaFatura, valorDoConsumo } from "./fatura.js";
import { quantidadeNaJanela, registrosDe, temUsoDatado, usosDe, usosPorJanela } from "./uso.js";

const emNumeros = (t) => Object.fromEntries(Object.entries(t ?? {}).map(([c, v]) => [c, num(v)]));

export const ciclosDoAparelho = (item) => ciclosDoItem(item);

export function faltaParaItem(item, estado) {
  const ids = ciclosDoItem(item);
  if (ids.length === 0) return [];

  const faltando = [];

  for (const id of ids) {
    const ciclo = cicloPorId(estado, id);
    const ligado = ciclo && faturaAtiva(ciclo);

    if (!ligado) {
      if (item.ciclosLivres) continue;
      faltando.push(`a conta ${ciclo ? deConta(ciclo) : "de onde ele saía"} não está neste fechamento`);
      continue;
    }
    if (consumoDaFatura(ciclo) <= 0) {
      faltando.push(`o consumo ${doCiclo(ciclo)}, em ${unidadeDoRecurso(ciclo.recurso)}`);
    }
    if (valorDoConsumo(ciclo) === 0) {
      faltando.push(`as linhas de consumo da fatura ${deConta(ciclo)}`);
    }
  }

  return faltando;
}

function custoDoItem(item, janelas, doFechamento) {
  if (item.especie === "consumo") {
    return { tipo: "consumo", porCiclo: emNumeros(item.consumoPorCiclo) };
  }

  if (item.especie === "porHora" && temUsoDatado(item) && janelas) {
    const porCiclo = {};
    for (const [ciclo, porHora] of Object.entries(emNumeros(item.porHoraPorCiclo))) {
      if (!janelas[ciclo]) continue;
      porCiclo[ciclo] = porHora * quantidadeNaJanela(item, janelas[ciclo]);
    }
    return { tipo: "consumo", porCiclo };
  }

  if (item.especie === "porHora") {
    return { tipo: "porHora", horas: num(item.horas), porCiclo: emNumeros(item.porHoraPorCiclo) };
  }

  if (item.especie === "porUso") {
    const doPeriodo = item.origemUso === "reais" && temUsoDatado(item) && doFechamento;
    return {
      tipo: "porUso",
      usosTotais: doPeriodo ? quantidadeNaJanela(item, doFechamento) : num(item.usos),
      unitario:
        item.origemUso === "reais"
          ? { origem: "reais", valorPorUso: num(item.valorPorUso) }
          : { origem: "fatura", porCiclo: emNumeros(item.porUsoPorCiclo) },
    };
  }

  return { tipo: "reais", valor: num(item.valor) };
}

const tabelaDe = (item, campo) =>
  Object.fromEntries(
    (item.participantes ?? []).map((id) => [id, num(item[campo]?.[id])]),
  );

function rateioDoItem(item, janelas, doFechamento) {
  if (item.rateio === "porcentagem") {
    return { tipo: "porcentagem", porcentagens: tabelaDe(item, "porcentagens") };
  }

  if (item.rateio === "valor") {
    return { tipo: "valor", valores: tabelaDe(item, "valores") };
  }

  if (item.rateio === "cotas") {
    return {
      tipo: "cotas",
      cotas: Object.fromEntries(
        (item.participantes ?? []).map((id) => {
          const escrito = String(item.cotas?.[id] ?? "").trim();
          return [id, escrito === "" ? 1 : num(escrito)];
        }),
      ),
    };
  }

  if (item.rateio === "ajuste") {
    return { tipo: "ajuste", ajustes: tabelaDe(item, "ajustes") };
  }

  if (item.rateio !== "uso" && item.rateio !== "horas") return { tipo: item.rateio };

  if (item.especie === "porUso" && item.origemUso === "reais" && temUsoDatado(item) && doFechamento) {
    return { tipo: item.rateio, usos: usosPorJanela(item, doFechamento) };
  }

  return {
    tipo: item.rateio,
    usos: Object.fromEntries((item.participantes ?? []).map((id) => [id, usosDe(item, id)])),
    ...(temUsoDatado(item) && janelas && Object.keys(janelas).length > 0
      ? {
          usosPorCiclo: Object.fromEntries(
            Object.entries(janelas).map(([ciclo, janela]) => [ciclo, usosPorJanela(item, janela)]),
          ),
        }
      : {}),
  };
}

export function itemParaMotor(itemDaTela, janelas, doFechamento = null) {
  const emDinheiro = emDinheiroPorRegistro(itemDaTela);
  const pelosRegistros =
    (emDinheiro.rateio === "uso" || emDinheiro.rateio === "horas") && temUsoDatado(emDinheiro);
  const item = pelosRegistros
    ? {
        ...emDinheiro,
        participantes: [
          ...new Set([...(emDinheiro.participantes ?? []), ...registrosDe(emDinheiro).flatMap((r) => r.participantes ?? [])]),
        ],
      }
    : emDinheiro;
  return {
    id: item.id,
    nome: item.nome?.trim() || "Item sem nome",
    custo: custoDoItem(item, janelas, doFechamento),
    participantes: item.participantes ?? [],
    rateio: rateioDoItem(item, janelas, doFechamento),
    rateiosDoItem: item.rateios,
    ...(typeof item.quemCede === "string" && item.quemCede ? { cede: item.quemCede } : {}),
  };
}

const PELO_TEMPO = ["dias", "presenca"];

export const rateiosDoItem = (item, modo) => {
  const todas = rateiosPermitidos(itemParaMotor(item));
  if (modo?.presenca !== "nenhuma") return todas;

  const oferecidas = todas.filter((r) => !PELO_TEMPO.includes(r));

  return oferecidas.includes(item.rateio) ? oferecidas : [item.rateio, ...oferecidas];
};

export const totalDeclaradoPorHora = (item) =>
  Object.fromEntries(
    Object.entries(item.porHoraPorCiclo ?? {}).map(([ciclo, v]) => [
      ciclo,
      consumoDeclaradoPorHora({ porHora: num(v), horas: horasDoAparelho(item) }),
    ]),
  );

export const horasDoAparelho = (item) =>
  temUsoDatado(item)
    ? registrosDe(item).reduce((s, r) => s + (num(r.quantidade) > 0 ? num(r.quantidade) : 1), 0)
    : num(item.horas);
