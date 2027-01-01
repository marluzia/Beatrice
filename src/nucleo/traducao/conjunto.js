import { calcular as fecharNoDominio } from "../motor.ts";
import { num } from "../formato.js";
import {
  ciclosForaDoCorte,
  diasDaJanela,
  janelaDoFechamento,
  ultimoDiaDaJanela,
} from "../agenda/datas.js";
import { aceitaItens, ciclosLigados, doCiclo } from "../ciclos.js";
import { faturaParaMotor, janelaDaFatura } from "./fatura.js";
import { diasForaNaJanela, polaridadeDaPessoa, presentesPorDia } from "./morador.js";
import { itemParaMotor } from "./item.js";
import { estadoDaConta } from "../naConta.js";
import { MOEDA_PADRAO, moedaValida, trocarSimbolo } from "../moedas.js";
import { alertaDeLavagens } from "./uso.js";

function semContasDaCalculadora(item, naCalculadora) {
  const porCiclo = item.custo?.porCiclo;
  if (!porCiclo || naCalculadora.size === 0) return item;
  const fica = Object.fromEntries(Object.entries(porCiclo).filter(([id]) => !naCalculadora.has(id)));
  return { ...item, custo: { ...item.custo, porCiclo: fica } };
}

export function paraMotor(estado) {
  const { mes, ano } = estado.periodo;
  const periodo = { mes, ano };
  const ligados = ciclosLigados(estado);
  const doFechamento = janelaDoFechamento(estado.ciclos, periodo, estado.corte);
  const janelas = Object.fromEntries(ligados.map((c) => [c.id, janelaDaFatura(c, periodo)]));
  const polaridade = (m) => polaridadeDaPessoa(estado, m);

  const porCiclo = (f) => Object.fromEntries(ligados.map((c) => [c.id, f(janelas[c.id])]));
  const naCalculadora = new Set(ligados.filter((c) => !aceitaItens(c)).map((c) => c.id));

  return {
    calibragem: num(estado.calibragem),
    periodo: { mes, ano, dias: diasDaJanela(doFechamento, periodo) },
    faturas: ligados.map((c) => faturaParaMotor(c, periodo)),
    moradores: estado.moradores.map((m) => ({
      id: m.id,
      nome: m.nome,
      diasFora: diasForaNaJanela(m, doFechamento, polaridade(m)),
      diasForaPorCiclo: porCiclo((janela) => diasForaNaJanela(m, janela, polaridade(m))),
    })),
    itens: estado.itens.map((i) => semContasDaCalculadora(itemParaMotor(i, janelas, doFechamento), naCalculadora)),
    presencas: {
      mes: presentesPorDia(estado.moradores, doFechamento, polaridade),
      porCiclo: porCiclo((janela) => presentesPorDia(estado.moradores, janela, polaridade)),
    },
  };
}

const curto = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export function alertaDoCorte(estado) {
  const fora = ciclosForaDoCorte(estado.ciclos, estado.periodo, estado.corte);
  if (fora.length === 0) return [];

  const corte = ultimoDiaDaJanela(janelaDoFechamento(estado.ciclos, estado.periodo, estado.corte));

  return fora.map(({ ciclo, fim, quando }) => ({
    nivel: "aviso",
    texto:
      quando === "seguinte"
        ? `O ciclo ${doCiclo(ciclo)} termina em ${curto(fim)}, depois do corte (${curto(corte)}). Pela regra do corte, ele pertence ao período seguinte.`
        : `O ciclo ${doCiclo(ciclo)} termina em ${curto(fim)}, antes deste período começar. Pela regra do corte, ele pertence ao período anterior.`,
  }));
}

export const calcular = (estadoCompleto) => {
  const estado = estadoDaConta(estadoCompleto);
  const resultado = fecharNoDominio(paraMotor(estado));
  const extras = [...alertaDeLavagens(estado), ...alertaDoCorte(estado)];
  const comExtras = extras.length ? { ...resultado, alertas: [...resultado.alertas, ...extras] } : resultado;
  const moeda = moedaValida(estadoCompleto.moeda);
  if (moeda === MOEDA_PADRAO) return comExtras;
  return { ...comExtras, alertas: comExtras.alertas.map((a) => ({ ...a, texto: trocarSimbolo(a.texto, moeda) })) };
};
