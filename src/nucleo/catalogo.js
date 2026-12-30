import { novoId, porNome } from "./formato.js";

// Os aparelhos dizem de quais ciclos tiram consumo:
//
//   ciclos       os ciclos de partida, pelo id, com o valor em branco
//   livres       true = a pessoa escolhe (e tira com o x) de quais contas o
//                aparelho puxa; false = fixo, sem escolha (a geladeira é luz)
//   especies     como o consumo pode ser declarado: total do mês, por hora,
//                por uso. O cartão oferece a troca só entre estas.
//   emoji        o do botão, ao escolher os itens na criação do conjunto

export const CATALOGO = [
  {
    grupo: "Sai do ciclo de faturas",
    itens: [
      {
        chave: "geladeira", emoji: "🧊", nome: "Geladeira", especie: "consumo",
        ciclos: ["luz"], livres: false, especies: ["consumo", "porHora"],
        rateio: "igual", rateios: ["igual", "dias"],
        dica: "Fica ligada o mês inteiro, esteja alguém em casa ou não. Divide igual, ou por dias se o grupo preferir aliviar quem viaja.",
      },
      {
        chave: "maquina", emoji: "🧺", nome: "Máquina de lavar", especie: "porUso", origemUso: "fatura",
        ciclos: ["luz", "agua"], livres: true, especies: ["porUso"],
        rateio: "uso", rateios: ["igual", "uso"],
        dica: "Cada ciclo da máquina puxa da fatura. Insira o gasto de cada conta por ciclo da máquina; se não quiser contar uma delas, tire com o x. Cada um paga pelas lavagens que fez. Uma lavagem entre duas pessoas conta 0,5 para cada.",
      },
      {
        chave: "ar", emoji: "❄️", nome: "Ar-condicionado", especie: "porHora",
        ciclos: ["luz"], livres: false, especies: ["consumo", "porHora"],
        rateio: "presenca", rateios: ["igual", "dias", "presenca"],
        dica: "O consumo por hora está na etiqueta do aparelho ou no manual, em kWh/h. Multiplicado pelas horas ligadas no mês, dá o total. Marque só quem usa o cômodo. Por presença é o mais preciso aqui: o ar gasta o mesmo com uma ou com duas pessoas no quarto, então quem ficou sozinha num dia pagou aquele dia inteiro.",
      },
      {
        chave: "chuveiro", emoji: "🚿", nome: "Chuveiro elétrico", especie: "porHora",
        ciclos: ["luz", "agua"], livres: true, especies: ["consumo", "porHora"],
        rateio: "dias", rateios: ["igual", "dias", "presenca", "uso"],
        dica: "Puxa luz e água: por hora, a potência (kWh/h) e a vazão (m³/h) vezes as horas de banho no mês. Por dias, para quem usa aquele banheiro. Se o grupo contar banhos, dá para dividir por uso.",
      },
      {
        chave: "ventilador", emoji: "🌀", nome: "Ventilador", especie: "porHora",
        ciclos: ["luz"], livres: false, especies: ["consumo", "porHora"],
        rateio: "presenca", rateios: ["igual", "dias", "presenca"],
        dica: "Como o ar-condicionado: o consumo por hora vem da etiqueta, em kWh/h, e multiplica pelas horas ligadas no mês. Um ventilador de teto fica perto de 0,12 kWh/h.",
      },
      {
        chave: "freezer", emoji: "🥶", nome: "Freezer", especie: "consumo",
        ciclos: ["luz"], livres: false, especies: ["consumo", "porHora"],
        rateio: "igual", rateios: ["igual", "dias"],
      },
      {
        chave: "agua_extra", emoji: "💧", nome: "Consumo de água à parte", especie: "consumo",
        ciclos: ["agua"], livres: false, especies: ["consumo"],
        rateio: "dias", rateios: ["igual", "dias", "uso"],
        dica: "Mangueira, piscina, aquário, o que puxa água fora do uso comum.",
      },
      {
        chave: "livre", emoji: "🔌", nome: "Outro aparelho", especie: "consumo", origemUso: "fatura",
        ciclos: ["luz"], livres: true, especies: ["consumo", "porHora", "porUso"],
        rateio: "dias", rateios: ["igual", "dias", "presenca", "uso"],
        dica: "Renomeie e escolha de quais contas ele puxa   luz, água, gás ou outra medida. Dá para declarar o total do mês, o consumo por hora ou cada uso com data.",
      },
    ],
  },
  {
    grupo: "Independente do ciclo de faturas",
    itens: [
      {
        chave: "faxina", nome: "Faxina", especie: "porUso",
        origemUso: "reais", valorPorUso: "", usos: "4",
        rateio: "igual", rateios: ["igual", "uso"]
      },
      {
        chave: "gas", nome: "Gás", especie: "reais", valor: "",
        rateio: "igual", rateios: ["igual", "dias"],
      },
      {
        chave: "internet", nome: "Internet", especie: "reais", valor: "",
        rateio: "igual", rateios: ["igual", "dias"],
      },
      {
        chave: "streaming", nome: "Streaming", especie: "reais", valor: "",
        rateio: "igual", rateios: ["igual", "dias"],
        dica: "Marque só quem assina junto.",
      },
      {
        chave: "mineral", nome: "Água mineral", especie: "reais", valor: "",
        rateio: "dias", rateios: ["igual", "dias", "uso"],
        dica: "Galão é consumo de quem está em casa. Por dias costuma cair melhor que igual.",
      },
      {
        chave: "propriedade", nome: "Espaço", especie: "reais", valor: "",
        rateio: "igual", rateios: ["igual", "porcentagem", "dias"],
        dica: "Custo fixo que não depende de uso: condomínio, IPTU, seguro, marina, taxa de administração. Numa multipropriedade, divida por porcentagem e escreva a fração de cada pessoa   é assim que se divide por cota enquanto a regra de cota não existe sozinha.",
      },
      {
        chave: "outra", nome: "Outra despesa", especie: "reais", valor: "",
        rateio: "igual", rateios: ["igual", "dias", "uso"],
      },
    ],
  },
];

