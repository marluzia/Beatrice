import { num } from "../formato.js";
import { diasDaJanela, diasNaJanela, janelaDoFechamento, janelaValida, somarDias } from "../agenda/datas.js";
import { polaridadeDaPessoa, polaridadeDoConjuntoNoModo } from "../modos.js";
import { janelaDaFatura } from "./fatura.js";

export const campoDaPresenca = (polaridade) =>
  polaridade === "presenca" ? "presencas" : "ausencias";

export const datasMarcadas = (morador, polaridade) => {
  const lista = morador?.[campoDaPresenca(polaridade)];
  return Array.isArray(lista) ? lista : [];
};

export function diasForaNaJanela(morador, janela, polaridade = "ausencia") {
  if (polaridade === "nenhuma") return 0;

  if (polaridade === "presenca") {
    const doCiclo = diasDaJanela(janela);
    const dentro = diasNaJanela(datasMarcadas(morador, "presenca"), janela);
    return Math.max(0, doCiclo - dentro);
  }

  if (Array.isArray(morador.ausencias)) return diasNaJanela(morador.ausencias, janela);

  return num(morador.diasFora);
}

const emCasa = (dias, fora) => Math.max(0, Math.min(dias, dias - fora));

export function diasContadosNaFatura(morador, fatura, periodo, polaridade = "ausencia") {
  const janela = janelaDaFatura(fatura, periodo);
  const dias = diasDaJanela(janela, periodo);
  return emCasa(dias, diasForaNaJanela(morador, janela, polaridade));
}

export function diasContadosDe(morador, periodo, ciclos, polaridade = "ausencia", corte = null) {
  const janela = janelaDoFechamento(ciclos, periodo, corte);
  const dias = diasDaJanela(janela, periodo);
  return emCasa(dias, diasForaNaJanela(morador, janela, polaridade));
}

export const polaridadeDoConjunto = (estado) => polaridadeDoConjuntoNoModo(estado);

export { polaridadeDaPessoa };

const paraCada = (polaridade) => (typeof polaridade === "function" ? polaridade : () => polaridade);

export function temDatasMarcadas(morador, polaridade = "ausencia") {
  if (polaridade === "nenhuma") return true;
  if (polaridade === "presenca") return Array.isArray(morador?.presencas);
  return Array.isArray(morador?.ausencias);
}

export const todosComDatas = (moradores, polaridade) =>
  (moradores ?? []).every((m) => temDatasMarcadas(m, paraCada(polaridade)(m)));

export function presentesPorDia(moradores, janela, polaridade = "ausencia") {
  if (!janelaValida(janela)) return undefined;
  if (!todosComDatas(moradores, polaridade)) return undefined;

  const quantos = diasDaJanela(janela);
  if (quantos <= 0) return undefined;

  const daPessoa = (moradores ?? []).map(paraCada(polaridade));
  const marcados = (moradores ?? []).map((m, i) => new Set(datasMarcadas(m, daPessoa[i])));

  const dias = [];
  for (let i = 0; i < quantos; i++) {
    const dia = somarDias(janela.de, i);
    const noDia = [];

    (moradores ?? []).forEach((m, indice) => {
      const marcou = marcados[indice].has(dia);
      const presente = daPessoa[indice] === "presenca" ? marcou : !marcou;
      if (presente) noDia.push(m.id);
    });

    dias.push(noDia);
  }

  return dias;
}
