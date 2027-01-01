export const PADRAO = "moradia";

const PASSOS_COM_CONTAS = ["moradores", "itens", "contas", "agenda", "rateio"];

export const PRESETS_DA_REPUBLICA = {
  moderada: {
    chave: "moderada",
    nome: "República Moderada",
    curto: "Moderado",
    gratis: true,
    resumo: "Uso comum metade por igual, metade pelos dias em casa.",
    calibragem: 0.5,
    regua: false,
  },
  comunal: {
    chave: "comunal",
    nome: "República Comunal",
    curto: "Comunal",
    gratis: true,
    resumo: "Uso comum 100% por igual: os dias em casa não contam nele.",
    calibragem: 1,
    regua: false,
  },
  temporal: {
    chave: "temporal",
    nome: "República Temporal",
    curto: "Temporal",
    gratis: true,
    resumo: "Uso comum 100% pelos dias em casa: quem viajou paga menos.",
    calibragem: 0,
    regua: false,
  },
  livre: {
    chave: "livre",
    nome: "República Livre",
    curto: "Livre",
    gratis: false,
    resumo: "A régua do uso comum é ajustável quando vocês quiserem.",
    calibragem: 0,
    regua: true,
  },
};

export const PRESET_DE_RESGATE = "livre";

export const MODOS = {
  evento: {
    chave: "evento",
    nome: "Evento",
    tipo: "Evento",
    exemplo: "Compra, festa, vaquinha, transporte",
    descricao: "Algumas despesas pontuais para dividir entre um grupo. Sem ciclos.",
    pago: false,

    presenca: "nenhuma",
    faturas: false,
    calibragem: 1,
    moradores: 4,
    maximoDeMoradores: 30,
    itens: [],
    passos: ["moradores", "itens", "rateio"],

    palavras: {
      pessoa: "pessoa",
      pessoas: "pessoas",
      Pessoas: "Pessoas",
      conjunto: "evento",
      oConjunto: "o evento",
      quemMora: "Quem participou",
      noLugar: "no evento",
      semPessoas: "Diga quantas pessoas participaram para montar a lista.",
    },

    nota: "Sem fatura, sem ciclo, sem contagem de dias. Só as despesas e quem entrou em cada uma.",
  },

  temporada: {
    chave: "temporada",
    nome: "Temporada",
    tipo: "Temporada",
    exemplo: "Viagem, acampamento, espaço alugado",
    descricao:
      "Cada um fica dias diferentes. Tem agenda para pesar os dias. Sem ciclos de fatura.",
    pago: false,

    presenca: "ausencia",
    faturas: false,
    calibragem: 1,
    rateioPadrao: "dias",
    moradores: 4,
    maximoDeMoradores: 30,
    itens: [],
    passos: ["moradores", "itens", "agenda", "rateio"],

    palavras: {
      pessoa: "pessoa",
      pessoas: "pessoas",
      Pessoas: "Pessoas",
      conjunto: "temporada",
      oConjunto: "a temporada",
      quemMora: "Quem foi",
      noLugar: "na temporada",
      semPessoas: "Diga quantas pessoas foram para montar a lista.",
    },

    nota:
      "A temporada tem um período (início e fim). Marque na agenda os dias de estadia de cada pessoa: dentro do período, eles dão o peso das divisões por dias e por presença.",
  },

  familia: {
    chave: "familia",
    nome: "Familiar",
    tipo: "Família",
    exemplo: "Casal, família, amig@s",
    descricao: "Contexto amigável para até 5 pessoas. Comporta ciclos de fatura.",
    pago: false,

    presenca: "ausencia",
    faturas: true,
    calibragem: 1,
    moradores: 2,
    maximoDeMoradores: 5,
    itens: ["gas", "internet", "faxina"],
    passos: PASSOS_COM_CONTAS,

    palavras: {
      pessoa: "pessoa",
      pessoas: "pessoas",
      Pessoas: "Pessoas",
      conjunto: "casa",
      oConjunto: "a casa",
      quemMora: "Quem mora aqui",
      noLugar: "em casa",
      semPessoas: "Diga quantas pessoas moram aqui para montar a lista.",
    },

    nota: "O uso comum divide por igual. Dá para mudar isso na régua do uso comum, em Configurar conjunto.",
  },

  moradia: {
    chave: "moradia",
    nome: "Moradia",
    tipo: "Moradia",
    exemplo: "República, coliving, alojamento, flat dividido",
    descricao:
      "Todos moram aqui o mês inteiro e quem viaja é a exceção. Comporta ciclos de fatura.",
    pago: true,

    presenca: "ausencia",
    faturas: true,
    calibragem: 0,
    moradores: 3,
    maximoDeMoradores: 30,
    itens: ["faxina", "geladeira", "maquina", "gas", "internet"],
    passos: PASSOS_COM_CONTAS,
    presets: ["moderada", "comunal", "temporal", "livre"],
    presetPadrao: "moderada",

    palavras: {
      pessoa: "pessoa",
      pessoas: "pessoas",
      Pessoas: "Pessoas",
      conjunto: "república",
      oConjunto: "a república",
      quemMora: "Quem mora aqui",
      noLugar: "em casa",
      semPessoas: "Diga quantas pessoas moram na república para montar a lista.",
    },

    nota: "O uso comum segue o jeito da república: moderado, comunal, temporal ou livre. Marca-se sempre quem saiu.",
  },

  multipro: {
    chave: "multipro",
    nome: "Multi",
    tipo: "Multi",
    exemplo: "Imóvel de temporada, negócios, embarcações",
    descricao:
      "Ninguém costuma ficar o mês inteiro. Possui maior catálogo. Comporta ciclos de fatura.",
    pago: true,

    presenca: "presenca",
    marcacaoEscolhida: true,
    faturas: true,
    equipamentos: true,
    calibragem: 0,
    moradores: 4,
    maximoDeMoradores: 30,
    itens: ["faxina", "geladeira", "ar", "gas", "internet"],
    passos: PASSOS_COM_CONTAS,

    palavras: {
      pessoa: "pessoa",
      pessoas: "pessoas",
      Pessoas: "Pessoas",
      conjunto: "espaço",
      oConjunto: "o espaço",
      quemMora: "Quem usa o espaço",
      semPessoas: "Diga quantas pessoas dividem o espaço para montar a lista.",
      noLugar: "no espaço",
    },

    nota:
      "Calculadora completa: a régua do uso comum é livre a cada fechamento. Aqui marca-se a estadia de cada um, não a ausência. Custo fixo que não depende de uso   condomínio, seguro, IPTU   divide por porcentagem: a cota de cada pessoa vai no próprio item.",
  },
};