/**
 * Os equipamentos da Multi (a lancha, o jet ski, o gerador): não saem de fatura nenhuma e
 * custam em reais, por hora ou por uso registrado.
 */
export const CATALOGO_DOS_EQUIPAMENTOS = {
  grupo: "Equipamentos fora das faturas",
  itens: [
    {
      chave: "embarcacao", emoji: "🚤", nome: "Embarcação", especie: "porUso", equipamento: true, medida: "hora",
      origemUso: "reais", valorPorUso: "", usos: "",
      rateio: "horas", rateios: ["horas", "igual", "porcentagem", "uso"],
      dica: "Combustível, motor, manutenção por tempo de uso. Escreva quanto custa a hora e registre quem navegou e por quantas horas. Quem usou pouco não paga pela temporada inteira de quem usou muito.",
    },
    {
      chave: "equipamento", emoji: "🛠️", nome: "Equipamento", especie: "porUso", equipamento: true, medida: "uso",
      origemUso: "reais", valorPorUso: "", usos: "",
      rateio: "uso", rateios: ["uso", "horas", "igual", "porcentagem"],
      dica: "Jet ski, gerador, quadriciclo, caiaque: o que tem custo por uso (ou por hora, se dividir por horas). Escreva quanto custa cada uso e registre quem usou.",
    },
  ],
};

export const CATALOGO_DO_EVENTO = [
  {
    grupo: "Despesas do evento",
    itens: [
      { chave: "comida", nome: "Comida", especie: "reais", valor: "", rateio: "igual", rateios: ["igual", "dias", "uso", "porcentagem", "valor"] },
      { chave: "bebida", nome: "Bebida", especie: "reais", valor: "", rateio: "igual", rateios: ["igual", "dias", "uso", "porcentagem", "valor"] },
      { chave: "transporte", nome: "Transporte", especie: "reais", valor: "", rateio: "igual", rateios: ["igual", "dias", "uso", "porcentagem", "valor"] },
      { chave: "outra", nome: "Outra despesa", especie: "reais", valor: "", rateio: "igual", rateios: ["igual", "dias", "uso", "porcentagem", "valor"] },
    ],
  },
];

export const TODOS_OS_ITENS = [...CATALOGO, CATALOGO_DOS_EQUIPAMENTOS].flatMap((g) => g.itens);

const DO_EVENTO = CATALOGO_DO_EVENTO.flatMap((g) => g.itens);

/**
 * O catálogo que este conjunto pode usar. Sem ciclos de fatura, o grupo que sai dela não
 * aparece: os itens custariam zero.
 */
export function catalogoDe(modo) {
  if (modo?.faturas === false) return CATALOGO_DO_EVENTO;
  return modo?.equipamentos ? COM_EQUIPAMENTOS : CATALOGO;
}

const COM_EQUIPAMENTOS = [...CATALOGO, CATALOGO_DOS_EQUIPAMENTOS];

export const ehEmReais = (modelo) =>
  modelo.especie === "reais" || (modelo.especie === "porUso" && modelo.origemUso === "reais");

export const GRUPO_DA_FATURA = "Sai do ciclo de faturas";
export const GRUPO_INDEPENDENTE = "Independente do ciclo de faturas";
export const GRUPO_DOS_EQUIPAMENTOS = CATALOGO_DOS_EQUIPAMENTOS.grupo;

export const ehEquipamento = (item) => Boolean(item?.equipamento) && ehEmReais(item);

/**
 * Vem da natureza do item, não de uma chave guardada: trocar "sai da fatura" por "sai do
 * bolso" muda o item de grupo na hora.
 */
export const grupoDoItem = (item) =>
  ehEquipamento(item) ? GRUPO_DOS_EQUIPAMENTOS : ehEmReais(item) ? GRUPO_INDEPENDENTE : GRUPO_DA_FATURA;

