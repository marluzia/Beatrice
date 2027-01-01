import { distanciaEmDias, mesmoDiaNoMesSeguinte, partesDoDia } from "./agenda/datas.js";
import { novoId, porNome } from "./formato.js";

export const MAXIMO_DE_CICLOS = 8;

export const REGRAS_DA_CALCULADORA = ["igual", "cotas", "porcentagem", "valor", "ajuste", "dias", "horas", "uso"];

export const REGRAS_DO_CICLO = [...REGRAS_DA_CALCULADORA, "comum"];

export const DIVISOES_DO_CICLO = ["calculadora", "registros"];

export function divisaoDoCiclo(ciclo) {
  if (DIVISOES_DO_CICLO.includes(ciclo?.divisao)) return ciclo.divisao;
  if (ehMedido(ciclo)) return "registros";
  return !ciclo?.rateio || ciclo.rateio === "comum" ? "registros" : "calculadora";
}

export const aceitaItens = (ciclo) => ehMedido(ciclo) && divisaoDoCiclo(ciclo) === "registros";

export const RECURSOS = {
  kwh: { chave: "kwh", unidade: "kWh", nome: "energia, em kWh" },
  m3: { chave: "m3", unidade: "m³", nome: "volume, em m³" },
};

export const unidadeDoRecurso = (recurso) => RECURSOS[recurso]?.unidade ?? "";

export const ehMedido = (ciclo) => Boolean(RECURSOS[ciclo?.recurso]);

export function novaLinha(nome = "", comportamento = "consumo") {
  return { id: novoId("l"), nome, quantidade: "", valor: "", comportamento };
}

const DE_FABRICA = {
  luz: {
    nome: "Luz",
    recurso: "kwh",
    linhas: () => [novaLinha("Energia elétrica", "consumo"), novaLinha("Iluminação pública", "igual")],
  },
  agua: {
    nome: "Água",
    recurso: "m3",
    linhas: () => [novaLinha("Tarifa água", "consumo")],
  },
};

const base = (id, nome, recurso, ativa, linhas) => ({
  id,
  nome,
  recurso,
  ativa,
  janela: null,
  vencimento: null,
  pagoPor: null,
  linhas,
});

export function cicloDeFabrica(id, ativa = true) {
  const modelo = DE_FABRICA[id];
  return base(id, modelo.nome, modelo.recurso, ativa, modelo.linhas());
}

export const ciclosDeFabrica = (ativa = true) => [cicloDeFabrica("luz", ativa), cicloDeFabrica("agua", ativa)];

export const quemPagouAFatura = (ciclo) => (ciclo?.pagoEm === null || ciclo?.pagoEm === "" ? null : ciclo?.pagoPor ?? null);

export const naOrdemDaTela = (ciclos) => [...(ciclos ?? [])].sort(porNome);

export function novoCiclo(nome = "", recurso = null) {
  const limpo = String(nome ?? "").trim() || "Nova conta";
  const medido = Boolean(RECURSOS[recurso]);
  return {
    ...base(novoId("c"), limpo, medido ? recurso : null, true, [novaLinha(limpo, "consumo")]),
    ...(medido ? {} : { rateio: "igual", porcentagens: {} }),
  };
}

export const configuracaoDaFatura = (ciclo) =>
  ciclo.pagoPor || ciclo.vencimento || ciclo.janela
    ? { pagoPor: ciclo.pagoPor ?? null, vencimento: ciclo.vencimento ?? null, ate: ciclo.janela?.ate ?? null }
    : ciclo.anterior ?? null;

const FOLGA_DA_LEITURA = 45;

export function faturaComoAnterior(ciclo, { inicio, moradores = [] }) {
  const a = ciclo?.anterior;
  if (!a) return null;
  const dia = partesDoDia(a.vencimento)?.dia;
  let vencimento = dia ? mesmoDiaNoMesSeguinte(a.vencimento, dia) : null;
  while (vencimento && inicio && vencimento < inicio) vencimento = mesmoDiaNoMesSeguinte(vencimento, dia);
  const perto = a.ate && inicio && Math.abs(distanciaEmDias(a.ate, inicio)) <= FOLGA_DA_LEITURA;
  return {
    pagoPor: moradores.some((m) => m.id === a.pagoPor) ? a.pagoPor : null,
    vencimento,
    de: perto ? a.ate : null,
  };
}

export const ciclosDe = (estado) => (Array.isArray(estado?.ciclos) ? estado.ciclos : []);

export const cicloPorId = (estado, id) => ciclosDe(estado).find((c) => c.id === id) ?? null;

export const ciclosLigados = (estado) => ciclosDe(estado).filter((c) => c.ativa !== false);

export const ciclosMedidos = (estado) => ciclosLigados(estado).filter(aceitaItens);

export function doCiclo(ciclo) {
  if (ciclo?.id === "luz") return "da luz";
  if (ciclo?.id === "agua") return "da água";
  return `de ${ciclo?.nome || "uma conta"}`;
}

export function nomeNaFrase(ciclo) {
  if (ciclo?.id === "luz") return "luz";
  if (ciclo?.id === "agua") return "água";
  return ciclo?.nome || "conta";
}

export function deConta(ciclo) {
  if (ciclo?.id === "luz") return "de luz";
  if (ciclo?.id === "agua") return "de água";
  return `de ${ciclo?.nome || "uma conta"}`;
}