export const CHAVES_ANTIGAS = { temporada: "multipro" };

export const modoDe = (chave) => MODOS[chave] ?? MODOS[PADRAO];

export const polaridadeDe = (chave) => modoDe(chave).presenca;

export const contaDias = (chave) => polaridadeDe(chave) !== "nenhuma";

export const presetsDe = (chave) =>
  (modoDe(chave).presets ?? []).map((p) => PRESETS_DA_REPUBLICA[p]).filter(Boolean);

export function presetValido(chaveDoModo, chaveDoPreset) {
  const oferecidos = modoDe(chaveDoModo).presets ?? [];
  if (oferecidos.length === 0) return null;
  if (oferecidos.includes(chaveDoPreset)) return chaveDoPreset;
  if ((modoDe(chaveDoModo).presetsLegados ?? []).includes(chaveDoPreset)) return chaveDoPreset;
  if (chaveDoPreset === undefined) return modoDe(chaveDoModo).presetPadrao ?? oferecidos[0];
  return PRESET_DE_RESGATE;
}

export function presetDe(estado) {
  const chave = presetValido(estado?.modo ?? PADRAO, estado?.preset ?? null);
  return chave ? PRESETS_DA_REPUBLICA[chave] : null;
}

export function calibragemFixa(estado) {
  const preset = presetDe(estado);
  return preset && !preset.regua ? preset.calibragem : null;
}

export function reguaVisivel(estado) {
  if (modoDe(estado?.modo ?? PADRAO).faturas === false) return false;
  return calibragemFixa(estado) === null;
}

export const encerra = (modo) => modo?.faturas === false;

export const temItens = (modo) => modo.faturas !== false || Boolean(modo.equipamentos);

export const temPeriodo = (modo) => modo.faturas !== false || modo.chave === "temporada";

export function passosDe(modoOuChave) {
  const modo = typeof modoOuChave === "string" ? modoDe(modoOuChave) : modoOuChave ?? modoDe(PADRAO);
  const semFaturas = modo.faturas === false;
  const titulo = {
    contas: "Despesas",
    moradores: modo.palavras.Pessoas,
    itens: semFaturas ? "Despesas" : "Itens",
    agenda: "Agenda",
    rateio: "Fechar",
  };

  return modo.passos.map((p) => ({ chave: p, titulo: titulo[p] }));
}

export function modoDoConjunto(estado) {
  const modo = modoDe(estado?.modo ?? PADRAO);
  if (modo.chave === "evento" && estado?.eventoLongo) return MODOS.temporada;
  if (modo.marcacaoEscolhida && MARCACOES.includes(estado?.marcacao) && estado.marcacao !== modo.presenca) {
    return { ...modo, presenca: estado.marcacao };
  }
  return modo;
}

export const MARCACOES = ["presenca", "ausencia"];

export const polaridadeDoConjuntoNoModo = (estado) => modoDoConjunto(estado).presenca;

export function polaridadeDaPessoa(estado, pessoa) {
  const modo = modoDoConjunto(estado);
  return modo.marcacaoEscolhida && MARCACOES.includes(pessoa?.marcacao) ? pessoa.marcacao : modo.presenca;
}

export function polaridadesEmUso(estado) {
  const usadas = new Set((estado?.moradores ?? []).map((m) => polaridadeDaPessoa(estado, m)));
  if (usadas.size === 0) return [polaridadeDoConjuntoNoModo(estado)];
  return ["presenca", "ausencia", "nenhuma"].filter((p) => usadas.has(p));
}
