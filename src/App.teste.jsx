import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";
import { criarItem, modeloPorChave } from "./nucleo/catalogo.js";
import { hojeISO } from "./nucleo/resumo.js";

/** As apresentações das seções já vistas: nos testes, só onde o teste pede. */
const semApresentacoes = () =>
  window.localStorage.setItem("ceder:apresentacoes", JSON.stringify({ hub: true, analise: true, agenda: true, pessoas: true }));

/** As boas-vindas da primeira visita já vistas: nos testes, só onde o teste pede. */
const jaConheceACeder = () => window.localStorage.setItem("ceder:boasVindas", "1");

beforeEach(() => {
  window.localStorage.clear();
  semApresentacoes();
  jaConheceACeder();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

/**
 * A calculadora do painel. Lançar, Catalogar e Consultar (o antigo Ver) abrem um
 * modal com as opções; Acertar vai à seção Acertar
 * do Financeiro (Período/Conjunto ali fecha as contas; "Período" sozinho é a
 * engrenagem de Configurar período).
 */
const operar = (tecla, opcao) => {
  const calculadora = document.querySelector(".calculadora-do-conjunto");
  // A operação Ver agora se chama Consultar.
  fireEvent.click(within(calculadora).getByRole("button", { name: tecla === "Ver" ? "Consultar" : tecla }));
  // No evento e na temporada, Lançar abre direto o modal de lançar despesa.
  if (tecla === "Lançar" && !screen.queryByRole("dialog", { name: "Lançar" })) {
    if (opcao === "Despesa") return undefined;
    fireEvent.click(within(screen.getByRole("dialog", { name: "Lançar despesa" })).getByRole("button", { name: "Fechar" }));
    if (opcao === "Lembrete") return fireEvent.click(screen.getByRole("button", { name: "Fixar um lembrete" }));
  }
  if (tecla === "Acertar") {
    if (opcao === "Período") return fireEvent.click(screen.getByRole("button", { name: "Configurar período" }));
    if (opcao === "Conjunto") {
      const acertar = screen.getByRole("region", { name: "Acertar" });
      const fechar = within(acertar).queryByRole("button", { name: "Período" }) ?? within(acertar).getByRole("button", { name: "Conjunto" });
      return fireEvent.click(fechar);
    }
    if (opcao === "Despesas") return undefined;
  }
  // As opções abrem num modal com o nome da operação.
  fireEvent.click(
    within(screen.getByRole("dialog", { name: tecla === "Ver" ? "Consultar" : tecla })).getByRole("button", {
      name: opcao,
    }),
  );
};

/** No painel, o que antes eram linhas agora são operações da calculadora. */
const NO_PAINEL = {
  "Lançar despesas": ["Lançar", "Despesa"],
  "Ver despesas": ["Ver", "Despesas"],
  "Ver saldos": ["Acertar", "Despesas"],
  "Fechar contas": ["Acertar", "Conjunto"],
  "Lançar lembretes": ["Lançar", "Lembrete"],
  "Ver lembretes": ["Ver", "Lembretes"],
  "Lançar registros": ["Lançar", "Registro"],
  "Lançar despesa": ["Lançar", "Despesa"],
  "Ver registros": ["Ver", "Registros"],
};

/** Na tela de uma despesa, Notificar, Editar e Duplicar moram no menu dos três pontos. */
const acaoDoLancamento = (nome) => {
  const direto = screen.queryByRole("button", { name: nome });
  if (direto) return direto;
  const pontos = screen.queryByRole("button", { name: "Mais opções" });
  if (!pontos) return null;
  if (!screen.queryByRole("menu", { name: "Opções da despesa" })) fireEvent.click(pontos);
  return screen.queryByRole("menuitem", { name: nome });
};

const clicar = (texto) => {
  // Em Ver despesas (e Ver lembretes), tocar na linha já abre a tela: não há mais "Abrir".
  if (texto === "Abrir" && !screen.queryByText("Abrir")) return undefined;
  // No modal de lançar despesa, o formulário de lançar à mão já está aberto.
  // A despesa já vem como avulsa: só falta marcar se a cíclica estiver escolhida.
  if (texto === "Lançar manualmente" && !screen.queryByText(texto) && document.querySelector(".folha--lancamento")) {
    const avulsa = screen.queryByRole("radio", { name: "Avulsa" });
    if (avulsa && avulsa.getAttribute("aria-checked") !== "true") fireEvent.click(avulsa);
    return undefined;
  }
  if (NO_PAINEL[texto] && document.querySelector(".calculadora-do-conjunto") && !screen.queryByText(texto)) {
    return operar(...NO_PAINEL[texto]);
  }
  fireEvent.click(screen.getByText(texto));
};

/** As antigas abas do painel: fora dele (Histórico, Busca) ainda são abas; no painel, o Período é Acertar › Período. */
const abaDoPainel = (nome) => {
  const aba = screen.queryByRole("tab", { name: nome });
  if (aba) return fireEvent.click(aba);
  if (nome === "Período") operar("Acertar", "Período");
};

/** O nome de um cabeçalho: ele inteiro, ou a última parte de "Seção › Subseção". */
const noCabecalho = (texto) => new RegExp(`(^|› )${texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

/** Pelo "+" da barra de baixo: "O que vamos criar?" → Conjunto. */
const comecarACriar = () => {
  fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
  fireEvent.click(within(screen.getByRole("dialog", { name: "O que vamos criar?" })).getByText("Conjunto"));
};

/** Depois de Pessoas vêm Itens, Despesas e Período: Continuar e Concluir, até o painel. */
const pularPrimeirosPassos = () => {
  for (let i = 0; i < 4 && document.querySelector(".primeiros-passos"); i++) {
    fireEvent.click(document.querySelector(".primeiros-passos .rodape-fixo > :last-child"));
  }
};

/** A etapa da criação em que se está, pela bolinha acesa. */
const etapaAtual = () => document.querySelector(".etapa--atual .etapa__nome")?.textContent;

/** Da etapa Conjunto a Pessoas: o nome é obrigatório; sem um escrito, vai o do exemplo. */
const irAPessoas = () => {
  const nome = screen.getByRole("textbox", { name: "Nome do conjunto" });
  if (!nome.value) fireEvent.change(nome, { target: { value: nome.placeholder } });
  clicar("Continuar");
};

/** O resto da criação, de Conjunto ou de Pessoas: o Continuar de Pessoas cria. */
const confirmarCriacao = () => {
  if (etapaAtual() === "Conjunto") irAPessoas();
  clicar("Continuar");
};

/** Cria um conjunto do tipo pedido e cai no painel dele. */
const criar = (tipo = "Moradia") => {
  const montado = render(<App />);
  comecarACriar();
  clicar(tipo === "Familiar" ? "Moradia" : tipo);
  clicar("Continuar");
  if (tipo === "Moradia") clicar("Compartilhada");
  confirmarCriacao();
  pularPrimeirosPassos();
  return montado;
};

const abrirRepublica = () => criar();

/** As boas-vindas inteiras: o nome, a CEDER e o tipo do primeiro conjunto; caem na criação dele. */
const passarPelasBoasVindas = (tipo, nome = "Bia") => {
  fireEvent.change(screen.getByRole("textbox", { name: "Seu nome" }), { target: { value: nome } });
  clicar("Começar");
  clicar("Continuar");
  clicar(tipo);
  clicar("Confirmar");
};

/** Os três pontos do topo do conjunto, e uma das opções do menu. */
const noMenu = (opcao) => {
  fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
  fireEvent.click(screen.getByRole("menuitem", { name: opcao }));
};

/** Configurar conjunto mora nos três pontos do topo do conjunto. */
const configurar = () => noMenu("Configurar conjunto");

/** A tela dos itens: Catalogar › Itens. */
const abrirItens = () => operar("Catalogar", "Itens");

/** A ficha de Adicionar item: o modal, a lista do item e os dois botões. */
const fichaDoItem = () => within(screen.getByRole("dialog", { name: "Adicionar item" }));
const abrirFicha = () => fireEvent.click(screen.getByRole("button", { name: "Adicionar item" }));
const naLista = (nome) => {
  fireEvent.click(fichaDoItem().getByRole("combobox", { name: "Tipo" }));
  fireEvent.click(fichaDoItem().getByRole("option", { name: nome }));
};
/** Os dados do item aberto, por rótulo, e uma opção dos três pontos dele. */
const dadosDoItem = () =>
  Object.fromEntries([...document.querySelectorAll(".ficha__linha")].map((l) => [...l.children].map((c) => c.textContent)));
const noMenuDoItem = (opcao) => {
  fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
  fireEvent.click(screen.getByRole("menuitem", { name: opcao }));
};
const confirmarItem = () => fireEvent.click(fichaDoItem().getByRole("button", { name: "Adicionar item" }));

/** O campo de um rótulo no formulário clássico ("Valor", "Nome"). */
const campo = (rotulo) => [...document.querySelectorAll("label.campo")].find((l) => l.textContent.trim().startsWith(rotulo))?.querySelector("input");

/** Lança uma avulsa à mão: Lançar despesas → Lançar manualmente → formulário → Lançar. */
const lancarAvulsa = (valor = "50", nome = null) => {
  clicar("Lançar despesas");
  clicar("Lançar manualmente");
  if (nome) fireEvent.change(campo("Nome"), { target: { value: nome } });
  fireEvent.change(campo("Valor"), { target: { value: valor } });
  fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
};

/** Sai do conjunto e volta ao Início do app. */
const sairParaOInicio = () => {
  voltarAoPainel();
  fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
  if (!screen.queryByRole("combobox", { name: "Moeda do saldo" })) fireEvent.click(screen.getAllByText("Início")[0]);
};

/** De volta ao painel do conjunto, depois de lançar. */
const voltarAoPainel = () => {
  // O modal de um lançamento fecha pelo X.
  const modal = document.querySelector(".folha--lancamento");
  if (modal) fireEvent.click(within(modal).getByRole("button", { name: "Fechar" }));
  const fecharConsultar = () => {
    const consultar = screen.queryByRole("dialog", { name: /^(Consultar|Catalogar)$/ });
    if (consultar) fireEvent.click(within(consultar).getByRole("button", { name: "Fechar" }));
  };
  // O Voltar do cabeçalho (no Acertar conjunto há outro Voltar, no rodapé).
  while (!document.querySelector(".aneis")) {
    // Nas seções, a seta do topo sai do conjunto: ao painel vai-se pelo menu.
    const menu = document.querySelector(".menu-do-conjunto");
    if (menu) {
      fireEvent.click(within(menu).getByText("Painel"));
      continue;
    }
    const doCabecalho = document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]');
    fireEvent.click(doCabecalho ?? screen.getByRole("button", { name: "Voltar" }));
  }
  // O voltar de uma consulta cai no painel com o modal Consultar aberto.
  fecharConsultar();
};

/** As edições só aparecem no Histórico: abre a mais recente. */
const abrirEdicaoNoHistorico = () => {
  voltarAoPainel();
  noMenu("Histórico");
  fireEvent.click(document.querySelector(".historico-do-conjunto .ponto-atividade--edicao").closest("button"));
};

/** Do painel do conjunto para o Fechar contas. */
const continuarNoAviso = () => {
  const aviso = screen.queryByRole("dialog", { name: "Confira tudo antes" });
  if (aviso) fireEvent.click(within(aviso).getByRole("button", { name: "Continuar" }));
};
const naSubetapa = (nome) => fireEvent.click(screen.getAllByText(nome).find((b) => b.closest(".subetapas")));
/** Ir para as Transferências é acertar: confirma no aviso. */
const acertarDeVez = () => {
  naSubetapa("Transferências");
  fireEvent.click(within(screen.getByRole("dialog", { name: "Acertar o conjunto?" })).getByRole("button", { name: "Acertar" }));
};
/** Só o dia é de mentira: os relógios da tela continuam andando. */
const noDia = (ano, mes, dia) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(ano, mes - 1, dia, 12) });
const fecharContas = () => {
  clicar("Fechar contas");
  continuarNoAviso();
};

/** Acha uma despesa pela busca de Consultar e abre a tela dela. */
const abrirNoVer = (nome) => {
  clicar("Ver despesas");
  fireEvent.change(screen.getByPlaceholderText(/^Buscar/), {
    target: { value: nome },
  });
  fireEvent.click(document.querySelector(".linha-despesa"));
  clicar("Abrir");
};

/** Muda o conjunto salvo e reabre o app nele (como se outra pessoa tivesse mexido). */
const mexer = (mudar) => {
  // Sair do conjunto grava o que ainda estava para ser salvo.
  sairParaOInicio();
  const [ficha] = JSON.parse(window.localStorage.getItem("ceder:conjuntos")).conjuntos;
  cleanup();
  const chave = `ceder:conjunto:${ficha.id}`;
  const salvo = JSON.parse(window.localStorage.getItem(chave));
  mudar(salvo.estado ?? salvo);
  window.localStorage.setItem(chave, JSON.stringify(salvo));
  render(<App />);
  fireEvent.click(screen.getAllByText("Conjuntos")[0]);
  fireEvent.click(screen.getAllByText(ficha.nome)[0]);
};

/** Um passo do Fechar contas, pela linha de etapas (o texto do botão termina no nome). */
const irPara = (nome) => {
  const alvo = screen.getAllByRole("button").find((b) => b.textContent?.trim().endsWith(nome) && b.closest(".etapas"));
  if (!alvo) throw new Error(`Não achei o passo "${nome}"`);
  fireEvent.click(alvo);
};

/** O botão da direita no rodapé do Fechar contas (Continuar, com o nome do que vem). */
const continuar = (container) => fireEvent.click(container.querySelector(".rodape-fixo .botao:last-child"));

describe("a aplicação abre", () => {
  it("monta e cumprimenta quem está usando", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: /^Olá/ })).toBeTruthy();
  });

  it("abre no Início, com o meu saldo e as quatro teclas logo abaixo", () => {
    render(<App />);
    // No lugar de "Meu saldo", a moeda do saldo.
    expect(screen.getByRole("combobox", { name: "Moeda do saldo" })).toBeTruthy();
    expect(screen.queryByText("Meu saldo")).toBeNull();
    expect(screen.queryByText("Conjuntos recentes")).toBeNull();
    expect(screen.getByText("Acertar")).toBeTruthy();
    expect(screen.queryByText("Cobrar")).toBeNull();
    // Sem o título "Ação rápida": as teclas vêm logo depois do saldo.
    expect(screen.queryByText("Ação rápida")).toBeNull();
    const teclas = [...document.querySelectorAll(".acoes-rapidas .acao-rapida strong")].map((el) => el.textContent);
    expect(teclas).toEqual(["Acertar", "Lançar", "Escanear"]);
  });

  it("Lançar abre a folha de criar; Escanear avisa que ainda não existe", () => {
    render(<App />);
    clicar("Lançar");
    expect(screen.getByRole("dialog", { name: "O que vamos criar?" })).toBeTruthy();
    fireEvent.click(document.querySelector(".folha-fundo"));
    clicar("Escanear");
    expect(screen.getByText(/Escanear: em breve/)).toBeTruthy();
    expect(screen.queryByText("AssessorIA")).toBeNull();
    // No lugar dela, a nuvem .IA flutuante, atalho do chat com IA.
    const ia = screen.getByRole("button", { name: "Chat com IA" });
    expect(ia.textContent).toBe(".IA");
    fireEvent.click(ia);
    expect(screen.getByText(/Chat com IA: em breve/)).toBeTruthy();
  });

  it("as abas de baixo trocam de tela", () => {
    render(<App />);
    fireEvent.click(screen.getAllByText("Conjuntos")[0]);
    expect(screen.getByRole("button", { name: "Buscar conjunto" })).toBeTruthy();
    // Sem "Novo conjunto" (criar é pelo + da barra); o sino fica no canto direito do cabeçalho.
    expect(screen.queryByText("Novo conjunto")).toBeNull();
    expect(within(document.querySelector(".cabecalho-conjunto")).getByRole("button", { name: "Notificações" })).toBeTruthy();
    fireEvent.click(screen.getByText("Perfil"));
    expect(screen.getByText("Seu nome")).toBeTruthy();
  });

  it("Apagar tudo, no Perfil, tira todos os dados do app deste navegador", () => {
    abrirRepublica();
    sairParaOInicio();
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByText("Perfil"));
    fireEvent.change(screen.getByPlaceholderText("Como o grupo te chama"), { target: { value: "Ana" } });
    // Uma cópia de antes da v10 também sai: senão voltaria na próxima leitura.
    window.localStorage.setItem("cdr:casas", JSON.stringify({ casas: [] }));
    expect(Object.keys(window.localStorage).some((k) => k.startsWith("ceder:conjunto:"))).toBe(true);

    const confirmar = window.confirm;
    // Quem desiste não perde nada.
    window.confirm = () => false;
    clicar("Apagar tudo");
    expect(Object.keys(window.localStorage).some((k) => k.startsWith("ceder:conjunto:"))).toBe(true);
    window.confirm = () => true;
    try {
      clicar("Apagar tudo");
    } finally {
      window.confirm = confirmar;
    }
    // Sobra no máximo o índice, recriado vazio ao reler a lista.
    expect(Object.keys(window.localStorage).filter((k) => k.startsWith("cdr:") || (k.startsWith("ceder:") && k !== "ceder:conjuntos"))).toEqual([]);
    expect(JSON.parse(window.localStorage.getItem("ceder:conjuntos") ?? '{"conjuntos":[]}').conjuntos).toEqual([]);
    // Volta à primeira visita: as boas-vindas, até o primeiro conjunto.
    expect(screen.getByRole("region", { name: "Boas-vindas" })).toBeTruthy();
    passarPelasBoasVindas("Evento");
    confirmarCriacao();
    pularPrimeirosPassos();
    sairParaOInicio();
    expect(screen.getByRole("combobox", { name: "Moeda do saldo" })).toBeTruthy();
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByText("Perfil"));
    expect(screen.getByPlaceholderText("Como o grupo te chama").value).toBe("Bia");
    expect(screen.getByText(/Os 1 conjunto fica salvo/)).toBeTruthy();
  });

  it("a .IA surge (nuvem explodindo) só no painel do primeiro conjunto; o Perfil a liga e desliga", () => {
    window.localStorage.removeItem("ceder:boasVindas");
    render(<App />);
    const ia = () => screen.queryByRole("button", { name: "Chat com IA" });
    passarPelasBoasVindas("Evento");
    confirmarCriacao();
    expect(document.querySelector(".primeiros-passos")).toBeTruthy();
    expect(ia()).toBeNull();
    pularPrimeirosPassos();
    expect(ia().classList.contains("botao-ia--surgindo")).toBe(true);
    sairParaOInicio();
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByText("Perfil"));
    const atalho = screen.getByRole("checkbox", { name: "Atalho da .IA" });
    expect(atalho.checked).toBe(true);
    fireEvent.click(atalho);
    expect(ia()).toBeNull();
    expect(window.localStorage.getItem("ceder:atalhoIA")).toBe("0");
    // Reativar: a nuvem explode de novo.
    fireEvent.click(atalho);
    expect(ia().classList.contains("botao-ia--surgindo")).toBe(true);
  });

  it("a primeira visita leva do nome ao primeiro conjunto e à despesa, sem Pular", () => {
    window.localStorage.removeItem("ceder:boasVindas");
    render(<App />);
    const regiao = () => screen.queryByRole("region", { name: "Boas-vindas" });
    const titulo = () => regiao().querySelector("h1").textContent;
    const botoes = () => [...regiao().querySelectorAll(".rodape-fixo .botao")].map((b) => b.textContent);
    expect(document.querySelector(".barra-inferior")).toBeNull();

    // 1. O nome, obrigatório.
    expect(titulo()).toBe("Como o grupo te chama?");
    expect(botoes()).toEqual(["Começar"]);
    expect(screen.getByText("Começar").disabled).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: "Seu nome" }), { target: { value: "Bia" } });
    clicar("Começar");

    // 2. A CEDER.
    expect(titulo()).toBe("Boas-vindas à CEDER");
    expect(botoes()).toEqual(["Voltar", "Continuar"]);
    clicar("Voltar");
    expect(screen.getByRole("textbox", { name: "Seu nome" }).value).toBe("Bia");
    clicar("Começar");
    clicar("Continuar");

    // 3. O tipo: Confirmar só com um dos quatro cartões marcado.
    expect(titulo()).toBe("Tudo é um conjunto");
    expect(botoes()).toEqual(["Voltar", "Confirmar"]);
    expect(within(regiao()).getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByText("Confirmar").disabled).toBe(true);
    clicar("Temporada");
    clicar("Confirmar");
    expect(screen.getByText("Criar temporada")).toBeTruthy();

    // Voltar da criação reabre o tipo, com o cartão ainda marcado.
    clicar("Voltar");
    expect(titulo()).toBe("Tudo é um conjunto");
    expect(within(regiao()).getByRole("radio", { name: /Temporada/ }).getAttribute("aria-checked")).toBe("true");
    clicar("Evento");
    clicar("Confirmar");
    confirmarCriacao();
    expect(etapaAtual()).toBe("Despesas");

    // Criado o conjunto, não voltam.
    cleanup();
    render(<App />);
    expect(regiao()).toBeNull();
  });

  it("rever as boas-vindas, pelo Perfil, deixa sair sem criar nada", () => {
    render(<App />);
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByText("Perfil"));
    clicar("Rever as boas-vindas");
    passarPelasBoasVindas("Evento");
    clicar("Voltar");
    clicar("Voltar");
    expect(screen.queryByRole("region", { name: "Boas-vindas" })).toBeNull();
    expect(screen.getByText(/Os 0 conjuntos ficam salvos/)).toBeTruthy();
  });

  it("sem conjunto, o Início começa pelo convite com Entrar e Criar", () => {
    render(<App />);
    const convite = screen.getByRole("region", { name: "Nenhum conjunto" });
    // Antes do saldo.
    expect(convite.compareDocumentPosition(document.querySelector(".cartao-saldo")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(within(convite).getByRole("button", { name: "Entrar" }));
    const folha = screen.getByRole("dialog", { name: "Entrar num conjunto" });
    expect(document.querySelector(".barra-inferior")).toBeNull();
    fireEvent.click(within(folha).getByRole("button", { name: "Cancelar" }));
    fireEvent.click(within(convite).getByRole("button", { name: "Criar" }));
    expect(screen.getByText("Que tipo de conjunto?")).toBeTruthy();
  });

  it("Conjuntos, Atividade e Perfil têm o cabeçalho de um conjunto, com o voltar ao Início", () => {
    render(<App />);
    for (const aba of ["Conjuntos", "Atividade", "Perfil"]) {
      fireEvent.click(within(document.querySelector(".barra-inferior")).getByText(aba));
      const cabecalho = document.querySelector(".cabecalho-conjunto");
      expect(cabecalho.querySelector("h1").textContent).toBe(aba);
      // O sino fica em Conjuntos e Atividade; o Perfil não tem.
      expect(Boolean(within(cabecalho).queryByRole("button", { name: "Notificações" }))).toBe(aba !== "Perfil");
      fireEvent.click(within(cabecalho).getByRole("button", { name: "Voltar" }));
      expect(screen.getByRole("combobox", { name: "Moeda do saldo" })).toBeTruthy();
    }

    // Buscar e Notificações também: Buscar com o sino, Notificações sem.
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    let cabecalho = document.querySelector(".cabecalho-conjunto");
    expect(cabecalho.querySelector("h1").textContent).toBe("Buscar");
    fireEvent.click(within(cabecalho).getByRole("button", { name: "Notificações" }));
    cabecalho = document.querySelector(".cabecalho-conjunto");
    expect(cabecalho.querySelector("h1").textContent).toBe("Notificações");
    expect(within(cabecalho).queryByRole("button", { name: "Notificações" })).toBeNull();
    expect(within(cabecalho).getByRole("button", { name: "Voltar" })).toBeTruthy();
  });
});

describe("criar um conjunto", () => {
  it("oferece quatro tipos: o Familiar é uma categoria da Moradia", () => {
    render(<App />);
    comecarACriar();
    const nomes = [...document.querySelectorAll(".tipo-cartao__nome")].map((el) => el.firstChild.textContent);
    expect(nomes).toEqual(["Evento", "Temporada", "Moradia", "Multi"]);
    // A descrição da moradia é a de sempre.
    expect(screen.getByText(/Todos moram aqui o mês inteiro/)).toBeTruthy();
    // O evento vem marcado, e o cabeçalho é o padrão, só com o título.
    expect(screen.getByRole("radio", { name: /^Evento/ }).getAttribute("aria-checked")).toBe("true");
    const cabecalho = document.querySelector(".cabecalho-conjunto");
    expect(cabecalho.querySelector("h1").textContent).toBe("Que tipo de conjunto?");
    expect(within(cabecalho).queryByRole("button", { name: "Notificações" })).toBeNull();
  });

  it("a folha de criar mostra só o objeto: Conjunto, Despesa, Registro, Lembrete", () => {
    render(<App />);
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
    const folha = screen.getByRole("dialog", { name: "O que vamos criar?" });
    const nomes = [...folha.querySelectorAll(".criar-cartao__textos strong")].map((el) => el.textContent);
    expect(nomes).toEqual(["Conjunto", "Despesa", "Registro", "Lembrete"]);
    expect(folha.querySelector(".criar-cartao--escuro")).toBeNull();
  });

  it("na moradia, escolhe-se a categoria: familiar (grátis) ou compartilhada", () => {
    const { container } = render(<App />);
    comecarACriar();
    clicar("Moradia");
    // Na escolha do tipo, ainda não.
    expect(screen.queryByText("Compartilhada")).toBeNull();
    clicar("Continuar");
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Criar moradia");
    // A categoria é o primeiro campo, acima do nome, com o rótulo dos outros.
    expect([...container.querySelectorAll(".formulario .rotulo")].map((r) => r.textContent).slice(0, 2)).toEqual(["Categoria da moradia", "Nome"]);
    expect(screen.queryByText("Como quer dividir o uso comum?")).toBeNull();
    expect(screen.getByText("amig@s, casal, família")).toBeTruthy();
    expect(screen.getByText("república, coliving, flat dividido")).toBeTruthy();
    const radios = [...container.querySelectorAll(".opcao-radio")];
    expect(radios).toHaveLength(2);
    expect(radios.filter((r) => r.querySelector(".selo-gratis"))).toHaveLength(1);
    // O familiar vem marcado.
    expect(screen.getByRole("radio", { name: /^Familiar/ }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByText("Compartilhada"));
    expect(screen.getByRole("radio", { name: /^Compartilhada/ }).getAttribute("aria-checked")).toBe("true");
    confirmarCriacao();
    pularPrimeirosPassos();
    expect(document.querySelector(".aneis")).toBeTruthy();
  });

  it("a moradia familiar cria um conjunto Familiar; a compartilhada, uma Moradia", () => {
    const modosGravados = () =>
      Object.keys(window.localStorage)
        .map((k) => window.localStorage.getItem(k))
        .join(" ");
    criar("Familiar");
    expect(modosGravados()).toMatch(/"modo":"familia"/);
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();
    criar("Moradia");
    expect(modosGravados()).toMatch(/"modo":"moradia"/);
    expect(modosGravados()).not.toMatch(/"modo":"familia"/);
  });

  it("o evento não pergunta o uso comum", () => {
    render(<App />);
    comecarACriar();
    clicar("Evento");
    expect(screen.queryByText("Comunal")).toBeNull();
  });

  it("cai no painel do conjunto, só com o nome no cabeçalho, preso no alto com o menu", () => {
    abrirRepublica();
    expect(screen.getByRole("button", { name: "Mais opções" })).toBeTruthy();
    // Só o nome: sem os círculos dos membros nem a contagem.
    expect(document.querySelector(".sobrescrito")).toBeNull();
    expect(document.querySelector(".cabecalho-conjunto .avatar")).toBeNull();
    // O cabeçalho e o menu de cima vão juntos no bloco que fica preso no alto.
    const topo = document.querySelector(".topo-do-conjunto");
    expect(topo.querySelector(".cabecalho-conjunto") && topo.querySelector(".menu-do-conjunto")).toBeTruthy();
    expect(document.querySelector(".cabecalho-conjunto").textContent).not.toMatch(/\d+ pessoas?/);
    // O menu de cima, sem ícones, e nenhuma barra embaixo.
    expect([...document.querySelectorAll(".menu-do-conjunto__secao")].map((b) => b.textContent)).toEqual([
      "Painel",
      "Financeiro",
      "Agenda",
      "Pessoas",
    ]);
    expect(document.querySelector(".menu-do-conjunto svg")).toBeNull();
    expect(document.querySelector(".barra-do-conjunto")).toBeNull();
    expect(document.querySelector(".barra-inferior")).toBeNull();
    // Abaixo do menu, o Mês/Ano do período, com o lápis ao lado (quem criou é o admin).
    expect(document.querySelector(".titulo-do-periodo__texto").textContent).toMatch(/^[A-Z][a-zç]+\/\d{4}$/);
    // O lápis abre Configurar período (não Configurar conjunto).
    fireEvent.click(screen.getByRole("button", { name: "Configurar período" }));
    expect(screen.getByRole("dialog", { name: "Configurar período" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    // Tocar no cabeçalho abre Configurar conjunto.
    fireEvent.click(document.querySelector(".cabecalho-conjunto__abrir"));
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Configurar conjunto");
  });

  it("as pessoas, ao criar: o tubo com o +, as teclas de adicionar e a lista com o x de tirar", () => {
    render(<App />);
    comecarACriar();
    clicar("Continuar");
    irAPessoas();
    const mais = screen.getByRole("button", { name: "Adicionar pessoa" });
    fireEvent.click(mais);
    expect(mais.getAttribute("aria-expanded")).toBe("true");
    // As teclas: Link, QR code, Contato e Convidado (este já escolhido).
    const teclas = [...document.querySelectorAll(".adicionar-pessoa__opcoes .opcao-pessoa")].map((b) => b.textContent);
    expect(teclas).toEqual(["Link", "QR code", "Contato", "Convidado"]);
    expect(screen.getByRole("button", { name: "Convidado" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.change(screen.getByPlaceholderText("Nome do convidado"), { target: { value: "Bia" } });
    clicar("Adicionar");
    // Adicionada, o painel continua aberto e o campo, vazio e com o foco, pronto para o próximo.
    const campoDoNome = screen.getByPlaceholderText("Nome do convidado");
    expect(mais.getAttribute("aria-expanded")).toBe("true");
    expect(campoDoNome.value).toBe("");
    expect(document.activeElement).toBe(campoDoNome);
    // Contato: pelo @.
    fireEvent.click(screen.getByRole("button", { name: "Contato" }));
    fireEvent.change(screen.getByPlaceholderText("@ do contato"), { target: { value: "@caio" } });
    clicar("Adicionar");
    // O rosto de cada um surge no tubo, com a inicial.
    const rostos = screen.getByRole("list", { name: "Pessoas do conjunto" });
    expect([...rostos.querySelectorAll(".avatar")].map((a) => a.textContent).slice(1)).toEqual(["B", "C"]);
    // A seta abre a lista: o rosto, o nome e o x de tirar.
    fireEvent.click(screen.getByRole("button", { name: "Ver as pessoas" }));
    const lista = screen.getByRole("list", { name: "Lista de pessoas" });
    expect(within(lista).getByText("@caio")).toBeTruthy();
    fireEvent.click(within(lista).getByRole("button", { name: "Tirar Bia" }));
    expect(within(lista).queryByRole("button", { name: "Tirar Bia" })).toBeNull();
    expect([...rostos.querySelectorAll(".avatar")].map((a) => a.textContent).slice(1)).toEqual(["C"]);
  });

  it("convidado entra na divisão sem precisar de conta", () => {
    render(<App />);
    comecarACriar();
    clicar("Continuar");
    irAPessoas();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar pessoa" }));
    clicar("Convidado");
    fireEvent.change(screen.getByPlaceholderText("Nome do convidado"), {
      target: { value: "Bia" },
    });
    clicar("Adicionar");
    confirmarCriacao();
    pularPrimeirosPassos();
    clicar("Pessoas");
    expect(screen.getByText("Membros")).toBeTruthy();
    expect(screen.getByText("Bia")).toBeTruthy();
    // Embaixo do nome: desde quando a pessoa está no conjunto.
    const linhaDaBia = screen.getByText("Bia").closest(".linha-membro");
    expect(linhaDaBia.textContent).toMatch(/Membro desde \d{2}\/\d{2}\/\d{4}/);
  });

  it("Link e QR code ainda não funcionam e dizem isso", () => {
    abrirRepublica();
    clicar("Pessoas");
    clicar("Link");
    expect(screen.getByText(/em breve/)).toBeTruthy();
  });

  it("o evento lança despesas avulsas, sem registros", () => {
    criar("Evento");
    operar("Lançar", "Despesa");
    // Sem faturas, não há a escolha Avulsa | Cíclica: o formulário é o da avulsa.
    expect(within(screen.getByRole("dialog", { name: "Lançar despesa" })).queryByRole("radiogroup", { name: "Tipo de despesa" })).toBeNull();
  });
});

describe("na Multi, a agenda marca estadia ou dias fora", () => {
  it("a escolha fica na agenda e em Configurar", () => {
    criar("Multi");
    clicar("Agenda");
    expect(screen.getByText("Marcar na agenda")).toBeTruthy();
    // Estadia | Falta é um toggle.
    const naEscolha = (texto) => screen.getAllByText(texto).find((el) => el.closest(".marcacao-da-agenda"));
    expect(naEscolha("Estadia").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(naEscolha("Falta"));
    expect(naEscolha("Falta").getAttribute("aria-pressed")).toBe("true");
    voltarAoPainel();
    configurar();
    const dias = screen.getAllByText("Falta").find((el) => el.closest(".opcao-radio"));
    expect(dias.closest(".opcao-radio").getAttribute("aria-checked")).toBe("true");
  });

  it("a moradia não oferece a escolha: marca sempre os dias fora", () => {
    abrirRepublica();
    clicar("Agenda");
    expect(screen.queryByText("Marcar na agenda")).toBeNull();
  });

  it("os dias fora do dia se marcam pela lista de pessoas, com Selecionar todos", () => {
    abrirRepublica();
    clicar("Agenda");
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    fireEvent.click(screen.getByRole("combobox", { name: "Falta no dia" }));
    fireEvent.click(screen.getByRole("option", { name: /Selecionar todos/ }));
    expect(screen.getByRole("option", { name: /Selecionar todos/ }).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("option", { name: /Selecionar todos/ }));
    expect(screen.getByRole("combobox", { name: "Falta no dia" }).placeholder).toBe("Ninguém");
  });
});

describe("as telas do conjunto abrem", () => {
  it("despesas, saldos, agenda, lembretes e registros", () => {
    abrirRepublica();
    clicar("Lançar despesas");
    // Lançar despesa é um modal; o período não fica nele.
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    expect(screen.queryByText("Período do fechamento")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    // Acertar cai no Financeiro, na seção Acertar.
    clicar("Ver saldos");
    expect(screen.getByRole("region", { name: "Acertar" })).toBeTruthy();
    expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe("Financeiro");
    voltarAoPainel();

    clicar("Agenda");
    // Tocar num dia abre o modal dele: o dia da semana e a data, quem não dormiu em casa e os botões de lançar.
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(temBarra()).toBe(false);
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    const doDia = () => screen.queryByRole("dialog", { name: /^[A-ZÀ-Ú][\wà-ú-]+, \d+ de [a-zç]+$/ });
    expect(within(doDia()).getByText("Quem não dormiu em casa nesta noite")).toBeTruthy();
    const botoes = within(doDia()).getByRole("group", { name: "Lançar neste dia" });
    expect(within(botoes).getAllByRole("button").map((b) => b.textContent)).toEqual(["Despesa", "Registro", "Lembrete"]);
    fireEvent.click(within(doDia()).getByRole("button", { name: "Fechar" }));
    expect(doDia()).toBeNull();
    // O lápis do cabeçalho abre o dia de hoje; lançar troca o modal, e fechá-lo volta ao dia.
    fireEvent.click(within(document.querySelector(".cabecalho-conjunto")).getByRole("button", { name: "Lançar no dia" }));
    fireEvent.click(within(doDia()).getByRole("button", { name: "Lembrete" }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    fireEvent.change(screen.getByRole("textbox", { name: "Texto da nota" }), { target: { value: "Regar as plantas" } });
    clicar("Lançar nota");
    fireEvent.click(within(screen.getByRole("dialog", { name: "Lançar lembrete" })).getByRole("button", { name: "Fechar" }));
    expect(within(doDia()).getByText("Regar as plantas")).toBeTruthy();
    fireEvent.click(within(doDia()).getByRole("button", { name: "Fechar" }));
    // A legenda da moradia tem o registro de uso.
    clicar("Mostrar legenda");
    expect(within(document.querySelector(".legenda-agenda")).getByText("Registro")).toBeTruthy();
    clicar("Ocultar legenda");
    // A legenda começa oculta e abre pelo botão.
    expect(screen.queryByText("Ocultar legenda")).toBeNull();
    clicar("Mostrar legenda");
    expect(screen.getByText("Ocultar legenda")).toBeTruthy();
    expect(screen.queryByText(/Tarefa/)).toBeNull();
    voltarAoPainel();

    // Lembretes e registros se lançam e se veem pela calculadora.
    operar("Lançar", "Lembrete");
    expect(screen.getByRole("dialog", { name: "Lançar lembrete" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    operar("Ver", "Registros");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toMatch(/^Consultar › Registros/);
  });

  it("Lançar lembretes: abas Lista | Nota, sucesso, e o lembrete aparece em Ver lembretes", () => {
    abrirRepublica();
    abaDoPainel("Lembretes");
    clicar("Lançar lembretes");
    // Lista | Nota: a escolha riscada pelo lápis.
    const tipos = within(screen.getByRole("radiogroup", { name: "Tipo de lembrete" })).getAllByRole("radio");
    expect(tipos.map((el) => el.textContent)).toEqual(["Lista", "Nota"]);
    // A nota vem marcada por padrão.
    expect(tipos[1].getAttribute("aria-checked")).toBe("true");
    fireEvent.click(tipos[0]);
    expect(screen.queryByText(/^Sucesso/)).toBeNull();

    // Lista: nome e dois itens.
    fireEvent.change(screen.getByRole("textbox", { name: "Nome da lista" }), {
      target: { value: "Feira" },
    });
    const novo = screen.getByRole("textbox", { name: "Novo item da lista" });
    fireEvent.change(novo, { target: { value: "Tomate" } });
    fireEvent.click(screen.getByRole("button", { name: "Somar item" }));
    fireEvent.change(novo, { target: { value: "Alface" } });
    clicar("Lançar lista");
    expect(screen.getByText(/^Sucesso/)).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Nome da lista" }).value).toBe("");

    // Nota: sem texto não lança.
    fireEvent.click(screen.getByRole("radio", { name: "Nota" }));
    clicar("Lançar nota");
    expect(screen.getByText("Escreva a nota.")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Texto da nota" }), {
      target: { value: "Senha do wi-fi: ceder123" },
    });
    clicar("Lançar nota");

    fireEvent.click(screen.getByRole("button", { name: "Ver lembretes" }));
    expect(screen.getByRole("heading", { name: /^Consultar\s*›\s*Lembretes/ })).toBeTruthy();
    expect(screen.getByText("Feira")).toBeTruthy();
    expect(screen.getByText("Senha do wi-fi: ceder123")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Notas" }));
    expect(screen.queryByText("Feira")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Listas" }));
    // Em Ver lembretes, uma linha como a de Ver despesas: o título, o tipo e quem lançou.
    const linha = screen.getByText("Feira").closest(".linha-despesa");
    expect(linha.querySelector(".tipo-despesa").textContent).toBe("lista");
    // Tocar abre direto a tela do lembrete.
    fireEvent.click(screen.getByText("Feira"));
    expect(screen.getByRole("heading", { name: noCabecalho("Feira") })).toBeTruthy();
    expect(screen.getByText("Lançado por")).toBeTruthy();
    expect(screen.getByText("Lançado em")).toBeTruthy();
    expect(acaoDoLancamento("Editar")).toBeTruthy();
    // Riscar um item da lista é de qualquer um, sem entrar em edição.
    fireEvent.click(screen.getByRole("button", { name: "Tomate" }));
    expect(screen.getByRole("button", { name: "Tomate" }).getAttribute("aria-pressed")).toBe("true");
  });
});

describe("Acertar conjunto: revisar e fechar", () => {
  beforeEach(() => noDia(2026, 12, 28));
  afterEach(() => vi.useRealTimers());

  it("os passos: Pessoas, Itens, Despesas e Agenda são revisão; o Fechar decide", () => {
    abrirRepublica();
    fecharContas();
    expect([...document.querySelectorAll(".etapas .etapa__botao")].map((b) => b.textContent.trim().replace(/^\d+/, ""))).toEqual([
      "Pessoas",
      "Itens",
      "Despesas",
      "Agenda",
      "Fechar",
    ]);
    // Pessoas: só a lista, com os dias de cada um onde o conjunto conta dias.
    const pessoas = screen.getByRole("region", { name: "Pessoas" });
    expect(pessoas.querySelectorAll(".linha-membro").length).toBeGreaterThan(0);
    // Só o nome e, à direita, os dias.
    expect(pessoas.textContent).toMatch(/\d+ dias/);
    expect(pessoas.textContent).not.toMatch(/em casa|fora de/);

    irPara("Itens");
    const itens = screen.getByRole("region", { name: "Itens" });
    expect(within(itens).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Todos", "Cíclicos"]);

    irPara("Despesas");
    const despesas = screen.getByRole("region", { name: "Despesas" });
    expect(within(despesas).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Avulsas", "Cíclicas", "Registradas"]);

    irPara("Agenda");
    expect(screen.getByRole("region", { name: "Agenda" })).toBeTruthy();

    // O Fechar: Quem cede, Divisão, Transferências e Exportar.
    irPara("Fechar");
    expect([...document.querySelectorAll(".subetapas button")].map((b) => b.textContent.trim())).toEqual([
      "Quem cede",
      "Divisão",
      "Transferências",
      "Exportar",
    ]);
    // A régua do uso comum não mora mais aqui: é de Configurar conjunto e dos três pontinhos.
    expect(screen.getByRole("region", { name: "Quem cede" })).toBeTruthy();
    expect(screen.queryByText(/uso comum/)).toBeNull();
    // A Conferência: um título só, sem a caixa branca e sem o pedido de apoio.
    fireEvent.click(screen.getAllByText("Divisão").find((b) => b.closest(".subetapas")));
    const conferencia = document.querySelector(".conferencia-do-fechamento");
    expect(within(conferencia).getAllByText("Conferência")).toHaveLength(1);
    expect(conferencia.querySelector(".ficha")).toBeNull();
    expect(screen.queryByText(/Gostou da CEDER/)).toBeNull();
  });

  it("os itens são os do catálogo, só para ver; e ver um lançamento da agenda volta à etapa da agenda", () => {
    abrirRepublica();
    abrirItens();
    abrirFicha();
    naLista("🧊 Geladeira");
    confirmarItem();
    voltarAoPainel();
    lancarAvulsa("30", "Sorvete");
    voltarAoPainel();
    fecharContas();
    const etapa = () => document.querySelector('.etapas [aria-current="step"]').textContent.replace(/^\d+/, "").trim();
    const voltar = () => fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));

    irPara("Itens");
    expect([...document.querySelectorAll(".revisao .linha-despesa strong")].map((l) => l.textContent)).toEqual(["🧊Geladeira"]);
    expect(document.querySelector(".linha-do-item__atalho")).toBeNull();
    fireEvent.click(document.querySelector(".revisao .linha-despesa"));
    expect(screen.getByRole("heading", { name: noCabecalho("Geladeira") })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Mais opções" })).toBeNull();
    voltar();
    expect(etapa()).toBe("Itens");

    irPara("Agenda");
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    fireEvent.click(within(screen.getByRole("region", { name: "Lançado neste dia" })).getByText("Sorvete"));
    expect(screen.getByRole("heading", { name: noCabecalho("Sorvete") })).toBeTruthy();
    voltar();
    expect(etapa()).toBe("Agenda");
    expect(screen.getByRole("region", { name: "Agenda" })).toBeTruthy();
  });

  it("depois das Transferências o botão é Exportar; na seção Exportar, Concluir", () => {
    abrirRepublica();
    fecharContas();
    irPara("Fechar");
    acertarDeVez();
    // Transferências: só a relação, sem copiar chave nem "Já paguei".
    expect(screen.queryByRole("button", { name: "Copiar chave Pix" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Já paguei" })).toBeNull();
    expect(document.querySelector(".rodape-fixo .botao:last-child").textContent).toBe("Exportar");
    continuar(document);
    const exportar = screen.getByRole("region", { name: "Exportar" });
    expect([...exportar.querySelectorAll(".calculadora-do-conjunto__opcao")].map((b) => b.getAttribute("aria-label"))).toEqual([
      "Emitir em PDF",
      "Baixar em JPG",
      "Compartilhar",
    ]);
    expect(document.querySelector(".rodape-fixo .botao:last-child").textContent).toBe("Concluir");
  });

  it("ao entrar e ao ir para as Transferências, o aviso; e a despesa pendente fica de fora", () => {
    criar("Evento");
    lancarAvulsa("90", "Carvão");
    voltarAoPainel();
    // Ninguém pagou o carvão: ele está pendente.
    abrirNoVer("Carvão");
    const paga = screen.queryByRole("checkbox", { name: "Marcar como paga por mim" });
    if (!paga) {
      fireEvent.click(acaoDoLancamento("Editar"));
      fireEvent.click(screen.getByRole("combobox", { name: "Quem paga" }));
      fireEvent.click(screen.getByRole("option", { name: "Ninguém" }));
      clicar("Salvar edição");
    }
    voltarAoPainel();
    clicar("Fechar contas");
    const aviso = () => screen.queryByRole("dialog", { name: "Confira tudo antes" });
    expect(aviso().textContent).toMatch(/não será possível alterar/);
    expect(aviso().textContent).toMatch(/transferências que não foram confirmadas/);
    // Cancelar desiste; Continuar abre o acerto.
    fireEvent.click(within(aviso()).getByRole("button", { name: "Cancelar" }));
    expect(aviso()).toBeNull();
    expect(document.querySelector(".etapas")).toBeNull();
    voltarAoPainel();
    fecharContas();
    expect(document.querySelector(".etapas")).toBeTruthy();
    irPara("Despesas");
    expect(aviso()).toBeNull();
    // O botão que leva ao Fechar não avisa; o que leva às Transferências, sim.
    const proximo = () => document.querySelector(".rodape-fixo .botao:last-child").textContent;
    while (proximo() !== "Transferências") {
      continuar(document);
      expect(screen.queryByRole("dialog")).toBeNull();
    }
    expect(screen.getByText(/Fica de fora, porque ninguém pagou ainda: Carvão/)).toBeTruthy();
    continuar(document);
    const segundo = screen.getByRole("dialog", { name: "Acertar o conjunto?" });
    expect(segundo.textContent).toMatch(/o evento se encerra/);
    // Cancelar fica na Divisão, sem acertar.
    fireEvent.click(within(segundo).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("region", { name: "Divisão" })).toBeTruthy();
    acertarDeVez();
    expect(screen.getByRole("region", { name: "Transferências" })).toBeTruthy();
    // Acertado: não se volta à Divisão nem aos outros passos.
    naSubetapa("Divisão");
    expect(screen.queryByRole("region", { name: "Divisão" })).toBeNull();
    irPara("Pessoas");
    expect(screen.getByRole("region", { name: "Transferências" })).toBeTruthy();
    voltarAoPainel();
    expect(screen.getByRole("status", { name: "Conjunto encerrado" })).toBeTruthy();
  });

  it("antes de 25 dias, tocar em Conjunto já barra; no 25º dia, entra", () => {
    vi.setSystemTime(new Date(2026, 11, 24, 12));
    abrirRepublica();
    const tocarNoConjunto = () => {
      operar("Acertar", "Despesas");
      fireEvent.click(within(screen.getByRole("region", { name: "Acertar" })).getByRole("button", { name: "Conjunto" }));
    };
    tocarNoConjunto();
    const barrado = screen.getByRole("dialog", { name: "Ainda não dá para acertar" });
    expect(barrado.textContent).toMatch(/Falta 1 dia: dá para acertar a partir de 25\/12/);
    expect(within(barrado).queryByRole("button", { name: "Continuar" })).toBeNull();
    fireEvent.click(within(barrado).getByRole("button", { name: "Entendi" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector(".etapas")).toBeNull();
    voltarAoPainel();
    vi.setSystemTime(new Date(2026, 11, 25, 12));
    tocarNoConjunto();
    continuarNoAviso();
    expect(document.querySelector(".etapas")).toBeTruthy();
    irPara("Fechar");
    naSubetapa("Transferências");
    expect(screen.getByRole("dialog", { name: "Acertar o conjunto?" }).textContent).toMatch(/próximo período começa amanhã/);
  });

  it("a régua do uso comum se muda pelos três pontinhos e em Configurar conjunto; no evento não há", () => {
    abrirRepublica();
    noMenu("Régua do uso comum");
    const modal = screen.getByRole("dialog", { name: "Régua do uso comum" });
    expect(within(modal).queryByRole("slider")).toBeNull();
    fireEvent.click(within(modal).getByRole("radio", { name: /^Livre/ }));
    fireEvent.change(within(modal).getByRole("slider"), { target: { value: "30" } });
    fireEvent.click(within(modal).getByRole("button", { name: "Fechar" }));
    noMenu("Configurar conjunto");
    const regua = screen.getByRole("region", { name: "Régua do uso comum" });
    expect(within(regua).getByRole("slider").value).toBe("30");
    expect(within(regua).getByRole("radio", { name: /^Livre/ }).getAttribute("aria-checked")).toBe("true");
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();
    criar("Evento");
    fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
    expect(screen.queryByRole("menuitem", { name: "Régua do uso comum" })).toBeNull();
  });

  it("passada a data, o período fecha sozinho e a notificação pergunta quem cede", () => {
    abrirRepublica();
    lancarAvulsa("100", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      const base = e.moradores[0];
      e.moradores = ["Ana", "Bia", "Caio"].map((nome, i) => ({ ...base, id: `m${i}`, nome }));
      e.voce = "m0";
      e.itens = [{ ...e.itens.find((i) => i.nome === "Botijão"), pagoPor: "m0", participantes: ["m0", "m1", "m2"] }];
      e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: false }));
    });
    cleanup();
    vi.setSystemTime(new Date(2027, 0, 1, 12));
    // Sem abrir o conjunto: a pergunta já está no sino do Início.
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Notificações" }));
    const pergunta = screen.getByRole("group", { name: "Você vai ceder?" });
    expect(pergunta.textContent).toMatch(/^O período do conjunto .+ fechou\. Você vai ceder\?/);
    fireEvent.click(within(pergunta).getByRole("button", { name: "Sim" }));
    expect(screen.queryByRole("group", { name: "Você vai ceder?" })).toBeNull();
    expect(screen.getByText("Você cedeu")).toBeTruthy();
  });

  it("no evento, o passo de itens é o das despesas, só com as avulsas", () => {
    criar("Evento");
    fecharContas();
    irPara("Despesas");
    const despesas = screen.getByRole("region", { name: "Despesas" });
    expect(within(despesas).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Avulsas"]);
  });
});

const temBarra = () => document.querySelector(".barra-inferior") !== null;

describe("despesas: lançar e ver", () => {
  it("Lançar despesas: pasta Avulsa | Cíclica, os três jeitos e nada do que já foi lançado", () => {
    // Quem rolou até onde: o aviso de sucesso chama scrollIntoView ao aparecer.
    const rolouAte = [];
    const antes = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function () {
      rolouAte.push(this);
    };
    abrirRepublica();

    clicar("Lançar despesas");
    // O modal: o título, importar arquivo e foto no topo, a escolha Avulsa | Cíclica e o formulário direto.
    const modal = screen.getByRole("dialog", { name: "Lançar despesa" });
    expect(within(modal).getByRole("heading", { name: "Lançar despesa" })).toBeTruthy();
    expect(
      within(within(modal).getByRole("radiogroup", { name: "Tipo de despesa" }))
        .getAllByRole("radio")
        .map((b) => b.textContent),
    ).toEqual(["Avulsa", "Cíclica"]);
    for (const jeito of ["Importar arquivo", "Foto"]) expect(within(modal).getByText(jeito)).toBeTruthy();
    expect(screen.queryByText("Lançar manualmente")).toBeNull();
    // A despesa já vem marcada como avulsa: com o valor, dá para lançar.
    expect(
      within(within(modal).getByRole("radiogroup", { name: "Tipo de despesa" }))
        .getAllByRole("radio")
        .map((b) => b.getAttribute("aria-checked")),
    ).toEqual(["true", "false"]);
    expect(modal.querySelector(".rodape-fixo .botao--largo").getAttribute("aria-disabled")).toBe("true");
    fireEvent.change(campo("Valor"), { target: { value: "30" } });
    expect(modal.querySelector(".rodape-fixo .botao--largo").getAttribute("aria-disabled")).toBe("false");
    fireEvent.change(campo("Valor"), { target: { value: "" } });
    // Cancelar fica à esquerda do botão de lançar.
    expect([...modal.querySelectorAll(".rodape-fixo .botao")].map((b) => b.textContent)).toEqual(["Cancelar", "Lançar despesa"]);
    // Nada já lançado aparece aqui.
    expect(modal.querySelector(".linha-despesa")).toBeNull();
    expect(screen.queryByText(/Despesas avulsas/)).toBeNull();

    clicar("Foto");
    expect(screen.getByText(/em breve/)).toBeTruthy();

    // A ordem do formulário: valor, nome, categoria, quem pagou, quem divide, como divide, datas.
    const ordemDosRotulos = [
      "Valor",
      "Nome da despesa",
      "Categoria",
      "Quem paga",
      "Quem divide",
      "Como divide",
      "Data agendada (opcional)",
      "Vencimento (opcional)",
    ];
    const todosOsRotulos = [...modal.querySelectorAll(".rotulo")].map((el) => el.textContent.trim());
    const posicoes = ordemDosRotulos.map((r) => todosOsRotulos.indexOf(r));
    expect(posicoes.every((p) => p >= 0)).toBe(true);
    expect([...posicoes].sort((a, b) => a - b)).toEqual(posicoes);
    // A categoria é uma lista de escolha única.
    expect(screen.getByRole("combobox", { name: "Categoria" }).getAttribute("aria-haspopup")).toBe("listbox");
    // Sem valor, o botão de lançar fica esmaecido.
    expect(modal.querySelector(".rodape-fixo .botao--largo").getAttribute("aria-disabled")).toBe("true");
    // A calculadora verde do valor: faz a conta e põe o resultado no campo.
    fireEvent.click(screen.getByRole("button", { name: "Calcular valor" }));
    const calc = screen.getByRole("dialog", { name: "Calculadora do valor" });
    // As teclas: ÷ × − + / 7 8 9 C / 4 5 6 ⌫ / 1 2 3 = / 0 ×10ⁿ ,
    expect([...calc.querySelectorAll(".calculadora-valor__tecla")].map((b) => b.getAttribute("aria-label"))).toEqual([
      "Dividido",
      "Vezes",
      "Menos",
      "Mais",
      "7",
      "8",
      "9",
      "Limpar",
      "4",
      "5",
      "6",
      "Apagar",
      "1",
      "2",
      "3",
      "Igual",
      "0",
      "Vezes dez elevado a",
      "Vírgula",
    ]);
    for (const t of ["3", "Vezes dez elevado a", "2"]) fireEvent.click(within(calc).getByRole("button", { name: t }));
    expect(calc.querySelector(".calculadora-valor__conta").textContent).toBe("3×10^2");
    expect(calc.querySelector(".calculadora-valor__resultado").textContent).toMatch(/300,00/);
    fireEvent.click(within(calc).getByRole("button", { name: "Limpar" }));
    for (const t of ["1", "0", "0", "Menos", "2", "5"]) fireEvent.click(within(calc).getByRole("button", { name: t }));
    fireEvent.click(within(calc).getByRole("button", { name: "Cancelar" }));
    expect(campo("Valor").value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Calcular valor" }));
    const calc2 = screen.getByRole("dialog", { name: "Calculadora do valor" });
    for (const t of ["1", "0", "0", "Menos", "2", "5"]) fireEvent.click(within(calc2).getByRole("button", { name: t }));
    fireEvent.click(within(calc2).getByRole("button", { name: "Confirmar" }));
    expect(campo("Valor").value).toBe("75,00");
    fireEvent.change(campo("Valor"), { target: { value: "" } });
    expect(screen.queryByText("Quando foi")).toBeNull();
    // A calculadora da avulsa: a mesma ordem, com presença depois de ajuste.
    const teclas = [...document.querySelectorAll(".teclado-divisao__tecla")].map((b) => b.getAttribute("aria-label"));
    const ordem = ["igual", "cotas", "percentual", "valor", "ajuste", "presença", "dias", "horas", "uso", "único"];
    expect(teclas).toEqual(ordem.filter((t) => teclas.includes(t)));
    expect(teclas.slice(0, 5)).toEqual(["igual", "cotas", "percentual", "valor", "ajuste"]);
    // O "único", tracejado, por último.
    const unico = screen.getByRole("radio", { name: "único" });
    expect(unico.classList.contains("teclado-divisao__tecla--tracejada")).toBe(true);
    // Acende sozinho quando quem pagou já é o único que divide; senão, tocar nele o acende (ou pede quem pagou).
    if (unico.getAttribute("aria-checked") !== "true") fireEvent.click(unico);
    expect(unico.getAttribute("aria-checked") === "true" || Boolean(screen.queryByText("Escolha quem pagou."))).toBe(true);
    if (unico.getAttribute("aria-checked") === "true") {
      expect(screen.getByText(/Quem pagou é o único que divide/)).toBeTruthy();
    }
    // Quem divide vem antes de Como divide.
    const rotulos = [...document.querySelectorAll(".formulario .rotulo")].map((el) => el.textContent);
    expect(rotulos.indexOf("Quem divide")).toBeLessThan(rotulos.indexOf("Como divide"));
    // Sem valor, não lança.
    fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
    expect(screen.getByText("Escreva o valor da despesa.")).toBeTruthy();
    fireEvent.change(campo("Valor"), { target: { value: "42" } });
    fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
    // O modal continua aberto, com o aviso; a tela rola até ele; "Ver despesa" leva direto à tela dela.
    expect(screen.getByText(/Sucesso\./)).toBeTruthy();
    expect(rolouAte.some((el) => el.classList.contains("sucesso"))).toBe(true);
    Element.prototype.scrollIntoView = antes;
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    clicar("Ver despesa");
    expect(screen.queryByRole("dialog", { name: "Lançar despesa" })).toBeNull();
    expect(document.querySelector(".valor-do-lancamento").textContent).toBe("R$ 42,00");
  });

  it("a cíclica se lança pelo formulário da fatura", () => {
    abrirRepublica();
    clicar("Lançar despesas");
    fireEvent.click(screen.getByRole("radio", { name: "Cíclica" }));
    expect(screen.getByRole("radio", { name: "Luz" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Luz" }));
    // Quem divide (escolhe-se) vem antes de Como divide, que tem Calculadora e Registros + régua.
    const rotulos = [...document.querySelectorAll(".formulario .rotulo")].map((el) => el.textContent);
    expect(rotulos.indexOf("Quem divide")).toBeGreaterThan(-1);
    expect(rotulos.indexOf("Quem divide")).toBeLessThan(rotulos.indexOf("Como divide"));
    expect(screen.getByRole("button", { name: "Registros + régua" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Calculadora" }));
    const teclas = [...document.querySelectorAll(".teclado-divisao__tecla")].map((b) => b.getAttribute("aria-label"));
    expect(teclas).toEqual(["igual", "cotas", "percentual", "valor", "ajuste", "dias", "horas", "uso", "único"]);
    // Quem pagou e quem divide abrem uma lista.
    expect(screen.getByRole("combobox", { name: "Quem divide" }).getAttribute("aria-haspopup")).toBe("listbox");
    expect(screen.getByRole("combobox", { name: "Quem paga" }).getAttribute("aria-haspopup")).toBe("listbox");
    fireEvent.click(screen.getByRole("button", { name: "Registros + régua" }));
    fireEvent.change(campo("Energia elétrica"), { target: { value: "180" } });
    // A leitura do ciclo vem logo abaixo da categoria, com as datas em branco.
    expect(rotulos[0]).toBe("Leitura do ciclo");
    const data = (nome) => screen.getByRole("textbox", { name: nome });
    const datas = ["Começo da leitura", "Fim da leitura", "Vencimento", "Pago"];
    for (const nome of datas) {
      expect(data(nome).value).toBe("");
      expect(data(nome).placeholder).toBe("dd/mm/aaaa");
    }
    // De, até e vencimento são obrigatórios; pago, não.
    const vence = hojeISO();
    const lancar = () => document.querySelector(".rodape-fixo .botao--largo");
    ["01/11/2026", "30/11/2026", `${vence.slice(8)}/${vence.slice(5, 7)}/${vence.slice(0, 4)}`].forEach((valor, i) => {
      expect(lancar().getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(lancar());
      expect(screen.queryByText(/Sucesso\./)).toBeNull();
      fireEvent.change(data(datas[i]), { target: { value: valor } });
    });
    expect(lancar().getAttribute("aria-disabled")).toBe("false");
    fireEvent.click(lancar());
    expect(screen.getByText(/Sucesso\./)).toBeTruthy();
    voltarAoPainel();
    expect(document.querySelector(".valor-anel").textContent).toBe("R$ 180,00");
    // Com Pago em branco, a despesa fica pendente, mesmo com quem paga escolhido.
    clicar("Ver despesas");
    // Em Consultar, a pendente está no mês do vencimento.
    fireEvent.click(document.querySelector(`[data-chave="${vence.slice(0, 7)}"]`));
    clicar("Pendentes");
    expect([...document.querySelectorAll(".linha-despesa")].map((l) => l.textContent).join()).toMatch(/Luz/);
    clicar("Pagas");
    expect([...document.querySelectorAll(".linha-despesa")].map((l) => l.textContent).join()).not.toMatch(/Luz/);
    // Nenhuma data é inventada.
    sairParaOInicio();
    const chave = Object.keys(window.localStorage).find((k) => k.startsWith("ceder:conjunto:"));
    const luz = JSON.parse(window.localStorage.getItem(chave)).estado.ciclos.find((c) => c.nome === "Luz");
    expect(luz).toMatchObject({ vencimento: vence, pagoEm: null, janela: { de: "2026-11-01", ate: "2026-12-01" } });
    expect(luz.pagoPor).toBeTruthy();
  });

  it("Ver despesas: busca, abas de pasta, status, e tocar abre a tela da despesa", () => {
    abrirRepublica();
    lancarAvulsa("60", "Pizza");
    voltarAoPainel();
    clicar("Ver despesas");

    const busca = screen.getByPlaceholderText(/^Buscar/);
    const abas = [...document.querySelectorAll(".pasta__aba")].map((el) => el.textContent);
    expect(abas).toEqual(["Todas", "Avulsas", "Cíclicas", "Registradas", "Pendentes", "Pagas", "Atrasadas"]);

    // Pela situação: a Pizza foi paga, então está em Pagas e não em Pendentes.
    clicar("Pagas");
    expect([...document.querySelectorAll(".linha-despesa")].some((l) => l.textContent.includes("Pizza"))).toBe(true);
    expect([...document.querySelectorAll(".status-despesa")].every((el) => el.textContent === "paga")).toBe(true);
    clicar("Pendentes");
    expect([...document.querySelectorAll(".linha-despesa")].some((l) => l.textContent.includes("Pizza"))).toBe(false);
    clicar("Atrasadas");
    expect([...document.querySelectorAll(".status-despesa")].every((el) => el.textContent === "atrasada")).toBe(true);

    clicar("Cíclicas");
    expect(document.querySelector(".tipo-despesa--avulsa")).toBeNull();
    clicar("Avulsas");
    const status = [...document.querySelectorAll(".status-despesa")].map((el) => el.textContent);
    // O conjunto nasce sem despesas: só a Pizza, paga por você.
    expect(status).toEqual(["paga"]);

    fireEvent.change(busca, { target: { value: "zzz-nada" } });
    expect(screen.getByText("Nenhuma despesa com essa busca.")).toBeTruthy();
    fireEvent.change(busca, { target: { value: "PIZ" } });
    expect(document.querySelectorAll(".linha-despesa").length).toBe(1);

    // Tocar na despesa abre direto a tela dela (sem o modal Abrir | Duplicar).
    fireEvent.click(document.querySelector(".linha-despesa"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("heading", { name: /Pizza/ })).toBeTruthy();
    {
      const dados = screen.queryByRole("button", { name: "Dados" });
      if (dados) fireEvent.click(dados);
    }
    expect(screen.getByText("Lançado por")).toBeTruthy();
    // Os três pontos têm Notificar, Exportar recibo, Editar, Duplicar e Excluir.
    fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
    expect(screen.getAllByRole("menuitem").map((b) => b.textContent.trim())).toEqual(["Notificar", "Exportar recibo", "Editar", "Duplicar", "Excluir"]);
    // Editar abre Editar despesa, com o formulário de lançar já preenchido.
    fireEvent.click(acaoDoLancamento("Editar"));
    expect(screen.getByRole("heading", { name: /Editar despesa/ })).toBeTruthy();
    expect(campo("Nome").value).toMatch(/Pizza/);
    expect(screen.queryByText(/o que o conjunto gasta/i)).toBeNull();
  });
});

describe("o painel: período, anel e histórico", () => {
  it("a calculadora do painel: Lançar, Acertar, Catalogar e Consultar, e cada uma com as suas opções", () => {
    abrirRepublica();
    const calculadora = document.querySelector(".calculadora-do-conjunto");
    // Não há mais visor: tocar numa tecla abre o modal com as opções dela.
    expect(calculadora.querySelector(".calculadora-do-conjunto__visor")).toBeNull();
    const abrirOperacao = (nome) => {
      fireEvent.click(within(calculadora).getByRole("button", { name: nome }));
      const modal = screen.getByRole("dialog", { name: nome });
      expect(within(modal).getByRole("heading", { name: nome })).toBeTruthy();
      return modal;
    };
    const opcoes = (modal) => [...modal.querySelectorAll(".calculadora-do-conjunto__opcao")].map((b) => b.querySelector("strong").textContent);
    const fechar = (modal) => fireEvent.click(within(modal).getByRole("button", { name: "Fechar" }));
    // Quatro teclas numa fileira: o símbolo e o nome embaixo.
    const teclas = [...calculadora.querySelectorAll(".calculadora-do-conjunto__tecla")];
    expect(teclas.map((t) => t.textContent.trim())).toEqual(["Acertar", "Lançar", "Catalogar", "Consultar"]);
    let modal = abrirOperacao("Lançar");
    // O modal tem a altura da operação com mais opções (Consultar, com 5).
    expect(modal.querySelector(".calculadora-do-conjunto__opcoes").style.getPropertyValue("--linhas-do-visor")).toBe("5");
    expect(opcoes(modal)).toEqual(["Despesa", "Lembrete", "Registro"]);
    fechar(modal);
    expect(screen.queryByRole("dialog")).toBeNull();
    modal = abrirOperacao("Catalogar");
    expect(opcoes(modal)).toEqual(["Itens", "Categorias"]);
    fechar(modal);
    // Consultar abre o modal, com o que há em Lançar e o histórico.
    modal = abrirOperacao("Consultar");
    expect(opcoes(modal)).toEqual(["Despesas", "Lembretes", "Registros", "Relatórios", "Histórico"]);
    fireEvent.click(within(modal).getByRole("button", { name: "Despesas" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByPlaceholderText("Buscar despesas")).toBeTruthy();
    const meses = screen.getByRole("group", { name: "Mês" });
    expect(within(meses).getByRole("button", { pressed: true }).textContent).toBe("Nov/2026");
    voltarAoPainel();
    // Acertar também não: cai na seção Acertar do Financeiro.
    fireEvent.click(within(document.querySelector(".calculadora-do-conjunto")).getByRole("button", { name: "Acertar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    const acertar = screen.getByRole("region", { name: "Acertar" });
    expect([...acertar.querySelectorAll(".calculadora-do-conjunto__opcao strong")].map((b) => b.textContent)).toEqual([
      "Despesas",
      "Transferências",
      "Conjunto",
    ]);
    voltarAoPainel();
    abaDoPainel("Período");
    // Configurar período: só "X a Y · N dias", Início e Fim, os intervalos, o corte e Cancelar | Confirmar.
    const doPeriodo = screen.getByRole("dialog", { name: "Configurar período" });
    expect(doPeriodo.querySelector(".modal-do-periodo__resumo").textContent).toMatch(/^\d{2}\/\d{2} a \d{2}\/\d{2} · \d+ dias$/);
    expect(within(doPeriodo).getByRole("textbox", { name: "Primeiro dia do período" })).toBeTruthy();
    expect(within(doPeriodo).getByRole("group", { name: "Usar período de corte" })).toBeTruthy();
    expect(within(doPeriodo).queryByText(/O início não vai antes de/)).toBeNull();
    expect(within(doPeriodo).queryByText(/Ligue uma conta/)).toBeNull();
    // Cancelar volta como estava: o fim muda e volta.
    const fim = within(doPeriodo).getByRole("textbox", { name: "Último dia do período" });
    const antes = fim.value;
    fireEvent.change(fim, { target: { value: "20/12/2026" } });
    fireEvent.click(within(doPeriodo).getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Configurar período" }));
    expect(screen.getByRole("textbox", { name: "Último dia do período" }).value).toBe(antes);
    expect(within(screen.getByRole("dialog", { name: "Configurar período" })).getByRole("button", { name: "Confirmar" })).toBeTruthy();
  });

  it("o evento lança só despesas e lembretes; a temporada acerta também o período", () => {
    const noAcertar = () => {
      fireEvent.click(within(document.querySelector(".calculadora-do-conjunto")).getByRole("button", { name: "Acertar" }));
      const acertar = screen.getByRole("region", { name: "Acertar" });
      return [...acertar.querySelectorAll(".calculadora-do-conjunto__opcao strong")].map((b) => b.textContent);
    };
    criar("Evento");
    // No evento, Lançar vai direto ao modal de lançar despesa.
    fireEvent.click(within(document.querySelector(".calculadora-do-conjunto")).getByRole("button", { name: "Lançar" }));
    expect(screen.queryByRole("dialog", { name: "Lançar" })).toBeNull();
    fireEvent.click(within(screen.getByRole("dialog", { name: "Lançar despesa" })).getByRole("button", { name: "Fechar" }));
    expect(noAcertar()).toEqual(["Despesas", "Transferências", "Conjunto"]);
    // O evento não tem período: nem o Mês/Ano nem a engrenagem.
    expect(document.querySelector(".titulo-do-periodo")).toBeNull();
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();
    criar("Temporada");
    expect(noAcertar()).toEqual(["Despesas", "Transferências", "Conjunto"]);
    expect(screen.getByRole("button", { name: "Configurar período" })).toBeTruthy();
  });

  it("o Histórico é uma tela à parte: as ações do mais recente ao mais antigo, só com o filtro de meses", () => {
    criar("Evento");
    lancarAvulsa("80", "Gelo");
    voltarAoPainel();
    noMenu("Histórico");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Histórico");
    expect(screen.getByRole("group", { name: "Mês" })).toBeTruthy();
    // Sem busca e sem pasta de tipos.
    expect(screen.queryByPlaceholderText(/^Buscar/)).toBeNull();
    expect(screen.queryByRole("tab")).toBeNull();
    const acoes = [...document.querySelectorAll(".historico-do-conjunto .faixa-aviso strong:first-child")].map((el) => el.textContent);
    expect(acoes[0]).toMatch(/Gelo/);
    expect(acoes[acoes.length - 1]).toMatch(/criou o conjunto/);
  });

  it("Consultar abre só o que se escolheu, e o voltar do cabeçalho cai de novo no modal", () => {
    abrirRepublica();
    const modal = () => screen.queryByRole("dialog", { name: "Consultar" });
    const voltar = () => fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    operar("Ver", "Lembretes");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Consultar › Lembretes");
    // A busca é dos lembretes; os filtros, o mês e as abas da pastinha.
    expect(screen.getByPlaceholderText("Buscar lembretes")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Mês" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Notas" })).toBeTruthy();
    expect(screen.queryByRole("group", { name: "O que ver" })).toBeNull();
    voltar();
    expect(modal()).toBeTruthy();
    fireEvent.click(within(modal()).getByRole("button", { name: "Histórico" }));
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Histórico");
    voltar();
    // Fechado, ele não volta a abrir sozinho.
    fireEvent.click(within(modal()).getByRole("button", { name: "Fechar" }));
    expect(modal()).toBeNull();
    configurar();
    voltar();
    expect(document.querySelector(".aneis")).toBeTruthy();
    expect(modal()).toBeNull();
  });

  it("o Financeiro tem o toggle Saldos | Acertar | Relatório; nas casas, Relatórios", () => {
    const toggle = () => screen.getByRole("group", { name: "O que ver no Financeiro" });
    const opcoes = () => within(toggle()).getAllByRole("button").map((b) => b.textContent);
    criar("Evento");
    clicar("Financeiro");
    expect(opcoes()).toEqual(["Saldos", "Acertar", "Relatório"]);
    expect(screen.getByRole("region", { name: "Saldos" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Acertar" })).toBeNull();
    // Um só, na mesma caixa das casas; tocar abre o relatório, com o título Mês/Ano · conjunto e o toggle dele.
    fireEvent.click(within(toggle()).getByRole("button", { name: "Relatório" }));
    const caixas = within(screen.getByRole("region", { name: "Relatórios" })).getAllByRole("button");
    expect(caixas).toHaveLength(1);
    expect(caixas[0].textContent).toMatch(/ainda não acertado.*vigente/);
    fireEvent.click(caixas[0]);
    const nome = document.querySelector(".cabecalho-conjunto h1").textContent;
    expect(document.querySelector(".detalhe-do-periodo h2").textContent).toMatch(/^[A-Z][a-zç]+\/\d{4} · /);
    expect(document.querySelector(".detalhe-do-periodo h2").textContent.endsWith(nome)).toBe(true);
    expect(within(screen.getByRole("group", { name: "O que ver do relatório" })).getAllByRole("button").map((b) => b.textContent)).toEqual(["Dados", "Divisão", "Transferências"]);
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();
    criar("Moradia");
    clicar("Financeiro");
    fireEvent.click(within(toggle()).getByRole("button", { name: "Relatórios" }));
    expect(opcoes()).toEqual(["Saldos", "Acertar", "Relatórios"]);
    fireEvent.click(within(screen.getByRole("region", { name: "Relatórios" })).getByText("vigente").closest("button"));
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Financeiro › Relatório");
    // Voltar cai de novo nos Relatórios.
    fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    expect(within(toggle()).getByRole("button", { pressed: true }).textContent).toBe("Relatórios");
    // Consultar › Relatórios tem a mesma lista, e o voltar cai no modal.
    voltarAoPainel();
    operar("Ver", "Relatórios");
    fireEvent.click(within(screen.getByRole("region", { name: "Relatórios" })).getByRole("button"));
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Consultar › Relatório");
    for (let i = 0; i < 2; i++) fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    expect(screen.getByRole("dialog", { name: "Consultar" })).toBeTruthy();
  });

  it("de uma despesa exporta-se o recibo", () => {
    criar("Evento");
    lancarAvulsa("80", "Gelo");
    voltarAoPainel();
    clicar("Ver despesas");
    fireEvent.click(document.querySelector(".linha-despesa"));
    clicar("Abrir");
    noMenu("Exportar recibo");
    const folha = screen.getByRole("dialog", { name: "Exportar recibo" });
    window.print = vi.fn();
    fireEvent.click(within(folha).getByRole("button", { name: "Emitir em PDF" }));
    expect(document.querySelector(".impresso--texto").textContent).toMatch(/Recibo · Gelo[\s\S]*R\$ 80,00/);
    window.dispatchEvent(new Event("afterprint"));
  });
});

describe("conjuntos que nascem limpos e não mudam de tipo", () => {
  it("o evento nasce sem nenhuma despesa e sem trocar para temporada", () => {
    criar("Evento");
    clicar("Lançar despesas");
    expect(screen.getByRole("dialog", { name: "Lançar despesa" }).querySelector(".linha-despesa")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    configurar();
    expect(screen.queryByText(/Virar temporada|Mudar para temporada|É uma temporada/)).toBeNull();
    expect(screen.getByText(/O tipo fica como foi criado/)).toBeTruthy();
    // Evento não tem itens de fatura: a seção Itens fica apagada na barra.
    expect(screen.queryByText("Dados gerais")).toBeNull();
  });

  it("criar pede só Nome, Moeda e Pessoas; a temporada tem período na aba Período", () => {
    render(<App />);
    comecarACriar();
    clicar("Temporada");
    clicar("Continuar");
    expect(screen.getByRole("combobox", { name: "Moeda do conjunto" })).toBeTruthy();
    expect(document.querySelector('[aria-label="Início da temporada"]')).toBeNull();
    expect(screen.queryByText("Descrição (opcional)")).toBeNull();
    confirmarCriacao();
    pularPrimeirosPassos();
    clicar("Lançar despesas");
    expect(screen.getByRole("dialog", { name: "Lançar despesa" }).querySelector(".linha-despesa")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    abaDoPainel("Período");
    expect(screen.getByRole("textbox", { name: "Primeiro dia do período" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    voltarAoPainel();
    configurar();
    // Moeda e data de criação aparecem, mas não se editam.
    expect(document.querySelector('[aria-label="Moeda do conjunto"]').textContent).toBe("🇧🇷 Real (R$)");
    expect(document.querySelector('[aria-label="Moeda do conjunto"]').tagName).toBe("SPAN");
    expect(document.querySelector('[aria-label="Data de criação"]').textContent).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });
});

describe("os dias na divisão do fechamento", () => {
  beforeEach(() => noDia(2026, 12, 28));
  afterEach(() => vi.useRealTimers());

  it("no evento, só o valor de cada um, na tela e no impresso; na moradia, os dias também", () => {
    for (const [tipo, comDias] of [["Evento", false], ["Moradia", true]]) {
      criar(tipo);
      lancarAvulsa("90");
      voltarAoPainel();
      fecharContas();
      irPara("Fechar");
      fireEvent.click(screen.getAllByText("Divisão").find((b) => b.closest(".subetapas")));
      const divisao = screen.getByRole("region", { name: "Divisão" });
      expect(divisao.querySelectorAll(".lista-da-divisao__valor").length).toBeGreaterThan(0);
      expect(divisao.querySelectorAll(".divisao-do-fechamento__dias").length > 0).toBe(comDias);
      const impresso = document.querySelector(".impresso").textContent;
      expect(/dias em casa/.test(impresso)).toBe(comDias);
      expect(/nenhuma falta/.test(impresso)).toBe(comDias);
      cleanup();
      window.localStorage.clear();
      jaConheceACeder();
    }
  });
});

describe("Configurar conjunto e a seção Itens", () => {
  it("Configurar fica nos três pontos, sem engrenagem nem sino no topo do painel", () => {
    abrirRepublica();
    // O cabeçalho é como o de um grupo: voltar, o nome com os membros embaixo e os três pontos à direita.
    const topo = document.querySelector(".cabecalho-conjunto");
    const rotulos = [...topo.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    expect(rotulos).toEqual(["Voltar", "Configurar conjunto", "Mais opções"]);
    expect(topo.querySelector("h1")).not.toBeNull();
    expect(screen.queryByText(/Movimentação atual/)).toBeNull();
    configurar();
    expect(temBarra()).toBe(false);
    expect(screen.getByText("Nome")).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "Itens" })).toBeNull();
    // Configurar tem o cabeçalho das telas do conjunto: o nome e "Configurar conjunto", sem sino.
    const cabecalho = document.querySelector(".cabecalho-conjunto");
    expect(cabecalho.querySelector("h2").textContent).toBe("Configurar conjunto");
    expect(within(cabecalho).queryByRole("button", { name: "Notificações" })).toBeNull();
  });

  it("na moradia, Itens é onde ficam os aparelhos que geram registros", () => {
    abrirRepublica();
    abrirItens();
    expect(screen.getByRole("heading", { name: noCabecalho("Itens") })).toBeTruthy();
    // "O que o conjunto gasta" é só de Fechar contas: aqui, a lista dos itens.
    expect(screen.queryByText(/o que o conjunto gasta/i)).toBeNull();
    expect(screen.queryByText("Nome")).toBeNull();
    const aba = (nome) => fireEvent.click(screen.getByRole("tab", { name: nome }));
    const rol = () => [...document.querySelectorAll(".pasta .linha-despesa")].map((l) => l.textContent);
    // Sem avulsos na moradia: a pasta tem só Todos e Cíclicos, e o texto só fala do cíclico.
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Todos", "Cíclicos"]);
    expect(document.querySelector(".texto-apoio").textContent).toMatch(/recurso já faturado, como um eletrodoméstico/);
    expect(document.querySelector(".texto-apoio").textContent).not.toMatch(/Avulso/);
    expect(screen.getByText("Nenhum item ainda.")).toBeTruthy();
    // O botão do pé abre a ficha, um modal como o de Lançar despesa; sem item nem nome, não adiciona.
    abrirFicha();
    expect(fichaDoItem().queryByRole("radiogroup", { name: "Tipo de item" })).toBeNull();
    confirmarItem();
    const nome = () => fichaDoItem().getByLabelText("Nome");
    naLista("🧺 Máquina de lavar");
    expect(nome().value).toBe("Máquina de lavar");
    // Cancelar desiste, sem sair de Itens.
    fireEvent.click(fichaDoItem().getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Nenhum item ainda.")).toBeTruthy();
    abrirFicha();
    naLista("🧺 Máquina de lavar");
    fireEvent.click(fichaDoItem().getByRole("button", { name: "por hora" }));
    confirmarItem();
    // Fecha e mostra o rol, com a etiqueta e o que se configurou.
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(rol()).toEqual(["🧺Máquina de lavarcíclico por hora · luz e água · incompleto"]);
    // Um nome que não está na lista vira um aparelho com esse nome.
    abrirFicha();
    fireEvent.click(fichaDoItem().getByRole("combobox", { name: "Tipo" }));
    fireEvent.change(fichaDoItem().getByRole("combobox", { name: "Tipo" }), { target: { value: "Secadora" } });
    fireEvent.click(fichaDoItem().getByText("Criar “Secadora”"));
    expect(nome().value).toBe("Secadora");
    // O tipo criado fica no campo, com o emoji; o nome, sem.
    expect(fichaDoItem().getByRole("combobox", { name: "Tipo" }).value).toBe("🔌 Secadora");
    confirmarItem();
    expect(rol().map((t) => t.split("cíclico")[0])).toEqual(["🧺Máquina de lavar", "🔌Secadora"]);
    // Só o nome escrito também basta; o escrito não se perde ao escolher o item.
    abrirFicha();
    fireEvent.change(nome(), { target: { value: "secadora" } });
    expect(fichaDoItem().getByText(/já tem um item com o nome secadora/)).toBeTruthy();
    naLista("🧊 Geladeira");
    expect(nome().value).toBe("secadora");
    fireEvent.click(fichaDoItem().getByRole("button", { name: "Fechar" }));
    aba("Cíclicos");
    expect(rol()).toHaveLength(2);
    fireEvent.click(document.querySelector(".pasta .linha-despesa"));
    // Tocar abre os dados do item, como os de uma despesa.
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Item › Máquina de lavar");
    expect(dadosDoItem()["Unidade de consumo"]).toBe("por hora");
  });

  it("um item se configura sem nenhuma conta ativada, ao adicionar e ao editar", () => {
    abrirRepublica();
    abrirItens();
    abrirFicha();
    naLista("🧊 Geladeira");
    expect(document.querySelector(".item-falta")).toBeNull();
    expect(screen.getByText(/A conta de luz ainda não está ativada/)).toBeTruthy();
    expect(screen.queryByText("desligada em Faturas")).toBeNull();
    fireEvent.change(screen.getByLabelText(/Consumo no mês \(luz\)/), { target: { value: "30" } });
    confirmarItem();
    fireEvent.click(document.querySelector(".pasta .linha-despesa"));
    expect(dadosDoItem()["Consumo no mês (luz)"]).toBe("30 kWh");
    noMenuDoItem("Editar");
    expect(screen.getByText(/A conta de luz ainda não está ativada/)).toBeTruthy();
    expect(screen.getByLabelText(/Consumo no mês \(luz\)/).value).toBe("30");
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    // Num aparelho de contas livres, as desativadas também se escolhem.
    abrirFicha();
    naLista("🧺 Máquina de lavar");
    const agua = () => fichaDoItem().getByRole("checkbox", { name: "Água" });
    expect(agua().getAttribute("aria-checked")).toBe("true");
    fireEvent.click(agua());
    expect(agua().getAttribute("aria-checked")).toBe("false");
    expect(fichaDoItem().queryByLabelText(/água/)).toBeNull();
  });

  it("os três pontos de um item: Editar como numa despesa, Duplicar e Excluir", () => {
    const confirmar = window.confirm;
    abrirRepublica();
    abrirItens();
    abrirFicha();
    naLista("🧊 Geladeira");
    fireEvent.change(screen.getByLabelText(/Consumo no mês \(luz\)/), { target: { value: "30" } });
    confirmarItem();
    fireEvent.click(document.querySelector(".pasta .linha-despesa"));
    fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
    expect(screen.getAllByRole("menuitem").map((b) => b.textContent.trim())).toEqual(["Editar", "Duplicar", "Excluir"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Editar" }));

    // Só vale ao salvar, e a edição fica no item com o antes e o depois.
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Editar item › Geladeira");
    clicar("Salvar edição");
    expect(screen.getByText("Nada mudou.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Geladeira nova" } });
    fireEvent.click(screen.getByRole("button", { name: "por hora" }));
    fireEvent.change(screen.getByLabelText(/Gasto por hora \(luz\)/), { target: { value: "0,1" } });
    clicar("Salvar edição");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Item › Geladeira nova");
    expect(dadosDoItem()["Gasto por hora (luz)"]).toBe("0,1 kWh/h");
    abrirEdicaoNoHistorico();
    const mudou = [...document.querySelectorAll(".mudanca")].map((m) => m.textContent);
    expect(mudou).toContain("Unidade de consumototal do mês→por hora");
    clicar("Ver o item editado");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Item › Geladeira nova");

    noMenuDoItem("Duplicar");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Item › Geladeira nova (cópia)");
    window.confirm = () => true;
    try {
      noMenuDoItem("Excluir");
    } finally {
      window.confirm = confirmar;
    }
    expect(screen.getByText("Item excluído.")).toBeTruthy();
    // Excluído, volta de onde se veio (o Histórico); em Itens, ficou só o original.
    voltarAoPainel();
    abrirItens();
    expect([...document.querySelectorAll(".pasta .linha-despesa strong")].map((l) => l.textContent)).toEqual(["🧊Geladeira nova"]);
  });

  it("na lista de itens, cada um tem os atalhos do lápis, de duplicar e da lixeira", () => {
    const confirmar = window.confirm;
    const nomes = () => [...document.querySelectorAll(".pasta .linha-despesa strong")].map((l) => l.textContent);
    const atalho = (nome) => fireEvent.click(screen.getByRole("button", { name: nome }));
    abrirRepublica();
    abrirItens();
    abrirFicha();
    naLista("🧊 Geladeira");
    confirmarItem();
    expect([...document.querySelectorAll(".linha-do-item__atalho")].map((b) => b.getAttribute("aria-label"))).toEqual([
      "Editar Geladeira",
      "Duplicar Geladeira",
      "Excluir Geladeira",
    ]);
    // O lápis vai direto à edição; salvar volta à lista.
    atalho("Editar Geladeira");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Editar item › Geladeira");
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Frigobar" } });
    clicar("Salvar edição");
    expect(nomes()).toEqual(["🧊Frigobar"]);
    atalho("Duplicar Frigobar");
    expect(nomes()).toEqual(["🧊Frigobar", "🧊Frigobar (cópia)"]);
    try {
      window.confirm = () => false;
      atalho("Excluir Frigobar");
      expect(nomes()).toHaveLength(2);
      window.confirm = () => true;
      atalho("Excluir Frigobar");
    } finally {
      window.confirm = confirmar;
    }
    expect(nomes()).toEqual(["🧊Frigobar (cópia)"]);
  });

  it("Lançar registro sem aparelhos leva para Itens", () => {
    abrirRepublica();
    operar("Lançar", "Registro");
    clicar("Adicionar item");
    expect(fichaDoItem().getByLabelText("Nome")).toBeTruthy();
  });
});

describe("o painel do conjunto", () => {
  it("o quadro de fixados tem o alfinete; o lembrete de hoje entra como post-it e leva a ele", () => {
    criar("Evento");
    const vazio = document.querySelector(".quadro-do-dia");
    expect(vazio.textContent).toBe("");
    fireEvent.click(within(vazio).getByRole("button", { name: "Fixar um lembrete" }));
    fireEvent.click(screen.getByRole("radio", { name: "Nota" }));
    fireEvent.change(screen.getByLabelText("Texto da nota"), {
      target: { value: "Comprar carvão" },
    });
    fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
    voltarAoPainel();
    const quadro = document.querySelector(".quadro-do-dia");
    expect(within(quadro).getByText("Comprar carvão")).toBeTruthy();
    fireEvent.click(within(quadro).getByText("Comprar carvão"));
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Lembrete › Nota");
  });

  it("só o lembrete fixado vai ao quadro; o '…' aparece passando de oito bilhetes", () => {
    criar("Evento");
    const lancarNota = (texto, fixar) => {
      operar("Lançar", "Lembrete");
      fireEvent.click(screen.getByRole("radio", { name: "Nota" }));
      fireEvent.change(screen.getByLabelText("Texto da nota"), {
        target: { value: texto },
      });
      const marca = screen.getByRole("checkbox", { name: "Fixar no quadro" });
      if ((marca.getAttribute("aria-checked") === "true") !== fixar) fireEvent.click(marca);
      fireEvent.click(document.querySelector(".folha--lancamento .rodape-fixo .botao--largo"));
      voltarAoPainel();
    };
    lancarNota("Só notificação", false);
    const quadro = () => document.querySelector(".quadro-do-dia");
    expect(within(quadro()).queryByText("Só notificação")).toBeNull();
    // Bilhetes cheios: 50 letras cada.
    const cheio = (n) => `Fixado ${n} `.padEnd(50, "x");
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) lancarNota(cheio(n), true);
    // Oito bilhetes cabem: sem o "…".
    expect(quadro().querySelectorAll(".post-it")).toHaveLength(8);
    expect(within(quadro()).queryByRole("button", { name: "Ver todos fixados" })).toBeNull();
    lancarNota(cheio(9), true);
    expect(quadro().querySelectorAll(".post-it")).toHaveLength(8);
    // O post-it do quadro: o título e o nome de quem lançou, nada mais.
    expect([...quadro().querySelector(".post-it").children].map((el) => el.className)).toEqual(["post-it__titulo", "post-it__autor"]);
    // O alfinete e o "…" ficam lado a lado, embaixo dos bilhetes.
    expect(quadro().lastElementChild.className).toBe("quadro-do-dia__botoes");
    expect([...quadro().querySelectorAll(".quadro-do-dia__botoes button")].map((b) => b.getAttribute("aria-label"))).toEqual([
      "Fixar um lembrete",
      "Ver todos fixados",
    ]);
    fireEvent.click(within(quadro()).getByRole("button", { name: "Ver todos fixados" }));
    expect(quadro().querySelectorAll(".post-it")).toHaveLength(9);
  });

  it("o painel não tem Recente: depois das teclas, o título Lembretes e o quadro", () => {
    criar("Evento");
    lancarAvulsa("30");
    voltarAoPainel();
    expect(document.querySelector(".recente")).toBeNull();
    expect(screen.queryByText("Recente")).toBeNull();
    const titulo = [...document.querySelectorAll(".titulo-secao__texto")].find((h) => h.textContent === "Lembretes");
    expect(titulo).toBeTruthy();
    // A ordem do painel: saldos, teclas, o título Lembretes e o quadro.
    const ordem = [document.querySelector(".aneis"), document.querySelector(".calculadora-do-conjunto"), titulo, document.querySelector(".quadro-do-dia")];
    for (let i = 1; i < ordem.length; i++) {
      expect(ordem[i - 1].compareDocumentPosition(ordem[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // O Histórico fica nos três pontos do topo.
    noMenu("Histórico");
    expect(document.querySelector(".historico-do-conjunto")).toBeTruthy();
  });

  it("o lápis do período só aparece para o administrador", () => {
    abrirRepublica();
    expect(screen.getByRole("button", { name: "Configurar período" })).toBeTruthy();
    // Outra pessoa vira admin também: os dois são.
    clicar("Pessoas");
    clicar("Convidado");
    fireEvent.change(screen.getByPlaceholderText("Nome do convidado"), { target: { value: "Bia" } });
    clicar("Adicionar");
    fireEvent.click(screen.getByRole("button", { name: "Opções de Bia" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Tornar admin" }));
    expect(document.querySelectorAll(".selo-admin").length).toBe(2);
    clicar("Painel");
    expect(screen.getByRole("button", { name: "Configurar período" })).toBeTruthy();
    // Deixando de ser admin, o lápis some, no painel e no Financeiro.
    clicar("Pessoas");
    fireEvent.click(document.querySelector('.linha-membro [aria-label^="Opções de"]'));
    fireEvent.click(screen.getByRole("menuitem", { name: "Remover admin" }));
    // A única que resta não deixa de ser.
    fireEvent.click(screen.getByRole("button", { name: "Opções de Bia" }));
    expect(screen.queryByRole("menuitem", { name: /admin/ })).toBeNull();
    clicar("Painel");
    expect(document.querySelector(".titulo-do-periodo__texto")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Configurar período" })).toBeNull();
    clicar("Financeiro");
    expect(screen.queryByRole("button", { name: "Configurar período" })).toBeNull();
  });

  it("os três pontos compartilham o conjunto por link ou QR Code", async () => {
    abrirRepublica();
    noMenu("Compartilhar");
    expect(screen.getByRole("dialog", { name: "Compartilhar conjunto" })).toBeTruthy();
    await waitFor(() => expect(document.querySelector(".link-gerado__texto").textContent).toMatch(/#conjunto=z/));
    fireEvent.click(screen.getByRole("tab", { name: "QR Code" }));
    expect(document.querySelector("svg.qr")).toBeTruthy();
  });

  it("um link de conjunto abre a cópia que veio nele", async () => {
    abrirRepublica();
    noMenu("Compartilhar");
    await waitFor(() => expect(document.querySelector(".link-gerado__texto").textContent).toMatch(/#conjunto=z/));
    const link = document.querySelector(".link-gerado__texto").textContent;
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();

    window.history.replaceState(null, "", link.slice(link.indexOf("#")));
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Conjunto aberto pelo link/)).toBeTruthy());
    expect(window.location.hash).toBe("");
    expect(screen.getByRole("button", { name: "Configurar conjunto" })).toBeTruthy();
  });
});

describe("Início: Hoje mostra os atrasos", () => {
  it("Despesas leva o ponto dos atrasos e a conta vencida sem pagamento aparece nela", () => {
    abrirRepublica();
    const [ficha] = JSON.parse(window.localStorage.getItem("ceder:conjuntos")).conjuntos;
    cleanup();
    const chave = `ceder:conjunto:${ficha.id}`;
    const salvo = JSON.parse(window.localStorage.getItem(chave));
    const estado = salvo.estado ?? salvo;
    const luz = estado.ciclos.find((c) => c.id === "luz");
    luz.ativa = true;
    luz.vencimento = "2020-01-10";
    luz.pagoPor = null;
    window.localStorage.setItem(chave, JSON.stringify(salvo));

    render(<App />);
    const abas = [...document.querySelectorAll(".pasta--hoje .pasta__aba")].map((el) => el.textContent);
    expect(abas).toEqual(["Tudo", "Despesas", "Registros", "Lembretes"]);
    expect(screen.getByLabelText("1 atrasada")).toBeTruthy();
    // Com algo dentro, Despesas fica vermelha; Registros e Lembretes, vazias, ficam como sempre.
    const aba = (nome) => screen.getByRole("tab", { name: nome });
    expect(aba(/Despesas/).classList.contains("pasta__aba--vermelho")).toBe(true);
    expect(aba("Registros").className).not.toMatch(/pasta__aba--azul/);
    expect(aba("Lembretes").className).not.toMatch(/pasta__aba--amarelo/);
    fireEvent.click(aba(/Despesas/));
    // Escolhida, fica branca (sem a cor).
    expect(aba(/Despesas/).classList.contains("pasta__aba--vermelho")).toBe(false);
    expect(screen.getAllByText(/atrasada/).length).toBeGreaterThan(0);
    expect(screen.getByText(/venceu 10\/01/)).toBeTruthy();
  });
});

describe("antes do período e equipamentos", () => {
  /** Mexe no conjunto salvo e abre o app de novo, já nele. */
  const mexerNoSalvo = (mudar) => {
    const [ficha] = JSON.parse(window.localStorage.getItem("ceder:conjuntos")).conjuntos;
    cleanup();
    const chave = `ceder:conjunto:${ficha.id}`;
    const salvo = JSON.parse(window.localStorage.getItem(chave));
    mudar(salvo.estado ?? salvo);
    window.localStorage.setItem(chave, JSON.stringify(salvo));
    render(<App />);
    fireEvent.click(screen.getAllByText("Conjuntos")[0]);
    fireEvent.click(screen.getAllByText(ficha.nome)[0]);
  };

  it("a despesa em aberto de antes do período ganha a escolha de entrar na conta", () => {
    render(<App />);
    comecarACriar();
    clicar("Temporada");
    clicar("Continuar");
    confirmarCriacao();
    mexerNoSalvo((e) => {
      const de = e.corte.de;
      const antes = new Date(`${de}T12:00:00Z`);
      antes.setUTCDate(antes.getUTCDate() - 5);
      e.itens.push({
        id: "sinal",
        nome: "Sinal da casa",
        especie: "reais",
        valor: "300",
        rateio: "igual",
        participantes: e.moradores.map((m) => m.id),
        data: antes.toISOString().slice(0, 10),
        pagoPor: null,
      });
    });

    const total = () => document.querySelector(".valor-anel").textContent;
    expect(total()).toBe("R$ 300,00");
    // Fica na revisão das despesas do Acertar conjunto.
    fecharContas();
    irPara("Despesas");
    const escolha = screen.getByRole("combobox", {
      name: "Sinal da casa entra na conta?",
    });
    expect(escolha.value).toBe("sim");
    fireEvent.change(escolha, { target: { value: "nao" } });
    expect(screen.getByRole("combobox", { name: "Sinal da casa entra na conta?" }).value).toBe("nao");
    voltarAoPainel();
    expect(total()).toBe("R$ 0,00");
  });

  it("na Multi, Itens cadastra embarcação e equipamento; na moradia, não", () => {
    criar("Multi");
    abrirItens();
    abrirFicha();
    fireEvent.click(fichaDoItem().getByRole("radio", { name: "Avulso" }));
    naLista("🚤 Embarcação");
    // Cada unidade marcada ganha a sua caixa de valor, como a de uma despesa.
    fireEvent.change(fichaDoItem().getByRole("textbox", { name: "Cada hora custa" }), { target: { value: "180" } });
    fireEvent.click(fichaDoItem().getByRole("checkbox", { name: "por dia" }));
    fireEvent.change(fichaDoItem().getByRole("textbox", { name: "Cada dia custa" }), { target: { value: "900" } });
    confirmarItem();
    abrirFicha();
    naLista("❄️ Ar-condicionado");
    confirmarItem();
    // No rol, os dois tipos juntos em ordem alfabética, cada um com a sua etiqueta.
    const rol = [...document.querySelectorAll(".pasta .linha-despesa")];
    expect(rol.map((l) => l.textContent)).toEqual(["❄️Ar-condicionadocíclico por hora · luz · incompleto", "🚤Embarcaçãoavulso R$ 900,00 por dia · R$ 180,00 por hora"]);
    // As abas separam os dois tipos, e o texto explica a diferença.
    expect(document.querySelector(".texto-apoio").textContent).toMatch(/Cíclico.*Avulso/);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Todos", "Avulsos", "Cíclicos"]);
    const naAba = (nome) => {
      fireEvent.click(screen.getByRole("tab", { name: nome }));
      return [...document.querySelectorAll(".pasta .linha-despesa strong")].map((l) => l.textContent);
    };
    expect(naAba("Cíclicos")).toEqual(["❄️Ar-condicionado"]);
    expect(naAba("Avulsos")).toEqual(["🚤Embarcação"]);
    fireEvent.click(document.querySelector(".pasta .linha-despesa"));
    expect(dadosDoItem()["Cada hora custa"]).toBe("R$ 180,00");
    noMenuDoItem("Editar");
    expect(screen.getByText("Cada dia custa")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "por hora" }));
    expect(screen.queryByText("Cada hora custa")).toBeNull();
    // O item é só a caracterização: quem pagou, como divide e quem paga ficam em Lançar registros.
    for (const secao of ["Quem paga", "Como divide"]) expect(screen.queryByText(secao)).toBeNull();
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();

    abrirRepublica();
    abrirItens();
    expect(screen.queryByRole("tab", { name: "Avulsos" })).toBeNull();
    abrirFicha();
    expect(fichaDoItem().queryByRole("radio", { name: "Avulso" })).toBeNull();
    fireEvent.click(fichaDoItem().getByRole("combobox", { name: "Tipo" }));
    expect(fichaDoItem().queryByRole("option", { name: /Embarcação/ })).toBeNull();
  });
});

describe("a moeda do conjunto", () => {
  it("um conjunto em dólar escreve tudo em US$, e o Início soma por moeda", () => {
    render(<App />);
    comecarACriar();
    clicar("Evento");
    clicar("Continuar");
    fireEvent.change(screen.getByRole("combobox", { name: "Moeda do conjunto" }), { target: { value: "USD" } });
    confirmarCriacao();
    pularPrimeirosPassos();
    expect(document.querySelector(".valor-anel").textContent).toBe("US$ 0,00");

    lancarAvulsa("90");
    expect(screen.getAllByText(/US\$/).length).toBeGreaterThan(0);
    // A tecla "valor" do Como divide também escreve na moeda do conjunto.
    expect(screen.getByRole("radio", { name: "valor" }).textContent).toContain("US$");
    voltarAoPainel();
    expect(document.querySelector(".valor-anel").textContent).toBe("US$ 90,00");
    configurar();
    expect(document.querySelector('[aria-label="Moeda do conjunto"]').textContent).toBe("🇺🇸 Dólar americano (US$)");

    // No Início, o saldo é de uma moeda por vez.
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    sairParaOInicio();
    const seletor = screen.getByRole("combobox", { name: "Moeda do saldo" });
    expect([...seletor.options].map((o) => o.value)).toEqual(["USD"]);
  });
});

describe("o cabeçalho das telas do conjunto", () => {
  const subtitulo = () => document.querySelector(".cabecalho-conjunto h2").textContent;

  it("é o nome do conjunto e 'Seção › Subseção', e a subseção segue a aba", () => {
    abrirRepublica();
    const nome = document.querySelector(".cabecalho-conjunto h1").textContent;
    // No modal de lançar, o título é o da folha: o cabeçalho do conjunto não entra nele.
    clicar("Lançar despesas");
    expect(screen.getByRole("dialog", { name: "Lançar despesa" }).querySelector(".cabecalho-conjunto")).toBeNull();
    voltarAoPainel();
    clicar("Ver despesas");
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe(nome);
    expect(subtitulo()).toMatch(/^Consultar › Despesas/);
  });
});

describe("o lembrete: pessoas marcadas e data agendada", () => {
  it("lançado sem data, entra na agenda e nas notificações do dia do lançamento", () => {
    criar("Evento");
    abaDoPainel("Lembretes");
    clicar("Lançar lembretes");
    fireEvent.click(screen.getByRole("radio", { name: "Nota" }));
    expect(screen.getByRole("dialog", { name: "Lançar lembrete" })).toBeTruthy();
    expect(screen.getByText("Marcar pessoas (opcional)")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Texto da nota"), {
      target: { value: "Comprar gelo" },
    });
    fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
    voltarAoPainel();
    sairParaOInicio();
    fireEvent.click(screen.getAllByRole("button", { name: "Notificações" })[0]);
    expect(screen.getByText("Comprar gelo")).toBeTruthy();
  });
});

describe("a aba Conjuntos", () => {
  const irAConjuntos = () => fireEvent.click(screen.getAllByText("Conjuntos")[0]);

  it("saldo em dia é um traço, sem o 'a pagar' / 'a receber' embaixo", () => {
    abrirRepublica();
    sairParaOInicio();
    irAConjuntos();
    const valor = document.querySelector(".linha-conjunto__valor");
    expect(valor.querySelector("strong").textContent).toBe("—");
    expect(valor.textContent).not.toMatch(/a pagar|a receber|em dia/);
  });

  it("o quadrado preto conta o que mudou desde a última vez que a pessoa abriu o conjunto", () => {
    abrirRepublica();
    cleanup();
    // Como se a pessoa tivesse aberto o conjunto antes de ele ser criado: a criação é novidade.
    const indice = JSON.parse(window.localStorage.getItem("ceder:conjuntos"));
    indice.atual = null;
    indice.conjuntos[0].vistoEm = "2000-01-01T00:00:00.000Z";
    window.localStorage.setItem("ceder:conjuntos", JSON.stringify(indice));

    render(<App />);
    irAConjuntos();
    expect(document.querySelector(".contador-novidades").textContent).toBe("1");
    fireEvent.click(document.querySelector(".linha-conjunto"));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    if (!document.querySelector(".linha-conjunto")) irAConjuntos();
    expect(document.querySelector(".contador-novidades")).toBeNull();
  });

  it("a barra Buscar leva à Busca, com todos os conjuntos até começar a escrever", () => {
    abrirRepublica();
    sairParaOInicio();
    irAConjuntos();
    const nome = document.querySelector(".linha-conjunto strong").textContent;
    fireEvent.click(screen.getByRole("button", { name: "Buscar conjunto" }));
    expect(screen.getByRole("tab", { name: "Conjuntos" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText(nome, { selector: ".linha-achado strong" })).toBeTruthy();
    const campoDaBusca = screen.getByPlaceholderText("Buscar em todos os conjuntos");
    fireEvent.change(campoDaBusca, { target: { value: "zzz" } });
    expect(screen.getByText("Nada encontrado aqui.")).toBeTruthy();
    fireEvent.change(campoDaBusca, { target: { value: nome.slice(0, 4) } });
    expect(screen.getByText(nome, { selector: ".linha-achado strong" })).toBeTruthy();
  });
});

describe("a busca geral do Início", () => {
  it("acha conjuntos, despesas, itens, lembretes e pessoas, e abre o conjunto", () => {
    abrirRepublica();
    lancarAvulsa("33", "Pão de queijo");
    voltarAoPainel();
    sairParaOInicio();

    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    const abas = [...document.querySelectorAll(".pasta__aba")].map((el) => el.textContent);
    expect(abas).toEqual(["Conjuntos", "Despesas", "Itens", "Lembretes", "Pessoas"]);
    fireEvent.change(screen.getByPlaceholderText("Buscar em todos os conjuntos"), { target: { value: "queijo" } });
    fireEvent.click(screen.getByRole("tab", { name: /Despesas/ }));
    expect(screen.getByText("Pão de queijo")).toBeTruthy();
    fireEvent.click(screen.getByText("Pão de queijo"));
    // Fora de "Ver", tocar num lançamento mostra só ele (a despesa abre na Divisão; Dados tem quem lançou).
    expect(screen.getByRole("heading", { name: noCabecalho("Pão de queijo") })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    expect(screen.getByText("Lançado em")).toBeTruthy();
  });
});

describe("a barra de baixo do conjunto", () => {
  const barraDoConjunto = () => document.querySelector(".menu-do-conjunto");

  it("o menu de cima tem Painel, Financeiro, Agenda e Pessoas; embaixo, nenhuma barra", () => {
    abrirRepublica();
    const secoes = [...barraDoConjunto().querySelectorAll(".menu-do-conjunto__secao")].map((b) => b.textContent);
    expect(secoes).toEqual(["Painel", "Financeiro", "Agenda", "Pessoas"]);
    expect(document.querySelector(".barra-inferior")).toBeNull();

    const nome = document.querySelector(".cabecalho-conjunto h1").textContent;
    // Agenda, Financeiro e Pessoas: o mesmo topo do painel e o menu com a seção marcada, sem barra embaixo.
    for (const secao of ["Pessoas", "Financeiro", "Agenda"]) {
      fireEvent.click(within(barraDoConjunto()).getByText(secao));
      expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe(nome);
      expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe(secao);
      expect(document.querySelector(".barra-inferior")).toBeNull();
    }

    fireEvent.click(within(barraDoConjunto()).getByText("Pessoas"));
    expect(screen.getByText("Adicionar pessoa")).toBeTruthy();
    fireEvent.click(within(barraDoConjunto()).getByText("Painel"));
    expect(document.querySelector(".aneis")).toBeTruthy();
    fireEvent.click(within(barraDoConjunto()).getByText("Agenda"));
    expect(screen.getByText("Mostrar legenda")).toBeTruthy();
    // A seta do topo sai do conjunto e cai em Conjuntos, de uma seção ou do painel.
    for (const secao of ["Agenda", "Painel"]) {
      fireEvent.click(within(barraDoConjunto()).getByText(secao));
      fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
      expect(document.querySelector(".barra-inferior")).not.toBeNull();
      expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Conjuntos");
      fireEvent.click(document.querySelector(".linha-conjunto"));
    }
  });

  it("Lançar despesas e Ver despesas não têm barra nenhuma", () => {
    abrirRepublica();
    for (const linha of ["Lançar despesas", "Ver despesas"]) {
      clicar(linha);
      expect(document.querySelector(".barra-inferior")).toBeNull();
      voltarAoPainel();
    }
  });

  it("o evento tem agenda para as despesas e os lembretes, sem marcar dias", () => {
    criar("Evento");
    lancarAvulsa("30", "Carvão");
    voltarAoPainel();
    fireEvent.click(within(barraDoConjunto()).getByText("Agenda"));
    expect(screen.queryByText(/Evento não conta dias/)).toBeNull();
    expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe("Agenda");
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    expect([...document.querySelectorAll(".linha-do-dia")].some((b) => b.textContent.includes("Carvão"))).toBe(true);
    // Sem faturas, não há Registro entre os botões.
    expect(within(screen.getByRole("group", { name: "Lançar neste dia" })).getAllByRole("button").map((b) => b.textContent)).toEqual(["Despesa", "Lembrete"]);
    expect(screen.queryByText(/^Quem /)).toBeNull();
    // Sem presença: nada de dias fora ou estadia; e, sem faturas, a legenda não tem registro.
    expect(screen.queryByText(/Marcar faltas|Marcar estadia/)).toBeNull();
    clicar("Mostrar legenda");
    expect(within(document.querySelector(".legenda-agenda")).queryByText("Registro")).toBeNull();
  });

  it("o Registro do + fica desativado enquanto nenhum conjunto tem item", () => {
    abrirRepublica();
    sairParaOInicio();
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
    const registro = screen.getByText("Registro").closest("button");
    expect(registro.disabled).toBe(true);
    expect(registro.textContent).toMatch(/precisam de um item/);
  });
});

describe("um lançamento sozinho: quem lançou, quando, editar e duplicar", () => {
  it("o Histórico do painel abre a despesa sozinha, com quem lançou e quando", () => {
    abrirRepublica();
    lancarAvulsa("45", "Padaria");
    voltarAoPainel();
    noMenu("Histórico");
    fireEvent.click([...document.querySelectorAll(".historico-do-conjunto .faixa-aviso")].find((b) => /Padaria/.test(b.textContent)));
    expect(screen.getByRole("heading", { name: noCabecalho("Padaria") })).toBeTruthy();
    // A despesa abre na Divisão; quem lançou e quando ficam em Dados.
    expect(screen.getByRole("button", { name: "Divisão" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    expect(screen.getByText("Lançado por")).toBeTruthy();
    expect(screen.getByText("Lançado em")).toBeTruthy();
    expect(acaoDoLancamento("Duplicar")).toBeTruthy();
  });

  it("a despesa tem a divisão do custo; as transferências só depois que alguém pagou", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      e.moradores.push({
        ...e.moradores[0],
        id: "m-bia",
        nome: "Bia",
        convidado: false,
      });
      const [eu] = e.moradores;
      eu.nome = "Ana";
      e.voce = eu.id;
      const gas = e.itens.find((i) => i.nome === "Botijão");
      gas.participantes = e.moradores.map((m) => m.id);
      gas.rateio = "igual";
      gas.pagoPor = null;
    });
    const abrirGas = () => {
      clicar("Ver despesas");
      fireEvent.change(screen.getByPlaceholderText(/^Buscar/), {
        target: { value: "Botijão" },
      });
      fireEvent.click(document.querySelector(".linha-despesa"));
      clicar("Abrir");
    };
    abrirGas();
    // Abaixo do valor: marcar como paga por mim, o aviso de que ninguém pagou e a minha parte.
    expect(document.querySelector(".valor-do-lancamento").textContent).toBe("R$ 80,00");
    const marca = screen.getByRole("checkbox", {
      name: "Marcar como paga por mim",
    });
    expect(marca.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText(/Ninguém assumiu o pagamento do total da despesa/)).toBeTruthy();
    // Não há mais o box "Minha parte": a despesa abre na Divisão, com a sua parte no topo, destacada.
    expect(document.querySelector(".minha-parte")).toBeNull();
    const primeira = document.querySelector(".lista-da-divisao__linha");
    expect(primeira.className).toMatch(/--eu/);
    expect(primeira.textContent).toContain("(você)");
    expect(primeira.textContent).toContain("R$ 40,00");
    // O toggle: Dados (a ficha), Divisão e Transferências (só com a despesa paga).
    const toggle = screen.getByRole("group", { name: "O que ver da despesa" });
    expect(
      within(toggle)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["Dados", "Divisão", "Transferências"]);
    expect(within(toggle).getByRole("button", { name: "Transferências" }).disabled).toBe(true);
    {
      const dados = screen.queryByRole("button", { name: "Dados" });
      if (dados) fireEvent.click(dados);
    }
    expect(screen.getByText("Lançado por")).toBeTruthy();
    fireEvent.click(within(toggle).getByRole("button", { name: "Divisão" }));
    const divisao = screen.getByRole("region", { name: "Divisão do custo" });
    expect(within(divisao).getByText("Ana (você)")).toBeTruthy();
    expect(within(divisao).getByText("Bia")).toBeTruthy();
    expect(within(divisao).getAllByText("R$ 40,00")).toHaveLength(2);
    expect(divisao.querySelectorAll(".avatar")).toHaveLength(2);

    // Marcar como paga por mim: as transferências se abrem; Bia paga a parte dela para mim.
    fireEvent.click(marca);
    expect(screen.getByRole("checkbox", { name: "Marcar como paga por mim" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.queryByText(/Ninguém assumiu/)).toBeNull();
    const transf = within(screen.getByRole("group", { name: "O que ver da despesa" })).getByRole("button", { name: "Transferências" });
    expect(transf.disabled).toBe(false);
    fireEvent.click(transf);
    const transferencias = screen.getByRole("region", {
      name: "Transferências",
    });
    expect(transferencias.textContent).toContain("Bia paga R$ 40,00 para você");
    expect(transferencias.querySelectorAll(".avatar")).toHaveLength(2);
    // Notificar chega em quem está nas transferências pendentes.
    fireEvent.click(acaoDoLancamento("Notificar"));
    expect(screen.getByText("Notificação enviada para Bia.")).toBeTruthy();
    // Dentro dos 5 segundos, desmarcar desfaz: ninguém pagou de novo.
    fireEvent.click(screen.getByRole("checkbox", { name: "Marcar como paga por mim" }));
    expect(screen.getByText(/Ninguém assumiu/)).toBeTruthy();
  });

  it("a divisão que não fecha abre Quem cede; escolhida a pessoa, lança e volta ao formulário com o aviso", () => {
    abrirRepublica();
    mexer((e) => {
      e.moradores.push(
        { ...e.moradores[0], id: "m-bia", nome: "Bia", convidado: false },
        { ...e.moradores[0], id: "m-caio", nome: "Caio", convidado: false },
      );
      e.moradores[0].nome = "Ana";
      e.voce = e.moradores[0].id;
    });
    clicar("Lançar despesas");
    clicar("Lançar manualmente");
    fireEvent.change(campo("Nome"), { target: { value: "Mercado" } });
    fireEvent.change(campo("Valor"), { target: { value: "100" } });
    fireEvent.click(document.querySelector(".folha--lancamento .rodape-fixo .botao--largo"));
    // 100 entre 3 não fecha: antes de lançar, Quem cede.
    const modal = screen.getByRole("dialog", { name: "Quem cede" });
    expect(modal.textContent).toMatch(/falta 1 centavo/);
    expect(screen.queryByText(/Sucesso\./)).toBeNull();
    fireEvent.click(within(modal).getByRole("button", { name: "Bia cede" }));
    expect(screen.queryByRole("dialog", { name: "Quem cede" })).toBeNull();
    // De volta ao formulário, com o aviso de lançado.
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    expect(screen.getByText(/Sucesso\./)).toBeTruthy();
    clicar("Ver despesa");
    fireEvent.click(within(screen.getByRole("group", { name: "O que ver da despesa" })).getByRole("button", { name: "Divisão" }));
    const divisao = screen.getByRole("region", { name: "Divisão do custo" });
    const linhaDaBia = [...divisao.querySelectorAll(".lista-da-divisao__linha")].find((l) => l.textContent.includes("Bia"));
    expect(linhaDaBia.textContent).toContain("R$ 33,34");
    // Nos Dados, depois de "Como divide": Quem cede, com os centavos.
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    const rotulos = [...document.querySelectorAll(".ficha__rotulo")].map((el) => el.textContent);
    expect(rotulos.indexOf("Quem cede")).toBe(rotulos.indexOf("Como divide") + 1);
    expect(screen.getByText("Bia (1 centavo)")).toBeTruthy();
  });

  it("evento: concluir o acerto encerra o conjunto; encerrado, só se vê, e o administrador reativa", () => {
    criar("Evento");
    lancarAvulsa("90", "Carvão");
    voltarAoPainel();
    fecharContas();
    irPara("Fechar");
    acertarDeVez();
    continuar(document);
    expect(screen.getByRole("region", { name: "Exportar" })).toBeTruthy();
    continuar(document);
    // De volta ao painel, encerrado: sem Lançar, sem o alfinete, e o aviso.
    const aviso = screen.getByRole("status", { name: "Conjunto encerrado" });
    expect(aviso.textContent).toMatch(/^Evento encerrado em/);
    const calculadora = document.querySelector(".calculadora-do-conjunto");
    expect(within(calculadora).queryByRole("button", { name: "Lançar" })).toBeNull();
    expect(within(calculadora).getByRole("button", { name: "Consultar" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Fixar um lembrete" })).toBeNull();
    // No Acertar, não há mais o Conjunto para fechar.
    fireEvent.click(within(calculadora).getByRole("button", { name: "Acertar" }));
    expect(within(screen.getByRole("region", { name: "Acertar" })).queryByRole("button", { name: "Conjunto" })).toBeNull();
    voltarAoPainel();
    // Quem criou é o administrador: reativa.
    fireEvent.click(within(screen.getByRole("status", { name: "Conjunto encerrado" })).getByRole("button", { name: "Reativar" }));
    expect(screen.queryByRole("status", { name: "Conjunto encerrado" })).toBeNull();
    expect(within(document.querySelector(".calculadora-do-conjunto")).getByRole("button", { name: "Lançar" })).toBeTruthy();
  });

  it("Acertar › Despesas: o Financeiro, com Pagar (vermelho) e Receber (verde); ali se confirma", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      e.moradores.push({
        ...e.moradores[0],
        id: "m-bia",
        nome: "Bia",
        convidado: false,
      });
      e.moradores[0].nome = "Ana";
      e.voce = e.moradores[0].id;
      // Só o botijão, pago pela Bia e dividido por igual: Ana paga 40 à Bia.
      e.itens = e.itens
        .filter((i) => i.nome === "Botijão")
        .map((i) => ({
          ...i,
          participantes: e.moradores.map((m) => m.id),
          rateio: "igual",
          pagoPor: "m-bia",
        }));
      e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: false }));
    });
    operar("Acertar", "Despesas");
    // Acertar › Transferências: o modal com Pagar (vermelho) | Receber (verde).
    fireEvent.click(within(screen.getByRole("region", { name: "Acertar" })).getByRole("button", { name: "Transferências" }));
    const acertar = screen.getByRole("dialog", { name: "Transferências" });
    const toggle = within(acertar).getByRole("group", {
      name: "Pagar ou receber",
    });
    const pagar = within(toggle).getByRole("button", { name: /^Pagar/ });
    expect(pagar.getAttribute("aria-pressed")).toBe("true");
    expect(pagar.className).toMatch(/--pagar/);
    expect(within(toggle).getByRole("button", { name: /^Receber/ }).className).toMatch(/--receber/);
    const linha = within(acertar).getByRole("checkbox", { name: "Pagar Bia" });
    expect(linha.textContent).toContain("40,00");
    // Sem marcar nada, Pago e Notificar ficam desligados.
    expect(within(acertar).getByRole("button", { name: "Pago" }).disabled).toBe(true);
    fireEvent.click(linha);
    fireEvent.click(within(acertar).getByRole("button", { name: "Pago" }));
    expect(within(acertar).getByText(/confirmado/)).toBeTruthy();
    fireEvent.click(within(toggle).getByRole("button", { name: /^Receber/ }));
    expect(within(acertar).getByText("Você não tem nada a receber.")).toBeTruthy();
  });

  it("os painéis de saldo só têm os status; tocar cai nos Saldos do Financeiro, no Eu", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      e.voce = e.moradores[0].id;
    });
    const aneis = document.querySelector(".aneis");
    // Sem valores nas legendas: só pago, aberto, pagar e receber.
    expect([...aneis.querySelectorAll(".legenda-do-anel__item")].map((i) => i.textContent)).toEqual(["pago", "pendente", "pagar", "receber"]);
    fireEvent.click(screen.getByRole("button", { name: "Meu saldo" }));
    expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe("Financeiro");
    const saldos = screen.getByRole("region", { name: "Saldos" });
    // A pasta Eu | Conjunto, aberta no Eu.
    expect(within(saldos).getByRole("tab", { name: "Eu" }).getAttribute("aria-selected")).toBe("true");
    expect(saldos.textContent).toMatch(/Pagar/);
    expect(saldos.textContent).toMatch(/Receber/);
    fireEvent.click(within(saldos).getByRole("tab", { name: "Conjunto" }));
    expect(saldos.textContent).toMatch(/TotalR\$ 80,00/);
    expect(saldos.textContent).toMatch(/Pago/);
    // Sem as seções antigas.
    expect(screen.queryByText(/A parte de/)).toBeNull();
    expect(screen.queryByText(/Para onde/)).toBeNull();
  });

  it("Acerto rápido, do Início: o conjunto (Todas), Transferências | Despesas, o mais atrasado primeiro", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    lancarAvulsa("20", "Pão");
    voltarAoPainel();
    mexer((e) => {
      e.voce = e.moradores[0].id;
      e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: false }));
      for (const i of e.itens) i.pagoPor = null;
      e.itens.find((i) => i.nome === "Botijão").vencimento = "2026-11-25";
      e.itens.find((i) => i.nome === "Pão").vencimento = "2026-11-20";
    });
    sairParaOInicio();
    fireEvent.click(screen.getByText("Acertar").closest("button"));
    // O acerto rápido é uma tela (não um modal).
    expect(screen.queryByRole("dialog", { name: "Acerto rápido" })).toBeNull();
    const modal = document.querySelector(".tela--acerto-rapido");
    expect(modal.querySelector(".cabecalho-conjunto__titulo").textContent).toBe("Acerto rápido");
    // Sem conjunto escolhido, vale Todas.
    expect(within(modal).getByRole("combobox", { name: "Conjunto" }).getAttribute("placeholder")).toBe("Todas");
    const toggle = within(modal).getByRole("group", { name: "Transferências ou despesas" });
    expect(within(toggle).getByRole("button", { name: /^Transferências/ }).getAttribute("aria-pressed")).toBe("true");
    // Em Transferências, a pasta Pagar | Receber; nada pendente aqui.
    expect(within(modal).getByRole("tab", { name: /^Pagar/ }).getAttribute("aria-selected")).toBe("true");
    expect(within(modal).getByText("Nada a pagar.")).toBeTruthy();
    fireEvent.click(within(modal).getByRole("tab", { name: /^Receber/ }));
    expect(within(modal).getByText("Nada a receber.")).toBeTruthy();
    fireEvent.click(within(toggle).getByRole("button", { name: /^Despesas/ }));
    // A mais atrasada primeiro: o pão venceu antes do botijão.
    const nomes = () => within(modal).queryAllByRole("checkbox").map((c) => c.getAttribute("aria-label")).filter((n) => n !== null);
    expect(nomes().slice(0, 2)).toEqual(["Pão", "Botijão"]);
    expect(modal.textContent).toMatch(/dias de atraso/);
    fireEvent.click(within(modal).getByRole("checkbox", { name: "Pão" }));
    // Os botões ficam presos na base da tela, fora da caixa da lista.
    const rodape = document.querySelector(".rodape-fixo");
    expect(modal.contains(rodape)).toBe(false);
    expect(within(rodape).getByRole("button", { name: "Cancelar" })).toBeTruthy();
    fireEvent.click(within(rodape).getByRole("button", { name: "Pago" }));
    expect(within(modal).queryByRole("checkbox", { name: "Pão" })).toBeNull();
    expect(within(modal).getByRole("checkbox", { name: "Botijão" })).toBeTruthy();
  });

  it("Acertar › Despesas: as em aberto, com Selecionar todas, e Pago marca como pagas por você", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    lancarAvulsa("20", "Pão");
    voltarAoPainel();
    mexer((e) => {
      e.voce = e.moradores[0].id;
      for (const i of e.itens) i.pagoPor = null;
      e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: false }));
    });
    operar("Acertar", "Despesas");
    fireEvent.click(within(screen.getByRole("region", { name: "Acertar" })).getByRole("button", { name: "Despesas" }));
    const modal = screen.getByRole("dialog", { name: "Despesas" });
    expect(within(modal).getByRole("checkbox", { name: "Botijão" })).toBeTruthy();
    fireEvent.click(within(modal).getByRole("checkbox", { name: "Selecionar todas" }));
    expect(
      within(modal)
        .getAllByRole("checkbox")
        .every((c) => c.getAttribute("aria-checked") === "true"),
    ).toBe(true);
    fireEvent.click(within(modal).getByRole("button", { name: "Pago" }));
    expect(screen.queryByRole("dialog", { name: "Despesas" })).toBeNull();
    fireEvent.click(within(screen.getByRole("region", { name: "Acertar" })).getByRole("button", { name: "Despesas" }));
    expect(screen.getByText("Nenhuma despesa pendente.")).toBeTruthy();
  });

  it("acertar fecha o período hoje; o próximo começa amanhã e só o fim muda", () => {
    noDia(2026, 11, 28);
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      e.moradores[0].nome = "Ana";
      e.voce = e.moradores[0].id;
      e.itens = e.itens.filter((i) => i.nome === "Botijão");
      e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: false }));
    });
    fecharContas();
    // O cabeçalho: o nome do conjunto e "Acertar Mês/Ano".
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Acertar Novembro/2026");
    irPara("Fechar");
    acertarDeVez();
    // O acerto já valeu; o que se vê continua sendo o período que fechou.
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Acertar Novembro/2026");
    continuar(document);
    expect(document.querySelector(".rodape-fixo .botao:last-child").textContent).toBe("Concluir");
    continuar(document);
    // Cai no Financeiro, em Relatórios, com o do período fechado na lista.
    expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe("Financeiro");
    const periodos = screen.getByRole("region", { name: "Relatórios" });
    expect(within(periodos).getByText("fechado")).toBeTruthy();
    expect(within(periodos).getByText("vigente")).toBeTruthy();
    // Cada período: o Mês/Ano e "de DD/MM a DD/MM".
    expect(periodos.textContent).toMatch(/Novembro\/2026 · .+de 01\/11 a 28\/11/);
    // O início do novo período está travado.
    voltarAoPainel();
    operar("Acertar", "Período");
    expect(screen.getByRole("textbox", { name: "Primeiro dia do período" }).disabled).toBe(true);
    expect(screen.getByRole("textbox", { name: "Último dia do período" }).disabled).toBe(false);
    expect(screen.getByRole("textbox", { name: "Primeiro dia do período" }).value).toMatch(/^29\/11/);
    vi.useRealTimers();
  });

  it("marcada como paga, a caixa some depois de 5 segundos; mudar passa a ser pelo Editar", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      e.voce = e.moradores[0].id;
      e.itens.find((i) => i.nome === "Botijão").pagoPor = null;
    });
    clicar("Ver despesas");
    fireEvent.change(screen.getByPlaceholderText(/^Buscar/), {
      target: { value: "Botijão" },
    });
    fireEvent.click(document.querySelector(".linha-despesa"));
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole("checkbox", { name: "Marcar como paga por mim" }));
      act(() => vi.advanceTimersByTime(4000));
      expect(screen.getByRole("checkbox", { name: "Marcar como paga por mim" })).toBeTruthy();
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.queryByRole("checkbox", { name: "Marcar como paga por mim" })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
    expect(acaoDoLancamento("Editar")).toBeTruthy();
  });

  it("sem direito de editar não há lápis; duplicar faz um lançamento de quem duplicou", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      // O conjunto novo só tem "Você": entra a Bia, que lançou o gás e é admin.
      e.moradores.push({
        ...e.moradores[0],
        id: "m-bia",
        nome: "Bia",
        convidado: false,
      });
      const [eu, outro] = e.moradores;
      eu.nome = "Ana";
      e.voce = eu.id;
      e.admins = [outro.id];
      const gas = e.itens.find((i) => i.nome === "Botijão");
      gas.lancadoPor = outro.id;
      gas.lancadoEm = "2026-11-20T15:00:00.000Z";
    });
    clicar("Ver despesas");
    fireEvent.change(screen.getByPlaceholderText(/^Buscar/), {
      target: { value: "Botijão" },
    });
    fireEvent.click(document.querySelector(".linha-despesa"));
    clicar("Abrir");
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    expect(screen.getByText("Bia")).toBeTruthy();
    expect(acaoDoLancamento("Editar")).toBeNull();
    expect(screen.getByText(/pode editar/)).toBeTruthy();

    fireEvent.click(acaoDoLancamento("Duplicar"));
    // Quem lançou a cópia (na ficha, não na divisão do custo): a cópia também abre na Divisão.
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    const ficha = [...document.querySelectorAll(".ficha")].find((f) => !f.matches(".divisao-do-custo, .transferencias-da-despesa"));
    expect(within(ficha).getByText("Ana (você)")).toBeTruthy();
    expect(acaoDoLancamento("Editar")).toBeTruthy();
  });

  it("o Histórico abre o lembrete sozinho; duplicar a lista copia sem nada riscado", () => {
    abrirRepublica();
    abaDoPainel("Lembretes");
    clicar("Lançar lembretes");
    fireEvent.click(screen.getByRole("radio", { name: "Lista" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Nome da lista" }), {
      target: { value: "Viagem" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Novo item da lista" }), { target: { value: "Toalha" } });
    clicar("Lançar lista");
    voltarAoPainel();
    noMenu("Histórico");
    fireEvent.click([...document.querySelectorAll(".historico-do-conjunto .faixa-aviso")].find((b) => /Viagem/.test(b.textContent)));
    expect(screen.getByRole("heading", { name: noCabecalho("Viagem") })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Toalha" }));
    fireEvent.click(acaoDoLancamento("Duplicar"));
    expect(screen.getByText(/A cópia é um lançamento seu/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Toalha" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("Lançar registro com itens incompletos: sem nenhum completo leva a Itens; com um, os outros não se escolhem", () => {
    abrirRepublica();
    const porAparelho = (chave, nome, gasto) => (e) =>
      e.itens.push({ ...criarItem(modeloPorChave(chave), e.moradores.map((m) => m.id)), id: chave, nome, ...gasto });
    mexer(porAparelho("maquina", "Máquina de lavar"));
    operar("Lançar", "Registro");
    expect(screen.getByText(/Falta completar as informações de Máquina de lavar: o gasto de cada uso/)).toBeTruthy();
    const botao = screen.getByRole("button", { name: "Completar informações" });
    expect(botao.closest(".rodape-fixo")).toBeTruthy();
    fireEvent.click(botao);
    expect(screen.getByRole("heading", { name: noCabecalho("Itens") })).toBeTruthy();
    expect(document.querySelector(".pasta .linha-despesa").textContent).toContain("incompleto");

    // A conta de luz segue desativada: o item completo se registra assim mesmo.
    voltarAoPainel();
    mexer(porAparelho("ar", "Ar-condicionado", { porHoraPorCiclo: { luz: "1,2" } }));
    operar("Lançar", "Registro");
    const itemDoRegistro = () => screen.getByRole("combobox", { name: "Item ou aparelho" });
    expect(itemDoRegistro().value).toBe("Ar-condicionado");
    fireEvent.click(itemDoRegistro());
    const incompleto = screen.getByRole("option", { name: /Máquina de lavar/ });
    expect(incompleto.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(incompleto);
    expect(screen.getByText(/Máquina de lavar está incompleto: falta o gasto de cada uso/)).toBeTruthy();
    fireEvent.click(screen.getByRole("option", { name: "Ar-condicionado" }));
    expect(itemDoRegistro().value).toBe("Ar-condicionado");
    fireEvent.click(document.querySelector(".folha .rodape-fixo .botao--largo"));
    clicar("Ver registros");
    expect(document.querySelectorAll(".linha-registro")).toHaveLength(1);
  });

  it("o registro com 'Fixar lembrete' vira uma nota azul no quadro: a data, o item e quem lançou", () => {
    abrirRepublica();
    mexer((e) => {
      const maquina = {
        ...criarItem(
          modeloPorChave("maquina"),
          e.moradores.map((m) => m.id),
        ),
        id: "maquina",
        nome: "Máquina de lavar",
        porUsoPorCiclo: { luz: "0,5", agua: "0,1" },
      };
      e.itens.push(maquina);
      // A máquina tira da luz e da água: as duas contas ligadas.
      e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: true }));
    });
    operar("Lançar", "Registro");
    const modal = screen.getByRole("dialog", { name: "Lançar registro" });
    // Não há mais o vínculo com um lembrete existente: é "Fixar lembrete".
    expect(screen.queryByRole("combobox", { name: "Lembrete do registro" })).toBeNull();
    fireEvent.click(within(modal).getByRole("checkbox", { name: "Fixar lembrete" }));
    fireEvent.click(modal.querySelector(".rodape-fixo .botao--largo"));
    voltarAoPainel();
    const azul = document.querySelector(".quadro-do-dia .post-it--azul");
    expect(azul).toBeTruthy();
    expect(azul.querySelector(".post-it__titulo").textContent).toBe("Máquina de lavar");
    expect(azul.querySelector(".post-it__detalhe").textContent).toMatch(/^\d{2}\/\d{2}$/);
  });

  it("um registro de uso abre sozinho, edita ali mesmo e duplica com a data de hoje", () => {
    abrirRepublica();
    mexer((e) => {
      const hoje = new Date().toISOString().slice(0, 10);
      const maquina = {
        ...criarItem(
          modeloPorChave("maquina"),
          e.moradores.map((m) => m.id),
        ),
        id: "maquina",
        nome: "Máquina de lavar",
      };
      maquina.registrosDeUso = [
        {
          id: "uso-1",
          data: "2026-11-02",
          quantidade: 1,
          participantes: [e.moradores[0].id],
          lancadoPor: e.moradores[0].id,
          lancadoEm: `${hoje}T09:00:00.000Z`,
        },
      ];
      e.itens.push(maquina);
    });
    clicar("Ver despesas");
    fireEvent.click(screen.getByRole("tab", { name: "Registradas" }));
    fireEvent.click(document.querySelector(".linha-despesa"));
    clicar("Abrir");
    expect(screen.getByRole("heading", { name: noCabecalho("Máquina de lavar") })).toBeTruthy();
    expect(screen.getAllByText("Quem divide").length > 0).toBeTruthy();
    fireEvent.click(acaoDoLancamento("Editar"));
    expect(screen.getByRole("heading", { name: /Editar registro/ })).toBeTruthy();
    expect(screen.getByText("Apagar este registro")).toBeTruthy();
    fireEvent.change(campo("Quantas vezes"), { target: { value: "3" } });
    clicar("Salvar edição");
    expect(screen.getByText("3 lavagens")).toBeTruthy();
    fireEvent.click(acaoDoLancamento("Duplicar"));
    expect(screen.getByText(/A cópia é um lançamento seu/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: noCabecalho("Máquina de lavar") })).toBeTruthy();
  });

  it("Ver lembretes começa vazio e leva a Lançar lembretes", () => {
    abrirRepublica();
    abaDoPainel("Lembretes");
    clicar("Ver lembretes");
    expect(screen.getByText("Nenhum lembrete neste mês.")).toBeTruthy();
    expect(document.querySelector(".barra-inferior")).toBeNull();
  });

  it("na agenda, os lançamentos do dia abrem sozinhos", () => {
    abrirRepublica();
    lancarAvulsa("25", "Sorvete");
    voltarAoPainel();
    // Na agenda, o dia de hoje (onde a despesa foi lançada) abre com um toque.
    clicar("Agenda");
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    const linha = [...document.querySelectorAll(".linha-do-dia")].find((b) => b.textContent.includes("Sorvete"));
    expect(linha).toBeTruthy();
    fireEvent.click(linha);
    expect(screen.getByRole("heading", { name: noCabecalho("Sorvete") })).toBeTruthy();
  });
});

describe("editar é lançar: Editar despesa e a edição como lançamento", () => {
  it("Editar despesa tem o formulário de lançar; salvar lança uma edição com o antes e o depois", () => {
    abrirRepublica();
    lancarAvulsa("60", "Pizza");
    voltarAoPainel();
    abrirNoVer("Pizza");
    fireEvent.click(acaoDoLancamento("Editar"));

    expect(screen.getByRole("heading", { name: /Editar despesa/ })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Categoria" }).getAttribute("aria-haspopup")).toBe("listbox");
    expect(campo("Valor").value).toBe("60");
    expect(document.querySelector(".barra-inferior")).toBeNull();

    // Sem mudar nada, não lança nada.
    clicar("Salvar edição");
    expect(screen.getByText("Nada mudou.")).toBeTruthy();

    fireEvent.change(campo("Valor"), { target: { value: "75" } });
    clicar("Salvar edição");
    expect(screen.getByText("Sucesso. A edição foi lançada.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: noCabecalho("Pizza") })).toBeTruthy();
    expect(document.querySelector(".valor-do-lancamento").textContent).toBe("R$ 75,00");
    // A edição não aparece na página da despesa, só no Histórico.
    expect(screen.queryByText(/\d+ (edição|edições)$/)).toBeNull();
    expect(screen.queryByRole("region", { name: "Edições" })).toBeNull();

    // De lá, ela abre sozinha: o que mudou, quem editou e quando.
    abrirEdicaoNoHistorico();
    expect(screen.getByRole("heading", { name: noCabecalho("Edição de Pizza") })).toBeTruthy();
    expect(screen.getByText("R$ 60,00")).toBeTruthy();
    expect(screen.getByText("R$ 75,00")).toBeTruthy();
    expect(screen.getByText("Editado por")).toBeTruthy();
    expect(screen.getByText("Editado em")).toBeTruthy();
    expect(acaoDoLancamento("Editar")).toBeNull();
    expect(acaoDoLancamento("Duplicar")).toBeNull();
    clicar("Ver o lançamento editado");
    expect(screen.getByRole("heading", { name: noCabecalho("Pizza") })).toBeTruthy();
  });

  it("a categoria: as do conjunto em ordem, com emoji, e uma nova criada pela busca", () => {
    abrirRepublica();
    clicar("Lançar despesas");
    clicar("Lançar manualmente");
    fireEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
    const opcoes = within(screen.getByRole("listbox", { name: "Categoria" })).getAllByRole("option").map((o) => o.textContent);
    expect(opcoes.slice(0, 3)).toEqual(["💧 Água", "🚰 Água mineral", "🍽️ Alimentação"]);
    fireEvent.change(screen.getByRole("combobox", { name: "Categoria" }), { target: { value: "Pet" } });
    clicar("Criar “Pet”");
    expect(screen.getByRole("combobox", { name: "Categoria" }).value).toBe("🏷️ Pet");
    fireEvent.change(campo("Valor"), { target: { value: "30" } });
    fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
    voltarAoPainel();
    // Sem nome, a despesa leva o da categoria; e o lançamento mostra a categoria com o emoji.
    abrirNoVer("Pet");
    fireEvent.click(screen.getByText("Dados"));
    expect(screen.getByText("🏷️ Pet")).toBeTruthy();
  });

  it("em Configurar, Gerenciar categorias abre a tela em que elas se renomeiam e se apagam; a despesa da apagada fica em Outras", () => {
    abrirRepublica();
    lancarAvulsa("30", "Pizza");
    // Lançada sem categoria: Outras.
    voltarAoPainel();
    abrirNoVer("Pizza");
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    expect(screen.getByText("📦 Outras")).toBeTruthy();
    fireEvent.click(acaoDoLancamento("Editar"));
    fireEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
    fireEvent.click(screen.getByRole("option", { name: /Alimentação/ }));
    clicar("Salvar edição");
    voltarAoPainel();

    noMenu("Configurar conjunto");
    expect(screen.queryByRole("list", { name: "Categorias do conjunto" })).toBeNull();
    expect(screen.queryByText("Próximo mês")).toBeNull();
    clicar("Gerenciar categorias");
    // Voltar cai em Configurar.
    fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    clicar("Gerenciar categorias");
    const lista = () => screen.getByRole("list", { name: "Categorias do conjunto" });
    expect(within(lista()).getAllByRole("listitem").at(-1).textContent).toContain("Outras");
    expect(within(lista()).queryByRole("button", { name: "Apagar Outras" })).toBeNull();
    // Renomear: o lápis abre o nome ali mesmo.
    fireEvent.click(within(lista()).getByRole("button", { name: "Renomear Alimentação" }));
    const nome = screen.getByRole("textbox", { name: "Novo nome de Alimentação" });
    fireEvent.change(nome, { target: { value: "Comida" } });
    fireEvent.blur(nome);
    expect(within(lista()).getByText("Comida")).toBeTruthy();
    expect(within(lista()).getByText("1 despesa")).toBeTruthy();
    // A busca, em cima da lista, filtra e também cria; o que já existe não se cria de novo.
    const busca = screen.getByRole("searchbox", { name: "Buscar categoria" });
    expect(busca.placeholder).toBe("Busque ou crie uma nova");
    expect(busca.compareDocumentPosition(lista()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(busca, { target: { value: "comida" } });
    expect(within(lista()).getAllByRole("listitem")).toHaveLength(1);
    expect(screen.queryByText(/^Criar “/)).toBeNull();
    fireEvent.change(busca, { target: { value: "Pet" } });
    fireEvent.click(screen.getByText("Criar “Pet”"));
    expect(busca.value).toBe("");
    expect(within(lista()).getByText("Pet")).toBeTruthy();
    // Apagar: a despesa dela vai para Outras.
    const pergunta = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(within(lista()).getByRole("button", { name: "Apagar Comida" }));
    expect(pergunta.mock.calls[0][0]).toContain("1 despesa fica em Outras");
    pergunta.mockRestore();
    expect(within(lista()).queryByText("Comida")).toBeNull();
    voltarAoPainel();
    abrirNoVer("Pizza");
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    expect(screen.getByText("📦 Outras")).toBeTruthy();
  });

  it("o menu dos três pontos de um membro sobrepõe a caixa dos membros", () => {
    abrirRepublica();
    clicar("Pessoas");
    const caixa = document.querySelector(".linha-membro").parentElement;
    expect(caixa.classList.contains("cartao-lista--com-menu")).toBe(true);
    const [linha] = document.querySelectorAll(".linha-membro");
    fireEvent.click(within(linha).getByRole("button", { name: /^Opções de/ }));
    expect(linha.classList.contains("linha-membro--com-menu")).toBe(true);
    expect(within(linha).getByRole("menu")).toBeTruthy();
  });

  it("a edição aparece no Histórico", () => {
    abrirRepublica();
    lancarAvulsa("40", "Gás");
    voltarAoPainel();
    abrirNoVer("Gás");
    fireEvent.click(acaoDoLancamento("Editar"));
    fireEvent.change(campo("Nome"), { target: { value: "Gás de cozinha" } });
    clicar("Salvar edição");
    voltarAoPainel();

    noMenu("Histórico");
    const edicao = [...document.querySelectorAll(".historico-do-conjunto .faixa-aviso")].find((b) => /editou a despesa Gás de cozinha/.test(b.textContent));
    expect(edicao).toBeTruthy();
    fireEvent.click(edicao);
    expect(screen.getByText("Gás")).toBeTruthy();
    expect(screen.getAllByText("Gás de cozinha").length).toBeGreaterThan(0);
  });

  it("a despesa se exclui nos três pontos, não na tela de editar, e volta para antes dela", () => {
    abrirRepublica();
    lancarAvulsa("30", "Sorvete");
    voltarAoPainel();
    abrirNoVer("Sorvete");
    fireEvent.click(acaoDoLancamento("Editar"));
    expect(screen.queryByText(/Apagar|Excluir|Mude o que precisar/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    const confirmar = window.confirm;
    window.confirm = () => true;
    try {
      fireEvent.click(acaoDoLancamento("Excluir"));
    } finally {
      window.confirm = confirmar;
    }
    expect(screen.getByRole("heading", { name: /Consultar\s*›\s*Despesas/ })).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/^Buscar/), {
      target: { value: "Sorvete" },
    });
    expect(document.querySelectorAll(".linha-despesa").length).toBe(0);
  });

  it("a cíclica se edita sem trocar de conta, e quem lançou continua o mesmo", () => {
    abrirRepublica();
    const [ficha] = JSON.parse(window.localStorage.getItem("ceder:conjuntos")).conjuntos;
    cleanup();
    const chave = `ceder:conjunto:${ficha.id}`;
    const salvo = JSON.parse(window.localStorage.getItem(chave));
    const e = salvo.estado;
    const luz = e.ciclos.find((c) => c.ativa !== false) ?? e.ciclos[0];
    luz.ativa = true;
    luz.linhas[0].valor = "200";
    luz.lancadoPor = e.moradores[0].id;
    luz.lancadoEm = "2026-11-01T10:00:00.000Z";
    window.localStorage.setItem(chave, JSON.stringify(salvo));
    render(<App />);
    fireEvent.click(screen.getAllByText("Conjuntos")[0]);
    fireEvent.click(screen.getAllByText(ficha.nome)[0]);

    clicar("Ver despesas");
    fireEvent.click(screen.getByRole("tab", { name: "Cíclicas" }));
    const linha = [...document.querySelectorAll(".linha-despesa")].find((l) => l.textContent.includes(luz.nome));
    fireEvent.click(linha);
    clicar("Abrir");
    fireEvent.click(acaoDoLancamento("Editar"));
    expect(screen.getByRole("heading", { name: /Editar despesa/ })).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Categoria" })).toBeNull();
    const valor = [...document.querySelectorAll(".caixa-com-moeda input")][0];
    expect(valor.value).toBe("200");
    fireEvent.change(valor, { target: { value: "230" } });
    // Uma fatura antiga sem datas: para salvar, a leitura e o vencimento são obrigatórios.
    clicar("Salvar edição");
    expect(screen.getByRole("heading", { name: /Editar despesa/ })).toBeTruthy();
    for (const [nome, value] of [["Começo da leitura", "01/10/2026"], ["Fim da leitura", "31/10/2026"], ["Vencimento", "10/11/2026"]])
      fireEvent.change(screen.getByRole("textbox", { name: nome }), { target: { value } });
    clicar("Salvar edição");
    expect(screen.getByText("Sucesso. A edição foi lançada.")).toBeTruthy();
    // Quem lançou a conta não muda com a edição: a data de lançamento é a de antes.
    {
      const dados = screen.queryByRole("button", { name: "Dados" });
      if (dados) fireEvent.click(dados);
    }
    expect(screen.getByText(/^01\/11\/2026/)).toBeTruthy();
  });

  it("Editar lembrete: a lista ganha um item e a edição fica registrada", () => {
    abrirRepublica();
    abaDoPainel("Lembretes");
    clicar("Lançar lembretes");
    fireEvent.click(screen.getByRole("radio", { name: "Lista" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Nome da lista" }), {
      target: { value: "Feira" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Novo item da lista" }), { target: { value: "Tomate" } });
    clicar("Lançar lista");
    fireEvent.click(screen.getByRole("button", { name: "Ver lembretes" }));
    fireEvent.click(screen.getByText("Feira"));
    clicar("Abrir");
    fireEvent.click(acaoDoLancamento("Editar"));
    expect(screen.getByRole("heading", { name: /Editar lembrete/ })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Nome da lista" }).value).toBe("Feira");
    fireEvent.change(screen.getByRole("textbox", { name: "Novo item da lista" }), { target: { value: "Alface" } });
    clicar("Salvar edição");
    expect(screen.getByRole("button", { name: "Alface" })).toBeTruthy();
    abrirEdicaoNoHistorico();
    expect(screen.getByText("Tomate, Alface")).toBeTruthy();
  });

  it("uma despesa sem data própria continua sem data depois de editar outro campo", () => {
    abrirRepublica();
    lancarAvulsa("20", "Pão");
    sairParaOInicio();
    const [ficha] = JSON.parse(window.localStorage.getItem("ceder:conjuntos")).conjuntos;
    cleanup();
    const chave = `ceder:conjunto:${ficha.id}`;
    const salvo = JSON.parse(window.localStorage.getItem(chave));
    delete salvo.estado.itens.find((i) => i.nome === "Pão").data;
    window.localStorage.setItem(chave, JSON.stringify(salvo));
    render(<App />);
    fireEvent.click(screen.getAllByText("Conjuntos")[0]);
    fireEvent.click(screen.getAllByText(ficha.nome)[0]);
    abrirNoVer("Pão");
    fireEvent.click(acaoDoLancamento("Editar"));
    fireEvent.change(campo("Valor"), { target: { value: "22" } });
    clicar("Salvar edição");
    abrirEdicaoNoHistorico();
    expect(screen.queryByText("Quando foi")).toBeNull();
    sairParaOInicio();
    const depois = JSON.parse(window.localStorage.getItem(chave)).estado.itens.find((i) => i.nome === "Pão");
    expect(depois.data ?? null).toBeNull();
    expect(depois.valor).toBe("22");
  });

  it("quem não pode editar não entra em Editar despesa", () => {
    abrirRepublica();
    lancarAvulsa("80", "Luz extra");
    sairParaOInicio();
    const [ficha] = JSON.parse(window.localStorage.getItem("ceder:conjuntos")).conjuntos;
    cleanup();
    const chave = `ceder:conjunto:${ficha.id}`;
    const salvo = JSON.parse(window.localStorage.getItem(chave));
    const e = salvo.estado;
    e.moradores.push({ ...e.moradores[0], id: "m-bia", nome: "Bia" });
    e.voce = e.moradores[0].id;
    e.admins = ["m-bia"];
    e.itens.find((i) => i.nome === "Luz extra").lancadoPor = "m-bia";
    window.localStorage.setItem(chave, JSON.stringify(salvo));
    render(<App />);
    fireEvent.click(screen.getAllByText("Conjuntos")[0]);
    fireEvent.click(screen.getAllByText(ficha.nome)[0]);
    abrirNoVer("Luz extra");
    expect(acaoDoLancamento("Editar")).toBeNull();
  });
});

/** Abre o "+" fora dos conjuntos e um dos cartões de lançar. */
const pelaFolhaDeCriar = (cartao) => {
  fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
  const folha = screen.getByRole("dialog", { name: "O que vamos criar?" });
  expect(folha.querySelector("select")).toBeNull();
  fireEvent.click(within(folha).getByText(cartao));
};

/** Cria mais um conjunto, sem sair do app, e volta ao Início. */
const criarOutro = (tipo, nome) => {
  comecarACriar();
  clicar(tipo === "Familiar" ? "Moradia" : tipo);
  clicar("Continuar");
  if (tipo === "Moradia") clicar("Compartilhada");
  fireEvent.change(document.querySelector(".campo-novo input"), { target: { value: nome } });
  confirmarCriacao();
  pularPrimeirosPassos();
  sairParaOInicio();
};

describe("lançar pelo +: primeiro o conjunto, depois o formulário", () => {
  it("Despesa pede o conjunto (com busca); tocar nele abre o formulário ali dentro", () => {
    criar("Evento");
    sairParaOInicio();
    criarOutro("Moradia", "República Girassol");
    pelaFolhaDeCriar("Despesa");
    const lista = screen.getByRole("dialog", { name: "Lançar despesa em" });
    expect(within(lista).getByRole("searchbox", { name: "Buscar conjunto" })).toBeTruthy();
    expect(lista.querySelectorAll(".lancar-em__conjunto")).toHaveLength(2);
    // A busca filtra pelo nome.
    fireEvent.change(within(lista).getByRole("searchbox"), { target: { value: "giras" } });
    expect([...lista.querySelectorAll(".lancar-em__conjunto strong")].map((n) => n.textContent)).toEqual(["República Girassol"]);
    fireEvent.change(within(lista).getByRole("searchbox"), { target: { value: "" } });

    fireEvent.click(within(lista).getByText("Churrasco do sábado"));
    // Abriu o evento, com o formulário de sempre por cima.
    expect(screen.queryByRole("dialog", { name: "Lançar despesa em" })).toBeNull();
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Churrasco do sábado");
    const formulario = screen.getByRole("dialog", { name: "Lançar despesa" });
    expect(within(formulario).getByText("Importar arquivo")).toBeTruthy();
    // No evento não há cíclica.
    expect(within(formulario).queryByRole("radiogroup", { name: "Tipo de despesa" })).toBeNull();
    fireEvent.change(campo("Valor"), { target: { value: "30" } });
    fireEvent.change(campo("Nome da despesa"), { target: { value: "Gelo" } });
    fireEvent.click(formulario.querySelector(".rodape-fixo .botao--largo"));
    expect(document.querySelector(".valor-anel").textContent).toBe("R$ 30,00");
  });

  it("na moradia, o formulário oferece avulsa e cíclica", () => {
    criar("Evento");
    sairParaOInicio();
    criarOutro("Moradia", "República Girassol");
    pelaFolhaDeCriar("Despesa");
    fireEvent.click(within(screen.getByRole("dialog", { name: "Lançar despesa em" })).getByText("República Girassol"));
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("República Girassol");
    expect(screen.getByRole("radiogroup", { name: "Tipo de despesa" })).toBeTruthy();
  });

  it("um lembrete: Voltar leva de novo ao \"+\"; escolhido o conjunto, lança nele", () => {
    criar("Evento");
    sairParaOInicio();
    pelaFolhaDeCriar("Lembrete");
    fireEvent.click(screen.getByText("Voltar"));
    expect(screen.queryByRole("dialog", { name: "Lançar lembrete em" })).toBeNull();
    expect(document.querySelector(".cabecalho-conjunto")).toBeNull();
    fireEvent.click(within(screen.getByRole("dialog", { name: "O que vamos criar?" })).getByText("Lembrete"));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Lançar lembrete em" })).getByText("Churrasco do sábado"));
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Churrasco do sábado");
    expect(screen.getByRole("dialog", { name: "Lançar lembrete" })).toBeTruthy();
  });
});

describe("um relatório, aberto pelos Relatórios do Financeiro", () => {
  it("tem Dados, Divisão (o nome abre o relatório individual) e Transferências, e exporta o relatório", () => {
    abrirRepublica();
    lancarAvulsa("90", "Mercado");
    // Mais duas pessoas no conjunto, dividindo o Mercado que você pagou.
    sairParaOInicio();
    const [ficha] = JSON.parse(window.localStorage.getItem("ceder:conjuntos")).conjuntos;
    cleanup();
    const chave = `ceder:conjunto:${ficha.id}`;
    const salvo = JSON.parse(window.localStorage.getItem(chave));
    const e = salvo.estado ?? salvo;
    e.moradores.push({ ...e.moradores[0], id: "m-bia", nome: "Bia", convidado: false }, { ...e.moradores[0], id: "m-caio", nome: "Caio", convidado: false });
    const mercado = e.itens.find((i) => i.nome === "Mercado");
    mercado.participantes = e.moradores.map((m) => m.id);
    mercado.rateio = "igual";
    mercado.pagoPor = e.moradores[0].id;
    window.localStorage.setItem(chave, JSON.stringify(salvo));
    render(<App />);
    fireEvent.click(screen.getAllByText("Conjuntos")[0]);
    fireEvent.click(screen.getAllByText(ficha.nome)[0]);
    fireEvent.click([...document.querySelectorAll(".menu-do-conjunto__secao")].find((b) => b.textContent === "Financeiro"));
    fireEvent.click(screen.getByRole("button", { name: "Relatórios" }));
    const periodos = screen.getByRole("region", { name: "Relatórios" });
    fireEvent.click(within(periodos).getByText("vigente").closest("button"));

    const dados = screen.getByRole("region", { name: "Dados" });
    expect(dados.textContent).toMatch(/Intervalode \d\d\/\d\d a \d\d\/\d\d · \d+ dias/);
    expect(dados.textContent).toMatch(/PessoasVocê, Bia, Caio/);

    expect(dados.textContent).toMatch(/Total.*R\$ 90,00/);
    const vista = (nome) => fireEvent.click(within(screen.getByRole("group", { name: "O que ver do relatório" })).getByRole("button", { name: nome }));
    vista("Divisão");
    const divisao = screen.getByRole("region", { name: "Divisão" });
    const nomes = within(divisao).getAllByRole("button");
    expect(nomes.length).toBeGreaterThan(1);
    expect(divisao.textContent).toMatch(/R\$ 30,00/);
    fireEvent.click(nomes[1]);
    expect(nomes[1].getAttribute("aria-expanded")).toBe("true");
    expect(within(divisao).getByText("Participação em cada item")).toBeTruthy();
    expect(within(divisao).getAllByText(/Mercado/).length).toBeGreaterThan(0);

    vista("Transferências");
    const transferencias = screen.getByRole("region", { name: "Transferências" });
    expect(transferencias.textContent).toMatch(/Bia → Você/);
    expect(transferencias.textContent).toMatch(/Caio → Você/);

    // O exportar, no canto de cima: as três opções de todo relatório, PDF, JPG e Compartilhar.
    fireEvent.click(screen.getByRole("button", { name: "Exportar relatório" }));
    const folha = screen.getByRole("dialog", { name: "Exportar relatório" });
    expect([...folha.querySelectorAll(".calculadora-do-conjunto__opcao")].map((b) => b.getAttribute("aria-label"))).toEqual([
      "Emitir em PDF",
      "Baixar em JPG",
      "Compartilhar",
    ]);
    // O PDF imprime só o relatório (e o resto da tela volta depois).
    const imprimiu = vi.fn();
    window.print = imprimiu;
    fireEvent.click(within(folha).getByRole("button", { name: "Emitir em PDF" }));
    expect(imprimiu).toHaveBeenCalled();
    expect(document.body.classList.contains("imprimindo-relatorio")).toBe(true);
    window.dispatchEvent(new Event("afterprint"));
    expect(document.body.classList.contains("imprimindo-relatorio")).toBe(false);
  });
});

describe("as etapas de criar um conjunto", () => {
  const etapas = () => [...document.querySelectorAll(".etapa__nome")].map((e) => e.textContent);
  const etapa = (nome) => [...document.querySelectorAll(".etapa__botao")].find((b) => b.textContent.endsWith(nome));
  const rodape = () => document.querySelector(".rodape-fixo");
  const botoes = () => [...rodape().querySelectorAll(".botao")].map((b) => b.textContent);
  const conjuntos = () => JSON.parse(window.localStorage.getItem("ceder:conjuntos") ?? '{"conjuntos":[]}').conjuntos.map((c) => c.nome);
  const comecar = (tipo) => {
    render(<App />);
    comecarACriar();
    clicar(tipo);
    clicar("Continuar");
  };

  it("Conjunto, Pessoas, Itens, Despesas e Período, com a linha de bolinhas embaixo de Criar moradia", () => {
    comecar("Moradia");
    const titulo = () => document.querySelector(".cabecalho-conjunto h1").textContent;
    expect(titulo()).toBe("Criar moradia");
    expect(etapas()).toEqual(["Conjunto", "Pessoas", "Itens", "Despesas", "Período"]);
    expect(etapaAtual()).toBe("Conjunto");
    expect([...document.querySelectorAll(".formulario .rotulo")].map((r) => r.textContent)).toEqual(["Categoria da moradia", "Nome", "Moeda"]);
    expect(botoes()).toEqual(["Voltar", "Continuar"]);
    // Para a frente, só pelo Continuar.
    expect(etapa("Pessoas").disabled).toBe(true);
    clicar("Compartilhada");
    irAPessoas();

    expect(etapaAtual()).toBe("Pessoas");
    expect(screen.getByRole("button", { name: "Adicionar pessoa" })).toBeTruthy();
    expect(conjuntos()).toEqual([]);
    // Uma etapa feita se reabre pela bolinha, como estava.
    fireEvent.click(etapa("Conjunto"));
    expect(screen.getByRole("textbox", { name: "Nome do conjunto" }).value).toBe("República Girassol");
    clicar("Continuar");
    clicar("Continuar");

    expect(titulo()).toBe("Criar moradia");
    expect(etapaAtual()).toBe("Itens");
    expect(botoes()).toEqual(["Voltar", "Continuar"]);
    clicar("Continuar");

    expect(etapaAtual()).toBe("Despesas");
    expect(botoes()).toEqual(["Voltar", "Lançar despesa", "Continuar"]);
    clicar("Voltar");
    expect(etapaAtual()).toBe("Itens");
    clicar("Continuar");
    // Lança uma despesa, e pode lançar outra antes de concluir.
    fireEvent.click(screen.getByRole("radio", { name: "Avulsa" }));
    fireEvent.change(campo("Valor"), { target: { value: "40" } });
    fireEvent.click(rodape().querySelector(".botao--largo"));
    expect(screen.getByText(/^Sucesso/)).toBeTruthy();
    expect(etapaAtual()).toBe("Despesas");
    clicar("Continuar");
    expect(etapaAtual()).toBe("Período");
    expect(botoes()).toEqual(["Voltar", "Concluir"]);
    clicar("Concluir");
    expect(document.querySelector(".primeiros-passos")).toBeNull();
    expect(document.querySelector(".valor-anel").textContent).toBe("R$ 40,00");
  });

  it("os itens são botões com emoji: marcar adiciona, desmarcar tira, e a busca filtra ou cria", () => {
    comecar("Moradia");
    confirmarCriacao();
    const botoesDeItem = () => screen.getAllByRole("checkbox").map((b) => b.getAttribute("aria-label"));
    const item = (nome) => screen.getByRole("checkbox", { name: nome });
    const busca = screen.getByRole("searchbox", { name: "Buscar item" });
    const marcados = () => screen.queryAllByRole("checkbox", { checked: true }).map((b) => b.getAttribute("aria-label"));
    const total = botoesDeItem().length;
    expect(item("Geladeira").textContent).toBe("🧊Geladeira");
    expect(screen.queryByRole("checkbox", { name: "Outro aparelho" })).toBeNull();

    fireEvent.click(item("Geladeira"));
    fireEvent.click(item("Freezer"));
    fireEvent.click(item("Freezer"));
    expect(marcados()).toEqual(["Geladeira"]);

    // A busca ignora acento; escolhido, ela esvazia.
    fireEvent.change(busca, { target: { value: "maq" } });
    expect(botoesDeItem()).toEqual(["Máquina de lavar"]);
    fireEvent.click(item("Máquina de lavar"));
    expect(busca.value).toBe("");
    expect(botoesDeItem()).toHaveLength(total);

    // O que já existe não se cria de novo; o que não existe, sim, e nasce marcado.
    fireEvent.change(busca, { target: { value: "geladeira " } });
    expect(screen.queryByText(/^Criar “/)).toBeNull();
    fireEvent.keyDown(busca, { key: "Enter" });
    expect(marcados()).toContain("Geladeira");
    fireEvent.change(busca, { target: { value: "Air fryer" } });
    fireEvent.click(screen.getByText("Criar “Air fryer”"));
    fireEvent.change(busca, { target: { value: "Forno" } });
    fireEvent.keyDown(busca, { key: "Enter" });
    fireEvent.click(item("Forno"));
    expect(screen.queryByRole("checkbox", { name: "Forno" })).toBeNull();
    expect(marcados()).toEqual(["Air fryer", "Geladeira", "Máquina de lavar"]);

    // De Despesas, voltar mostra os mesmos marcados.
    clicar("Continuar");
    clicar("Voltar");
    expect(marcados()).toEqual(["Air fryer", "Geladeira", "Máquina de lavar"]);
    pularPrimeirosPassos();
    abrirItens();
    for (const nome of ["Geladeira", "Máquina de lavar", "Air fryer"]) expect(screen.getAllByText(nome).length).toBeGreaterThan(0);
  });

  it("na Multi, os itens vêm em dois grupos, e cria-se em qualquer um", () => {
    comecar("Multi");
    confirmarCriacao();
    expect(screen.getAllByRole("group").map((g) => g.getAttribute("aria-label")).filter((n) => /^(Avulsos|Cíclicos)/.test(n))).toEqual([
      "Avulsos, fora das faturas",
      "Cíclicos, saem das faturas",
    ]);
    const avulsos = () => within(screen.getByRole("group", { name: /^Avulsos/ }));
    expect(avulsos().getByRole("checkbox", { name: "Embarcação" })).toBeTruthy();
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar item" }), { target: { value: "Jet ski" } });
    fireEvent.click(avulsos().getByText("Criar “Jet ski”"));
    expect(avulsos().getByRole("checkbox", { name: "Jet ski" }).getAttribute("aria-checked")).toBe("true");
    expect(within(screen.getByRole("group", { name: /^Cíclicos/ })).queryByRole("checkbox", { name: "Jet ski" })).toBeNull();
  });

  it("evento e temporada não têm itens, e o evento também não tem período", () => {
    for (const [tipo, fim] of [["Evento", []], ["Temporada", ["Período"]]]) {
      comecar(tipo);
      expect(etapas()).toEqual(["Conjunto", "Pessoas", "Despesas", ...fim]);
      confirmarCriacao();
      expect(etapaAtual()).toBe("Despesas");
      if (fim.length) clicar("Continuar");
      clicar("Concluir");
      expect(document.querySelector(".valor-anel").textContent).toBe("R$ 0,00");
      cleanup();
    }
  });

  it("a Familiar e a Multi têm as cinco, e a Familiar também é Criar moradia", () => {
    for (const [tipo, titulo] of [["Moradia", "Criar moradia"], ["Multi", "Criar multi"]]) {
      comecar(tipo);
      confirmarCriacao();
      expect(document.querySelector(".cabecalho-conjunto h1").textContent.toLowerCase()).toBe(titulo.toLowerCase());
      expect(etapas()).toEqual(["Conjunto", "Pessoas", "Itens", "Despesas", "Período"]);
      pularPrimeirosPassos();
      expect(document.querySelector(".aneis")).toBeTruthy();
      cleanup();
    }
  });

  it("voltar de Despesas reabre Pessoas como estava, e criar de novo não duplica o conjunto", () => {
    comecar("Evento");
    fireEvent.change(screen.getByRole("textbox", { name: "Nome do conjunto" }), { target: { value: "Churras" } });
    clicar("Continuar");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar pessoa" }));
    fireEvent.change(screen.getByPlaceholderText("Nome do convidado"), { target: { value: "Bia" } });
    clicar("Adicionar");
    clicar("Continuar");
    expect(conjuntos()).toEqual(["Churras"]);
    // A seta do cabeçalho faz o mesmo que o Voltar do rodapé.
    fireEvent.click(within(document.querySelector(".cabecalho-conjunto")).getByRole("button", { name: "Voltar" }));
    expect(etapaAtual()).toBe("Pessoas");
    expect(document.querySelectorAll(".tubo-pessoas__rostos .avatar")).toHaveLength(2);
    expect(conjuntos()).toEqual([]);
    clicar("Continuar");
    // Pela bolinha, volta direto a Conjunto.
    fireEvent.click(etapa("Conjunto"));
    expect(screen.getByRole("textbox", { name: "Nome do conjunto" }).value).toBe("Churras");
    confirmarCriacao();
    pularPrimeirosPassos();
    expect(conjuntos()).toEqual(["Churras"]);
  });

  it("com algo já lançado, voltar a Pessoas pergunta antes de desfazer o conjunto", () => {
    comecar("Evento");
    confirmarCriacao();
    fireEvent.change(campo("Valor"), { target: { value: "40" } });
    fireEvent.click(rodape().querySelector(".botao--largo"));
    const pergunta = vi.spyOn(window, "confirm").mockReturnValue(false);
    clicar("Voltar");
    expect(pergunta).toHaveBeenCalled();
    expect(etapaAtual()).toBe("Despesas");
    pergunta.mockReturnValue(true);
    clicar("Voltar");
    expect(etapaAtual()).toBe("Pessoas");
    pergunta.mockRestore();
  });

  it("o nome do conjunto é obrigatório: sem ele, não se continua", () => {
    comecar("Evento");
    const nome = screen.getByRole("textbox", { name: "Nome do conjunto" });
    expect(screen.getByText("Continuar").disabled).toBe(true);
    fireEvent.change(nome, { target: { value: "   " } });
    expect(screen.getByText("Continuar").disabled).toBe(true);
    fireEvent.change(nome, { target: { value: "Churras" } });
    expect(screen.getByText("Continuar").disabled).toBe(false);
  });
});

describe("as datas se escolhem na agenda", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 21, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const dia = (nome) => screen.getByRole("button", { name: new RegExp(`^${nome}(,|$)`) });
  const etapaPeriodo = (tipo) => {
    render(<App />);
    comecarACriar();
    clicar(tipo);
    clicar("Continuar");
    confirmarCriacao();
    while (etapaAtual() !== "Período") fireEvent.click(document.querySelector(".primeiros-passos .rodape-fixo > :last-child"));
  };
  const corte = () => {
    const chave = Object.keys(window.localStorage).find((k) => k.startsWith("ceder:conjunto:"));
    const salvo = JSON.parse(window.localStorage.getItem(chave));
    return (salvo.estado ?? salvo).corte;
  };

  it("na criação da moradia, o primeiro toque é o início e o segundo, o fim", () => {
    etapaPeriodo("Moradia");
    expect(dia("1 de dezembro de 2026").getAttribute("aria-label")).toMatch(/início/);
    expect(dia("31 de dezembro de 2026").getAttribute("aria-label")).toMatch(/fim/);

    fireEvent.click(screen.getByRole("button", { name: "Mês anterior" }));
    // O início vai até o dia 1 do mês anterior.
    expect(screen.getByRole("button", { name: "Mês anterior" }).disabled).toBe(true);
    fireEvent.click(dia("10 de novembro de 2026"));
    // O texto de cima diz o que falta, e os dias antes do início ficam apagados.
    expect(document.querySelector(".primeiros-passos > .texto-apoio").textContent).toMatch(/Agora, o último dia\. O período tem de 25 a 40 dias\.$/);
    expect(dia("9 de novembro de 2026").disabled).toBe(true);
    // Tocar em Início escolhe de novo.
    fireEvent.click(screen.getByRole("button", { name: /^Início/ }));
    expect(dia("9 de novembro de 2026").disabled).toBe(false);
    fireEvent.click(dia("10 de novembro de 2026"));
    expect(screen.getByText("Concluir").disabled).toBe(true);
    // De 25 a 40 dias: antes e depois disso, os dias ficam apagados.
    expect(dia("20 de novembro de 2026").disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(dia("3 de dezembro de 2026").disabled).toBe(true);
    expect(dia("4 de dezembro de 2026").disabled).toBe(false);
    expect(dia("19 de dezembro de 2026").disabled).toBe(false);
    expect(dia("20 de dezembro de 2026").disabled).toBe(true);
    fireEvent.click(dia("9 de dezembro de 2026"));
    expect(screen.getByText(/^30 dias\./)).toBeTruthy();

    // Escolher o mês passado não impede de voltar ao atual.
    fireEvent.click(dia("1 de dezembro de 2026"));
    fireEvent.click(dia("31 de dezembro de 2026"));
    expect(screen.getByText(/^31 dias\./)).toBeTruthy();
    clicar("Concluir");
    sairParaOInicio();
    expect(corte()).toEqual({ de: "2026-12-01", ate: "2027-01-01" });
  });

  it("a temporada vai de 2 a 90 dias, do dia 1 do mês passado a um ano depois de hoje", () => {
    etapaPeriodo("Temporada");
    expect(screen.getByText(/^7 dias\. O período tem de 2 a 90 dias\./)).toBeTruthy();
    fireEvent.click(dia("25 de dezembro de 2026"));
    expect(dia("24 de dezembro de 2026").disabled).toBe(true);
    // Um dia só não vale: são pelo menos dois.
    fireEvent.click(dia("26 de dezembro de 2026"));
    expect(screen.getByText(/^2 dias\. O período/)).toBeTruthy();
    // Do dia 1 do mês passado…
    fireEvent.click(screen.getByRole("button", { name: "Mês anterior" }));
    expect(dia("1 de novembro de 2026").disabled).toBe(false);
    expect(screen.getByRole("button", { name: "Mês anterior" }).disabled).toBe(true);
    // …até um ano depois de hoje.
    for (let i = 0; i < 13; i++) fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(screen.getByRole("button", { name: "Próximo mês" }).disabled).toBe(true);
    expect(dia("22 de dezembro de 2027").disabled).toBe(true);
    fireEvent.click(dia("20 de dezembro de 2027"));
    fireEvent.click(dia("21 de dezembro de 2027"));
    clicar("Concluir");
    sairParaOInicio();
    expect(corte()).toEqual({ de: "2027-12-20", ate: "2027-12-22" });
  });

  it("tocar numa data solta abre a agenda; o dia fecha, e Limpar data esvazia", () => {
    criar("Evento");
    operar("Lançar", "Despesa");
    const vencimento = () => screen.getByRole("textbox", { name: "Vencimento" });
    fireEvent.click(vencimento());
    const folha = screen.getByRole("dialog", { name: "Vencimento" });
    fireEvent.click(within(folha).getByRole("button", { name: "28 de dezembro de 2026" }));
    expect(screen.queryByRole("dialog", { name: "Vencimento" })).toBeNull();
    expect(vencimento().value).toBe("28/12/2026");
    // Esc fecha só a agenda, não o modal de lançar.
    fireEvent.click(vencimento());
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Vencimento" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    fireEvent.click(vencimento());
    clicar("Limpar data");
    expect(vencimento().value).toBe("");
    // Digitar continua valendo.
    fireEvent.change(vencimento(), { target: { value: "30/12/2026" } });
    expect(vencimento().value).toBe("30/12/2026");
  });

  it("em Configurar período, Início e Fim abrem a mesma agenda, e só Confirmar muda", () => {
    criar("Moradia");
    fireEvent.click(screen.getByRole("button", { name: "Configurar período" }));
    const inicio = () => screen.getByRole("textbox", { name: "Primeiro dia do período" }).value;
    const fim = () => screen.getByRole("textbox", { name: "Último dia do período" }).value;
    fireEvent.click(screen.getByRole("textbox", { name: "Primeiro dia do período" }));
    const agenda = () => within(screen.getByRole("dialog", { name: "Escolher período" }));
    fireEvent.click(dia("5 de dezembro de 2026"));
    expect(agenda().getByText("Confirmar").disabled).toBe(true);
    expect(inicio()).toBe("01/12/2026");
    fireEvent.click(dia("30 de dezembro de 2026"));
    fireEvent.click(agenda().getByText("Confirmar"));
    expect([inicio(), fim()]).toEqual(["05/12/2026", "30/12/2026"]);
    // Aberto pelo Fim, o primeiro toque já é o fim.
    fireEvent.click(screen.getByRole("textbox", { name: "Último dia do período" }));
    fireEvent.click(dia("29 de dezembro de 2026"));
    fireEvent.click(agenda().getByText("Confirmar"));
    expect([inicio(), fim()]).toEqual(["05/12/2026", "29/12/2026"]);
  });
});

describe("a apresentação de cada seção, na primeira vez", () => {
  it("Painel, Financeiro, Agenda e Pessoas se apresentam uma vez só", async () => {
    window.localStorage.removeItem("ceder:apresentacoes");
    criar("Moradia");
    const tour = await screen.findByRole("dialog", { name: "Conheça a seção Painel" });
    expect(within(tour).getByText("Seções")).toBeTruthy();
    expect(within(tour).getByText(/1 de \d/)).toBeTruthy();
    fireEvent.click(within(tour).getByText("Próximo"));
    expect(within(tour).getByText(/2 de \d/)).toBeTruthy();
    // Até o fim: o último botão é Entendi.
    while (!within(tour).queryByText("Entendi")) fireEvent.click(within(tour).getByText("Próximo"));
    fireEvent.click(within(tour).getByText("Entendi"));
    expect(screen.queryByRole("dialog", { name: "Conheça a seção Painel" })).toBeNull();

    for (const [secao, nome] of [["Financeiro", "Financeiro"], ["Agenda", "Agenda"], ["Pessoas", "Pessoas"]]) {
      fireEvent.click(within(document.querySelector(".menu-do-conjunto")).getByText(secao));
      const outro = await screen.findByRole("dialog", { name: `Conheça a seção ${nome}` });
      // Pular também conta como vista.
      fireEvent.click(within(outro).queryByText("Pular") ?? within(outro).getByText("Entendi"));
      expect(screen.queryByRole("dialog", { name: `Conheça a seção ${nome}` })).toBeNull();
    }

    // De volta ao painel e às seções: nada se apresenta de novo.
    for (const secao of ["Painel", "Financeiro", "Agenda", "Pessoas"]) {
      fireEvent.click(within(document.querySelector(".menu-do-conjunto")).getByText(secao));
      await new Promise((r) => requestAnimationFrame(r));
      expect(screen.queryByRole("dialog", { name: /^Conheça/ })).toBeNull();
    }
  });

  const primeiraVisita = () => {
    window.localStorage.removeItem("ceder:apresentacoes");
    window.localStorage.removeItem("ceder:boasVindas");
    render(<App />);
    passarPelasBoasVindas("Evento");
    confirmarCriacao();
    pularPrimeirosPassos();
    return screen.findByRole("dialog", { name: "Conheça a seção Painel" });
  };
  const ia = () => document.querySelector(".botao-ia");

  it("Pular e Próximo ficam dentro do balão, e a .IA surge no fim, com a AssessorIA explicada", async () => {
    const tour = await primeiraVisita();
    expect(tour.querySelector(".rodape-fixo")).toBeNull();
    expect([...tour.querySelectorAll(".apresentacao__balao .botao")].map((b) => b.textContent)).toEqual(["Pular", "Próximo"]);
    expect(ia()).toBeNull();
    while (!within(tour).queryByText("Entendi")) fireEvent.click(within(tour).getByText("Próximo"));
    expect(within(tour).getByText("AssessorIA")).toBeTruthy();
    expect(within(tour).getByText(/^Esta é a AssessorIA, o recurso de inteligência artificial/)).toBeTruthy();
    expect(ia().classList.contains("botao-ia--surgindo")).toBe(true);
    fireEvent.click(within(tour).getByText("Entendi"));
    expect(ia()).toBeTruthy();
  });

  it("quem pula a apresentação do Painel também recebe a .IA", async () => {
    const tour = await primeiraVisita();
    fireEvent.click(within(tour).getByText("Pular"));
    expect(screen.queryByRole("dialog", { name: /^Conheça/ })).toBeNull();
    expect(ia()).toBeTruthy();
  });
});
