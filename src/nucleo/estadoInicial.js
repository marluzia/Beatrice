import { MOEDA_PADRAO, moedaValida } from "./moedas.js";
import { novoId } from "./formato.js";
import { ciclosDeFabrica, novaLinha } from "./ciclos.js";
import { somarDias } from "./agenda/datas.js";

const proximoDia = (iso) => somarDias(iso, 1);
import { criarItem, modeloPorChave } from "./catalogo.js";
import { modoDe, PADRAO, PRESETS_DA_REPUBLICA, presetValido } from "./modos.js";

export { novaLinha };

export function novaPessoa(nome = "", convidado = false) {
  return { id: novoId("m"), nome, convidado, diasFora: "", ausencias: [], presencas: [], marcacao: null };
}

export function novoLembrete(tipo = "nota", campos = {}) {
  return {
    id: novoId("lb"),
    tipo: tipo === "lista" ? "lista" : "nota",
    titulo: "",
    texto: "",
    itens: [],
    autor: null,
    data: null,
    pessoas: [],
    fixado: false,
    criadoEm: new Date().toISOString(),
    ...campos,
  };
}

export function comRateioDoModo(item, modo) {
  if (modo?.rateioPadrao !== "dias") return item;
  if (item.rateio !== "igual") return item;
  if (Array.isArray(item.rateios) && !item.rateios.includes("dias")) return item;
  return { ...item, rateio: "dias" };
}

export function novaTarefa(data = null) {
  return { id: novoId("t"), data, nome: "", responsaveis: [], observacao: "" };
}

export function estadoInicial(chaveDoModo = PADRAO, quantasPessoas, chaveDoPreset) {
  if (typeof chaveDoModo !== "string") {
    throw new TypeError(
      `estadoInicial espera a chave do modo primeiro, e veio ${typeof chaveDoModo}. ` +
        `A forma certa é estadoInicial("${PADRAO}", ${chaveDoModo}).`,
    );
  }

  const modo = modoDe(chaveDoModo);

  const quantos = Math.max(
    0,
    Math.min(modo.maximoDeMoradores, quantasPessoas ?? modo.moradores),
  );

  const moradores = Array.from({ length: quantos }, novaPessoa);
  const ids = moradores.map((m) => m.id);
  const hoje = new Date();

  const preset = presetValido(modo.chave, chaveDoPreset);
  const calibragem = preset ? PRESETS_DA_REPUBLICA[preset].calibragem : modo.calibragem;

  return {
    modo: modo.chave,
    preset,
    calibragem,
    quemCede: null,
    periodo: { mes: hoje.getMonth() + 1, ano: hoje.getFullYear() },
    ciclos: ciclosDeFabrica(false),
    corte: null,
    eventoLongo: false,
    marcacao: null,
    moradores,
    tarefas: [],
    itens: modo.itens
      .map((chave) => modeloPorChave(chave))
      .filter(Boolean)
      .map((modelo) => comRateioDoModo(criarItem(modelo, ids), modo)),
    voce: null,
    admins: [],
    descricao: "",
    desde: null,
    moeda: MOEDA_PADRAO,
    lembretes: [],
    edicoes: [],
    pagamentos: {},
    historicoDeCiclos: [],
  };
}

export function estadoDeCriacao({
  modo: chaveDoModo = PADRAO,
  preset,
  voce = "",
  convidados = [],
  descricao = "",
  desde = null,
  ate = null,
  moeda = MOEDA_PADRAO,
} = {}) {
  const nomes = [String(voce ?? "").trim(), ...convidados.map((n) => String(n ?? "").trim()).filter(Boolean)];
  const base = estadoInicial(chaveDoModo, nomes.length, preset);
  const moradores = base.moradores.map((m, i) => ({ ...m, nome: nomes[i] ?? "", convidado: i > 0 }));
  const eu = moradores[0]?.id ?? null;
  const data = typeof desde === "string" && /^\d{4}-\d{2}-\d{2}$/.test(desde) ? desde : null;
  const periodo =
    data && modoDe(chaveDoModo).faturas === false
      ? { mes: Number(data.slice(5, 7)), ano: Number(data.slice(0, 4)) }
      : base.periodo;
  const fim = typeof ate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ate) ? ate : null;
  const corte = chaveDoModo === "temporada" && data && fim && fim >= data ? { de: data, ate: proximoDia(fim) } : base.corte;
  return {
    ...base,
    periodo,
    corte,
    moradores,
    voce: eu,
    admins: eu ? [eu] : [],
    descricao: String(descricao ?? "").trim(),
    desde: data,
    moeda: moedaValida(moeda),
  };
}