/** Os modelos em ordem alfabética; os genéricos ("Outro aparelho", "Outra despesa") por último. */
const emOrdem = (modelos) => {
  const generico = (m) => Number(m.chave === "livre" || m.chave === "outra");
  return [...modelos].sort((a, b) => generico(a) - generico(b) || porNome(a, b));
};

/**
 * Os itens do conjunto, agrupados pelas mesmas categorias do catálogo, cada
 * grupo com os modelos que dá para adicionar nele. Num evento é um grupo só:
 * toda despesa é em reais. Com `comVazios`, os grupos sem item também vêm
 * (a tela mostra os botões de adicionar mesmo assim).
 */
export function itensPorGrupo(itens, modo, comVazios = false) {
  const catalogo = catalogoDe(modo);

  if (catalogo === CATALOGO_DO_EVENTO) {
    const [unico] = catalogo;
    const lista = [{ grupo: unico.grupo, modelos: emOrdem(unico.itens), itens: [...(itens ?? [])].sort(porNome) }];
    return comVazios ? lista : lista.filter((g) => g.itens.length > 0);
  }

  return catalogo
    .map((g) => ({
      grupo: g.grupo,
      modelos: emOrdem(g.itens),
      itens: (itens ?? []).filter((i) => grupoDoItem(i) === g.grupo).sort(porNome),
    }))
    .filter((g) => comVazios || g.itens.length > 0);
}

export const modeloPorChave = (chave) =>
  TODOS_OS_ITENS.find((i) => i.chave === chave) ?? DO_EVENTO.find((i) => i.chave === chave);

const emBranco = (ids) => Object.fromEntries((ids ?? []).map((id) => [id, ""]));

export const especiesDe = (item) =>
  Array.isArray(item?.especies) && item.especies.length > 0
    ? item.especies
    : item?.especie === "consumo" || item?.especie === "porHora"
      ? ["consumo", "porHora"]
      : [item?.especie ?? "reais"];

export const criarItem = (modelo, participantes = []) => ({
  id: novoId("i"),
  modelo: modelo.chave ?? null,
  categoria: modelo.categoria ?? null,
  nome: modelo.nome,
  especie: modelo.especie,
  especies: [...(modelo.especies ?? [modelo.especie])],
  ciclosLivres: Boolean(modelo.livres),
  // Uma tabela "id do ciclo → texto" por jeito de medir: o total do mês, o
  // gasto por hora, o gasto por uso. Separadas para um total digitado nunca
  // virar, por engano, um gasto por hora multiplicado pelas horas.
  consumoPorCiclo: modelo.especie === "consumo" ? emBranco(modelo.ciclos) : {},
  porHoraPorCiclo: modelo.especie === "porHora" ? emBranco(modelo.ciclos) : {},
  porUsoPorCiclo: modelo.especie === "porUso" && modelo.origemUso !== "reais" ? emBranco(modelo.ciclos) : {},
  horas: modelo.horas ?? "",
  origemUso: modelo.origemUso ?? "fatura",
  valorPorUso: modelo.valorPorUso ?? "",
  usos: modelo.usos ?? "",
  valor: modelo.valor ?? "",
  rateio: modelo.rateio,
  rateios: modelo.rateios ?? ["igual", "dias", "uso"],
  usosPorPessoa: {},
  porcentagens: {},
  valores: {},
  cotas: {},
  ajustes: {},
  // `data` sozinha é um dia só; com `ate`, um período. Sem data, o item vale para o
  // fechamento inteiro.
  data: modelo.data ?? null,
  ate: modelo.ate ?? null,
  // Quem desembolsou. Só faz sentido no que sai do bolso, não no que sai da fatura.
  pagoPor: null,
  registrosDeUso: [],
  dica: modelo.dica,
  participantes: [...participantes],
  // Só nos equipamentos da Multi: a lancha, o gerador. "hora" ou "uso".
  // Os preços por mês, dia, hora ou uso (`precos`) só nascem quando a pessoa
  // liga as unidades no cartão; até lá vale o preço único da `medida`.
  ...(modelo.equipamento ? { equipamento: true, medida: modelo.medida ?? "uso" } : {}),
});

export const campoDoConsumo = (item) =>
  item?.especie === "porHora"
    ? "porHoraPorCiclo"
    : item?.especie === "porUso" && item?.origemUso !== "reais"
      ? "porUsoPorCiclo"
      : item?.especie === "consumo"
        ? "consumoPorCiclo"
        : null;

export const ciclosDoItem = (item) => {
  const campo = campoDoConsumo(item);
  return campo ? Object.keys(item?.[campo] ?? {}) : [];
};

/** Uma cópia do item, com id novo e "(cópia)" no nome. A de um item já acertado volta a valer. */
export const duplicarItem = ({ fechadoEm: _fechado, transportada: _levada, adiada: _adiada, ...item }) => ({
  ...structuredClone(item),
  id: novoId("i"),
  nome: `${item.nome || "Item"} (cópia)`,
  registrosDeUso: (item.registrosDeUso ?? []).map(({ fechadoEm: _f, valorFechado: _v, ...r }) => ({ ...r, id: novoId("ev") })),
});
