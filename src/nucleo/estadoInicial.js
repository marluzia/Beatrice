import { MOEDA_PADRAO, moedaValida } from "./moedas.js";
import { novoId } from "./formato.js";
import { ciclosDeFabrica, novaLinha } from "./ciclos.js";
import { somarDias } from "./agenda/datas.js";

const proximoDia = (iso) => somarDias(iso, 1);
import { criarItem, modeloPorChave } from "./catalogo.js";
import { modoDe, PADRAO, PRESETS_DA_REPUBLICA, presetValido } from "./modos.js";

// A linha de fatura mora em `ciclos.js`, com os ciclos; continua saindo daqui
// para quem já importava deste arquivo.
export { novaLinha };

/** `marcacao`: na Multi, o que a pessoa marca na agenda, "presenca" (estadia) ou "ausencia" (dias fora); null = a do conjunto. */
export function novaPessoa(nome = "", convidado = false) {
  return { id: novoId("m"), nome, convidado, diasFora: "", ausencias: [], presencas: [], marcacao: null };
}

/**
 * Um lembrete: uma lista (mercado da semana) ou uma nota (a senha do wi-fi). Não tem
 * dinheiro.
 */
export function novoLembrete(tipo = "nota", campos = {}) {
  return {
    id: novoId("lb"),
    tipo: tipo === "lista" ? "lista" : "nota",
    titulo: "",
    texto: "",
    itens: [],
    autor: null,
    // O dia agendado (o da agenda e da notificação). Sem ele, vale o do lançamento.
    data: null,
    // Quem o lembrete marca: a notificação vai para elas (ninguém marcado, para todos).
    pessoas: [],
    fixado: false,
    criadoEm: new Date().toISOString(),
    ...campos,
  };
}

/** A regra de partida de um item neste modo: na Temporada, o que é por igual vira por dias. */
export function comRateioDoModo(item, modo) {
  if (modo?.rateioPadrao !== "dias") return item;
  if (item.rateio !== "igual") return item;
  if (Array.isArray(item.rateios) && !item.rateios.includes("dias")) return item;
  return { ...item, rateio: "dias" };
}

/**
 * Uma tarefa é trabalho de quem mora (lavar louça, tirar o lixo): tem data e quem fez, e
 * NÃO entra em nenhum cálculo. Faxina paga é um item do catálogo, não uma tarefa.
 */
export function novaTarefa(data = null) {
  return { id: novoId("t"), data, nome: "", responsaveis: [], observacao: "" };
}

/**
 * O modo decide com o que o conjunto abre; daqui para a frente é estado comum, e o
 * domínio não sabe de que modo ele veio.
 */
export function estadoInicial(chaveDoModo = PADRAO, quantasPessoas, chaveDoPreset) {
  // A assinatura antiga era `estadoInicial(quantosMoradores)`: chamada assim, dá erro, em
  // vez de um padrão com o número errado de pessoas.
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

  // Na República, o preset decide de onde a régua parte (e, nos fechados, onde
  // ela fica). Nos outros modos `preset` é null e vale a calibragem do modo.
  const preset = presetValido(modo.chave, chaveDoPreset);
  const calibragem = preset ? PRESETS_DA_REPUBLICA[preset].calibragem : modo.calibragem;

  return {
    modo: modo.chave,
    preset,
    calibragem,
    // Quem fica com o centavo que a divisão não fecha. Null = ninguém decidiu ainda.
    quemCede: null,
    periodo: { mes: hoje.getMonth() + 1, ano: hoje.getFullYear() },
    // Luz e água vêm de fábrica, desligadas: o grupo liga as contas que tem.
    ciclos: ciclosDeFabrica(false),
    // Null = sem corte: o período segue o primeiro ciclo ligado.
    corte: null,
    // De antes da v12, quando a Temporada era um interruptor do evento.
    eventoLongo: false,
    // De quando a Multi escolhia pelo conjunto todo: vale para quem não escolheu a
    // própria (`morador.marcacao`). Null = a marcação do tipo.
    marcacao: null,
    moradores,
    tarefas: [],
    itens: modo.itens
      .map((chave) => modeloPorChave(chave))
      .filter(Boolean)
      .map((modelo) => comRateioDoModo(criarItem(modelo, ids), modo)),
    // Nada daqui entra no cálculo.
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

/**
 * O conjunto como a tela de criação o pede: com nome para cada pessoa, a
 * primeira sendo você (e quem administra). As outras entram como convidadas:
 * fazem parte da divisão sem precisar de conta no app.
 */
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
  // Sem faturas (evento, temporada), o mês do conjunto é o da data dele: é
  // nele que a agenda abre. Com faturas, o período vem dos ciclos.
  const periodo =
    data && modoDe(chaveDoModo).faturas === false
      ? { mes: Number(data.slice(5, 7)), ano: Number(data.slice(0, 4)) }
      : base.periodo;
  // A temporada tem período próprio: do início ao fim que a tela pede. Ele
  // mora no corte (o mesmo campo que o período de corte das casas), e é nele
  // que os dias marcados contam.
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
