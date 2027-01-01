import { janelaDoFechamento } from "./nucleo/agenda/datas.js";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";
import { criarItem, modeloPorChave } from "./nucleo/catalogo.js";
import { hojeISO } from "./nucleo/resumo.js";

const semApresentacoes = () =>
  window.localStorage.setItem("ceder:apresentacoes", JSON.stringify({ hub: true, agenda: true, pessoas: true }));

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

const naPasta = (nome) => fireEvent.click(within(screen.getByRole("tablist", { name: "O dinheiro do conjunto" })).getByRole("tab", { name: nome }));

const nasPreferencias = (nome) => {
  noMenu("Configurar conjunto");
  fireEvent.click(screen.getByText("Preferências"));
  fireEvent.click(screen.getByText(nome));
};

const operar = (tecla, opcao) => {
  if (tecla === "Lançar") {
    const aberto = document.querySelector(".folha--lancamento");
    if (aberto) fireEvent.click(within(aberto).getByRole("button", { name: "Fechar" }));
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
    return fireEvent.click(within(screen.getByRole("dialog", { name: "O que vamos criar?" })).getByText(opcao));
  }
  if (tecla === "Acertar") {
    if (opcao === "Período") return fireEvent.click(screen.getByRole("button", { name: "Configurar período" }));
    naPasta("Acertos");
    if (opcao === "Conjunto") return fireEvent.click(within(screen.getByRole("region", { name: "Acertos" })).getByRole("button", { name: "Conjunto" }));
    return undefined;
  }
  if (tecla === "Catalogar") return nasPreferencias(opcao);
  if (opcao === "Lembretes") return fireEvent.click(screen.getByRole("button", { name: "Ver todos os lembretes" }));
  if (opcao === "Despesas" || opcao === "Registros") {
    naPasta("Despesas");
    fireEvent.click(screen.getByText("Ver todas"));
    if (opcao === "Despesas") return undefined;
    fireEvent.click(screen.getByRole("tab", { name: "Registradas" }));
    return fireEvent.click(screen.getByText("Ver registros por item"));
  }
  return naPasta(opcao);
};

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

const acaoDoLancamento = (nome) => {
  const direto = screen.queryByRole("button", { name: nome });
  if (direto) return direto;
  const pontos = screen.queryByRole("button", { name: "Mais opções" });
  if (!pontos) return null;
  if (!screen.queryByRole("menu", { name: "Opções da despesa" })) fireEvent.click(pontos);
  return screen.queryByRole("menuitem", { name: nome });
};

const clicar = (texto) => {
  if (texto === "Abrir" && !screen.queryByText("Abrir")) return undefined;
  if (texto === "Lançar manualmente" && !screen.queryByText(texto) && document.querySelector(".folha--lancamento")) {
    const avulsa = screen.queryByRole("radio", { name: "Avulsa" });
    if (avulsa && avulsa.getAttribute("aria-checked") !== "true") fireEvent.click(avulsa);
    return undefined;
  }
  if (NO_PAINEL[texto] && document.querySelector(".tela--painel") && !screen.queryByText(texto)) {
    return operar(...NO_PAINEL[texto]);
  }
  fireEvent.click(screen.getByText(texto));
};

const abaDoPainel = (nome) => {
  const aba = screen.queryByRole("tab", { name: nome });
  if (aba) return fireEvent.click(aba);
  if (nome === "Período") operar("Acertar", "Período");
};

const noCabecalho = (texto) => new RegExp(`(^|› )${texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

const comecarACriar = () => {
  fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
  fireEvent.click(within(screen.getByRole("dialog", { name: "O que vamos criar?" })).getByText("Conjunto"));
};

const pularPrimeirosPassos = () => {
  for (let i = 0; i < 4 && document.querySelector(".primeiros-passos"); i++) {
    fireEvent.click(document.querySelector(".primeiros-passos .rodape-fixo > :last-child"));
  }
};

const etapaAtual = () => document.querySelector(".etapa--atual .etapa__nome")?.textContent;

const irAPessoas = () => {
  const nome = screen.getByRole("textbox", { name: "Nome do conjunto" });
  if (!nome.value) fireEvent.change(nome, { target: { value: nome.placeholder } });
  clicar("Continuar");
};

const confirmarCriacao = () => {
  if (etapaAtual() === "Conjunto") irAPessoas();
  clicar("Continuar");
};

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

const passarPelasBoasVindas = (tipo, nome = "Bia") => {
  fireEvent.change(screen.getByRole("textbox", { name: "Seu nome" }), { target: { value: nome } });
  clicar("Começar");
  clicar("Continuar");
  clicar(tipo);
  clicar("Confirmar");
};

const noMenu = (opcao) => {
  fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
  fireEvent.click(screen.getByRole("menuitem", { name: opcao }));
};

const configurar = () => noMenu("Configurar conjunto");

const abrirItens = () => operar("Catalogar", "Itens");

const fichaDoItem = () => within(screen.getByRole("dialog", { name: "Adicionar item" }));
const abrirFicha = () => fireEvent.click(screen.getByRole("button", { name: "Adicionar item" }));
const naLista = (nome) => {
  fireEvent.click(fichaDoItem().getByRole("combobox", { name: "Tipo" }));
  fireEvent.click(fichaDoItem().getByRole("option", { name: nome }));
};
const dadosDoItem = () =>
  Object.fromEntries([...document.querySelectorAll(".ficha__linha")].map((l) => [...l.children].map((c) => c.textContent)));
const noMenuDoItem = (opcao) => {
  fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
  fireEvent.click(screen.getByRole("menuitem", { name: opcao }));
};
const confirmarItem = () => fireEvent.click(fichaDoItem().getByRole("button", { name: "Adicionar item" }));

const campo = (rotulo) => [...document.querySelectorAll("label.campo")].find((l) => l.textContent.trim().startsWith(rotulo))?.querySelector("input");

const lancarAvulsa = (valor = "50", nome = null) => {
  clicar("Lançar despesas");
  clicar("Lançar manualmente");
  if (nome) fireEvent.change(campo("Nome"), { target: { value: nome } });
  fireEvent.change(campo("Valor"), { target: { value: valor } });
  fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
};

const sairParaOInicio = () => {
  voltarAoPainel();
  fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
  if (!document.querySelector(".tela--inicio")) fireEvent.click(screen.getAllByText("Início")[0]);
};

const voltarAoPainel = () => {
  const modal = document.querySelector(".folha--lancamento");
  if (modal) fireEvent.click(within(modal).getByRole("button", { name: "Fechar" }));
  while (!document.querySelector(".tela--painel")) {
    const menu = document.querySelector(".menu-do-conjunto");
    if (menu && within(menu).queryByText("Painel")) {
      fireEvent.click(within(menu).getByText("Painel"));
      continue;
    }
    const doCabecalho = document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]');
    fireEvent.click(doCabecalho ?? screen.getByRole("button", { name: "Voltar" }));
  }
  naPasta("Saldos");
};

const abrirEdicaoNoHistorico = () => {
  voltarAoPainel();
  noMenu("Histórico");
  fireEvent.click(document.querySelector(".historico-do-conjunto .ponto-atividade--edicao").closest("button"));
};

const continuarNoAviso = () => {
  const aviso = screen.queryByRole("dialog", { name: "Confira tudo antes" });
  if (aviso) fireEvent.click(within(aviso).getByRole("button", { name: "Continuar" }));
};
const naSubetapa = (nome) => fireEvent.click(screen.getAllByText(nome).find((b) => b.closest(".subetapas")));
const acertarDeVez = () => {
  naSubetapa("Transferências");
  fireEvent.click(within(screen.getByRole("dialog", { name: "Acertar o conjunto?" })).getByRole("button", { name: "Acertar" }));
};
const noDia = (ano, mes, dia) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(ano, mes - 1, dia, 12) });
const fecharContas = () => {
  clicar("Fechar contas");
  continuarNoAviso();
};

const abrirNoVer = (nome) => {
  clicar("Ver despesas");
  fireEvent.change(screen.getByPlaceholderText(/^Buscar/), {
    target: { value: nome },
  });
  fireEvent.click(document.querySelector(".linha-despesa"));
  clicar("Abrir");
};

const mexer = (mudar) => {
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

const irPara = (nome) => {
  const alvo = screen.getAllByRole("button").find((b) => b.textContent?.trim().endsWith(nome) && b.closest(".etapas"));
  if (!alvo) throw new Error(`Não achei o passo "${nome}"`);
  fireEvent.click(alvo);
};

const continuar = (container) => fireEvent.click(container.querySelector(".rodape-fixo .botao:last-child"));

describe("a aplicação abre", () => {
  it("monta e cumprimenta quem está usando", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: /^Olá/ })).toBeTruthy();
  });

  it("na Atividade, a figura do meu saldo à esquerda e, à direita, a moeda, o total, pagar e receber", () => {
    render(<App />);
    expect(document.querySelector(".cartao-saldo")).toBeNull();
    fireEvent.click(document.querySelector(".mensagem-do-saldo"));
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Atividade");
    const quadro = document.querySelector(".cartao-saldo .quadro-do-saldo");
    expect(quadro.querySelector(".anel h2").textContent).toBe("Meu saldo");
    expect(quadro.querySelector(".quadro-do-saldo__total").textContent).toMatch(/^Total.*0,00$/);
    expect([...quadro.querySelectorAll(".linha-do-saldo")].map((l) => l.textContent)).toEqual(["Pagar0,00", "Receber0,00"]);
    const moeda = within(quadro).getByRole("combobox", { name: "Moeda do saldo" });
    expect(moeda.compareDocumentPosition(quadro.querySelector(".quadro-do-saldo__total")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(quadro).queryByRole("button")).toBeNull();
  });

  it("abre no Início, com a mensagem do saldo e as duas teclas logo abaixo", () => {
    render(<App />);
    const mensagem = document.querySelector(".mensagem-do-saldo--zero");
    expect(mensagem.textContent).toMatch(/^Seu saldo é R\$\s0,00Ninguém deve nada$/);
    expect(screen.queryByText("Conjuntos recentes")).toBeNull();
    expect(screen.getByText("Acertar")).toBeTruthy();
    expect(screen.queryByText("Cobrar")).toBeNull();
    expect(screen.queryByText("Ação rápida")).toBeNull();
    const teclas = [...document.querySelectorAll(".acoes-rapidas .acao-rapida strong")].map((el) => el.textContent);
    expect(teclas).toEqual(["Acertar", "Escanear"]);
  });

  it("o + abre a folha de criar; Escanear começa pela nota", () => {
    render(<App />);
    fireEvent.click(document.querySelector(".botao-criar"));
    expect(screen.getByRole("dialog", { name: "O que vamos criar?" })).toBeTruthy();
    fireEvent.click(document.querySelector(".folha-fundo"));
    clicar("Escanear");
    expect(screen.getByRole("heading", { name: "Escanear nota" })).toBeTruthy();
    clicar("Usar nota de exemplo");
    expect(screen.getByText("Crie um conjunto para lançar a nota nele.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByText("AssessorIA")).toBeNull();
    const ia = screen.getByRole("button", { name: "Chat com IA" });
    expect(ia.textContent).toBe(".IA");
    fireEvent.click(ia);
    expect(screen.getByText(/Chat com IA: em breve/)).toBeTruthy();
  });

  it("as abas de baixo trocam de tela", () => {
    render(<App />);
    fireEvent.click(screen.getAllByText("Conjuntos")[0]);
    expect(screen.queryByRole("searchbox", { name: "Buscar conjunto" })).toBeNull();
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
    window.localStorage.setItem("cdr:casas", JSON.stringify({ casas: [] }));
    expect(Object.keys(window.localStorage).some((k) => k.startsWith("ceder:conjunto:"))).toBe(true);

    const confirmar = window.confirm;
    window.confirm = () => false;
    clicar("Apagar tudo");
    expect(Object.keys(window.localStorage).some((k) => k.startsWith("ceder:conjunto:"))).toBe(true);
    window.confirm = () => true;
    try {
      clicar("Apagar tudo");
    } finally {
      window.confirm = confirmar;
    }
    expect(Object.keys(window.localStorage).filter((k) => k.startsWith("cdr:") || (k.startsWith("ceder:") && k !== "ceder:conjuntos"))).toEqual([]);
    expect(JSON.parse(window.localStorage.getItem("ceder:conjuntos") ?? '{"conjuntos":[]}').conjuntos).toEqual([]);
    expect(screen.getByRole("region", { name: "Boas-vindas" })).toBeTruthy();
    passarPelasBoasVindas("Evento");
    confirmarCriacao();
    pularPrimeirosPassos();
    sairParaOInicio();
    expect(document.querySelector(".tela--inicio")).toBeTruthy();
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

    expect(titulo()).toBe("Como o grupo te chama?");
    expect(botoes()).toEqual(["Começar"]);
    expect(screen.getByText("Começar").disabled).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: "Seu nome" }), { target: { value: "Bia" } });
    clicar("Começar");

    expect(titulo()).toBe("Boas-vindas à CEDER");
    expect(botoes()).toEqual(["Voltar", "Continuar"]);
    clicar("Voltar");
    expect(screen.getByRole("textbox", { name: "Seu nome" }).value).toBe("Bia");
    clicar("Começar");
    clicar("Continuar");

    expect(titulo()).toBe("Tudo é um conjunto");
    expect(botoes()).toEqual(["Voltar", "Confirmar"]);
    expect(within(regiao()).getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByText("Confirmar").disabled).toBe(true);
    clicar("Temporada");
    clicar("Confirmar");
    expect(screen.getByText("Criar temporada")).toBeTruthy();

    clicar("Voltar");
    expect(titulo()).toBe("Tudo é um conjunto");
    expect(within(regiao()).getByRole("radio", { name: /Temporada/ }).getAttribute("aria-checked")).toBe("true");
    clicar("Evento");
    clicar("Confirmar");
    confirmarCriacao();
    expect(etapaAtual()).toBe("Despesas");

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
    expect(convite.compareDocumentPosition(document.querySelector(".mensagem-do-saldo")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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
      expect(Boolean(within(cabecalho).queryByRole("button", { name: "Notificações" }))).toBe(aba !== "Perfil");
      fireEvent.click(within(cabecalho).getByRole("button", { name: "Voltar" }));
      expect(document.querySelector(".tela--inicio")).toBeTruthy();
    }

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
    expect(screen.getByText(/Todos moram aqui o mês inteiro/)).toBeTruthy();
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
    expect(screen.queryByText("Compartilhada")).toBeNull();
    clicar("Continuar");
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Criar moradia");
    expect([...container.querySelectorAll(".formulario .rotulo")].map((r) => r.textContent).slice(0, 2)).toEqual(["Categoria da moradia", "Nome"]);
    expect(screen.queryByText("Como quer dividir o uso comum?")).toBeNull();
    expect(screen.getByText("amig@s, casal, família")).toBeTruthy();
    expect(screen.getByText("república, coliving, flat dividido")).toBeTruthy();
    const radios = [...container.querySelectorAll(".opcao-radio")];
    expect(radios).toHaveLength(2);
    expect(radios.filter((r) => r.querySelector(".selo-gratis"))).toHaveLength(1);
    expect(screen.getByRole("radio", { name: /^Familiar/ }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByText("Compartilhada"));
    expect(screen.getByRole("radio", { name: /^Compartilhada/ }).getAttribute("aria-checked")).toBe("true");
    confirmarCriacao();
    pularPrimeirosPassos();
    expect(document.querySelector(".quadro-do-saldo")).toBeTruthy();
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
    expect(document.querySelector(".sobrescrito")).toBeNull();
    expect(document.querySelector(".cabecalho-conjunto .avatar")).toBeNull();
    const topo = document.querySelector(".topo-do-conjunto");
    expect(topo.querySelector(".cabecalho-conjunto") && topo.querySelector(".menu-do-conjunto")).toBeTruthy();
    expect(document.querySelector(".cabecalho-conjunto").textContent).not.toMatch(/\d+ pessoas?/);
    expect([...document.querySelectorAll(".menu-do-conjunto__secao")].map((b) => b.textContent)).toEqual([
      "Painel",
      "Agenda",
      "Pessoas",
    ]);
    expect(document.querySelector(".menu-do-conjunto svg")).toBeNull();
    expect(document.querySelector(".barra-inferior")).not.toBeNull();
    expect(document.querySelector(".titulo-do-periodo__texto").textContent).toMatch(/^[A-Z][a-zç]+\/\d{4}$/);
    fireEvent.click(screen.getByRole("button", { name: "Configurar período" }));
    expect(screen.getByRole("dialog", { name: "Configurar período" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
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
    const teclas = [...document.querySelectorAll(".adicionar-pessoa__opcoes .opcao-pessoa")].map((b) => b.textContent);
    expect(teclas).toEqual(["Link", "QR code", "Contato", "Convidado"]);
    expect(screen.getByRole("button", { name: "Convidado" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.change(screen.getByPlaceholderText("Nome do convidado"), { target: { value: "Bia" } });
    clicar("Adicionar");
    const campoDoNome = screen.getByPlaceholderText("Nome do convidado");
    expect(mais.getAttribute("aria-expanded")).toBe("true");
    expect(campoDoNome.value).toBe("");
    expect(document.activeElement).toBe(campoDoNome);
    fireEvent.click(screen.getByRole("button", { name: "Contato" }));
    fireEvent.change(screen.getByPlaceholderText("@ do contato"), { target: { value: "@caio" } });
    clicar("Adicionar");
    const rostos = screen.getByRole("list", { name: "Pessoas do conjunto" });
    expect([...rostos.querySelectorAll(".avatar")].map((a) => a.textContent).slice(1)).toEqual(["B", "C"]);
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
    expect(within(screen.getByRole("dialog", { name: "Lançar despesa" })).queryByRole("radiogroup", { name: "Tipo de despesa" })).toBeNull();
  });
});

describe("na Multi, cada pessoa marca a própria estadia ou os próprios dias fora", () => {
  it("a escolha fica em Configurar › Preferências, num modal, e não na seção Agenda", () => {
    criar("Multi");
    clicar("Pessoas");
    clicar("Convidado");
    fireEvent.change(screen.getByPlaceholderText("Nome do convidado"), { target: { value: "Bia" } });
    clicar("Adicionar");
    clicar("Agenda");
    expect(screen.queryByText("Eu marco na agenda")).toBeNull();
    voltarAoPainel();
    configurar();
    expect(screen.queryByRole("radio")).toBeNull();
    clicar("Preferências");
    expect(screen.getByText("Você marca a sua estadia")).toBeTruthy();
    fireEvent.click(screen.getByText("Agenda"));
    const modal = screen.getByRole("dialog", { name: "Agenda" });
    const opcao = (nome) => within(modal).getByRole("radio", { name: new RegExp(`^${nome}`) });
    expect(opcao("Estadia").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(opcao("Falta"));
    expect(opcao("Falta").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(within(modal).getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Você marca a sua falta")).toBeTruthy();
    voltarAoPainel();
    clicar("Agenda");
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    expect(screen.getByRole("combobox", { name: "Estadia no dia" })).toBeTruthy();
    fireEvent.click(screen.getByRole("combobox", { name: "Falta no dia" }));
    expect(screen.getAllByRole("option").filter((o) => !/Selecionar todos/.test(o.textContent))).toHaveLength(1);
  });

  it("a moradia não oferece a escolha: marca sempre os dias fora", () => {
    abrirRepublica();
    clicar("Agenda");
    expect(screen.queryByText("Eu marco na agenda")).toBeNull();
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
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    expect(screen.queryByText("Período do fechamento")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    clicar("Ver saldos");
    expect(screen.getByRole("region", { name: "Acertos" })).toBeTruthy();
    voltarAoPainel();

    clicar("Agenda");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(temBarra()).toBe(true);
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    const nomeDoDia = { name: /^[A-ZÀ-Ú][\wà-ú-]+, \d+ de [a-zç]+$/ };
    const naPagina = () => screen.queryByRole("region", nomeDoDia);
    const doDia = () => screen.queryByRole("dialog", nomeDoDia);
    expect(document.querySelector(".agenda-dia--hoje .agenda-dia__circulo")).toBeTruthy();
    expect(doDia()).toBeNull();
    expect(temBarra()).toBe(false);
    expect(within(naPagina()).getByText("Quem não dormiu em casa nesta noite")).toBeTruthy();
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    expect(naPagina()).toBeNull();
    expect(document.querySelector(".agenda-dia__circulo")).toBeNull();
    expect(temBarra()).toBe(true);
    fireEvent.click(document.querySelector(".agenda-dia--hoje"));
    clicar("Novo lançamento");
    const botoes = within(doDia()).getByRole("group", { name: "Lançar neste dia" });
    expect(within(botoes).getAllByRole("button").map((b) => b.textContent)).toEqual(["Despesa", "Registro", "Lembrete"]);
    fireEvent.click(within(doDia()).getByRole("button", { name: "Fechar" }));
    expect(doDia()).toBeNull();
    fireEvent.click(within(document.querySelector(".cabecalho-conjunto")).getByRole("button", { name: "Lançar no dia" }));
    fireEvent.click(within(doDia()).getByRole("button", { name: "Lembrete" }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    fireEvent.change(screen.getByRole("textbox", { name: "Texto da nota" }), { target: { value: "Regar as plantas" } });
    clicar("Lançar nota");
    fireEvent.click(within(screen.getByRole("dialog", { name: "Lançar lembrete" })).getByRole("button", { name: "Fechar" }));
    expect(doDia()).toBeNull();
    expect(within(naPagina()).getByText("Regar as plantas")).toBeTruthy();
    clicar("Mostrar legenda");
    expect(within(document.querySelector(".legenda-agenda")).getByText("Registro")).toBeTruthy();
    clicar("Ocultar legenda");
    expect(screen.queryByText("Ocultar legenda")).toBeNull();
    clicar("Mostrar legenda");
    expect(screen.getByText("Ocultar legenda")).toBeTruthy();
    expect(screen.queryByText(/Tarefa/)).toBeNull();
    voltarAoPainel();

    operar("Lançar", "Lembrete");
    expect(screen.getByRole("dialog", { name: "Lançar lembrete" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    operar("Ver", "Registros");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Registros");
  });

  it("Lançar lembretes: abas Lista | Nota, sucesso, e o lembrete aparece em Ver lembretes", () => {
    abrirRepublica();
    abaDoPainel("Lembretes");
    clicar("Lançar lembretes");
    const tipos = within(screen.getByRole("radiogroup", { name: "Tipo de lembrete" })).getAllByRole("radio");
    expect(tipos.map((el) => el.textContent)).toEqual(["Lista", "Nota"]);
    expect(tipos[1].getAttribute("aria-checked")).toBe("true");
    fireEvent.click(tipos[0]);
    expect(screen.queryByText(/^Sucesso/)).toBeNull();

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

    fireEvent.click(screen.getByRole("radio", { name: "Nota" }));
    clicar("Lançar nota");
    expect(screen.getByText("Escreva a nota.")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Texto da nota" }), {
      target: { value: "Senha do wi-fi: ceder123" },
    });
    clicar("Lançar nota");

    fireEvent.click(screen.getByRole("button", { name: "Ver lembretes" }));
    expect(screen.getByRole("heading", { name: "Lembretes" })).toBeTruthy();
    expect(screen.getByText("Feira")).toBeTruthy();
    expect(screen.getByText("Senha do wi-fi: ceder123")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Notas" }));
    expect(screen.queryByText("Feira")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Listas" }));
    const linha = screen.getByText("Feira").closest(".linha-despesa");
    expect(linha.querySelector(".tipo-despesa").textContent).toBe("lista");
    fireEvent.click(screen.getByText("Feira"));
    expect(screen.getByRole("heading", { name: noCabecalho("Feira") })).toBeTruthy();
    expect(screen.getByText("Lançado por")).toBeTruthy();
    expect(screen.getByText("Lançado em")).toBeTruthy();
    expect(acaoDoLancamento("Editar")).toBeTruthy();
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
    const pessoas = screen.getByRole("region", { name: "Pessoas" });
    expect(pessoas.querySelectorAll(".linha-membro").length).toBeGreaterThan(0);
    expect(pessoas.textContent).toMatch(/\d+ dias/);
    expect(pessoas.textContent).not.toMatch(/em casa|fora de/);

    irPara("Itens");
    const itens = screen.getByRole("region", { name: "Itens" });
    expect(within(itens).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Todos", "Faturados"]);

    irPara("Despesas");
    const despesas = screen.getByRole("region", { name: "Despesas" });
    expect(within(despesas).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Avulsas", "Recorrentes", "Registradas"]);

    irPara("Agenda");
    expect(screen.getByRole("region", { name: "Agenda" })).toBeTruthy();

    irPara("Fechar");
    expect([...document.querySelectorAll(".subetapas button")].map((b) => b.textContent.trim())).toEqual([
      "Quem cede",
      "Divisão",
      "Transferências",
      "Exportar",
    ]);
    expect(screen.getByRole("region", { name: "Quem cede" })).toBeTruthy();
    expect(screen.queryByText(/uso comum/)).toBeNull();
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
    fireEvent.click(within(aviso()).getByRole("button", { name: "Cancelar" }));
    expect(aviso()).toBeNull();
    expect(document.querySelector(".etapas")).toBeNull();
    voltarAoPainel();
    fecharContas();
    expect(document.querySelector(".etapas")).toBeTruthy();
    irPara("Despesas");
    expect(aviso()).toBeNull();
    const proximo = () => document.querySelector(".rodape-fixo .botao:last-child").textContent;
    while (proximo() !== "Transferências") {
      continuar(document);
      expect(screen.queryByRole("dialog")).toBeNull();
    }
    expect(screen.getByText(/Fica de fora, porque ninguém pagou ainda: Carvão/)).toBeTruthy();
    continuar(document);
    const segundo = screen.getByRole("dialog", { name: "Acertar o conjunto?" });
    expect(segundo.textContent).toMatch(/o evento se encerra/);
    fireEvent.click(within(segundo).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("region", { name: "Divisão" })).toBeTruthy();
    acertarDeVez();
    expect(screen.getByRole("region", { name: "Transferências" })).toBeTruthy();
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
      fireEvent.click(within(screen.getByRole("region", { name: "Acertos" })).getByRole("button", { name: "Conjunto" }));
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

  it("a régua do uso comum se muda em Configurar conjunto › Preferências, não nos três pontos; no evento não há", () => {
    abrirRepublica();
    noMenu("Configurar conjunto");
    clicar("Preferências");
    fireEvent.click(screen.getByText("Uso comum"));
    const regua = () => screen.getByRole("region", { name: "Régua do uso comum" });
    expect(within(regua()).queryByRole("slider")).toBeNull();
    fireEvent.click(within(regua()).getByRole("radio", { name: /^Livre/ }));
    fireEvent.change(within(regua()).getByRole("slider"), { target: { value: "30" } });
    voltarAoPainel();
    noMenu("Configurar conjunto");
    clicar("Preferências");
    fireEvent.click(screen.getByText("Uso comum"));
    expect(within(regua()).getByRole("slider").value).toBe("30");
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();
    criar("Evento");
    noMenu("Configurar conjunto");
    clicar("Preferências");
    expect(screen.queryByText("Uso comum")).toBeNull();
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
  it("Lançar despesas: pasta Avulsa | Recorrente, os três jeitos e nada do que já foi lançado", () => {
    const rolouAte = [];
    const antes = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function () {
      rolouAte.push(this);
    };
    abrirRepublica();

    clicar("Lançar despesas");
    const modal = screen.getByRole("dialog", { name: "Lançar despesa" });
    expect(within(modal).getByRole("heading", { name: "Lançar despesa" })).toBeTruthy();
    expect(
      within(within(modal).getByRole("radiogroup", { name: "Tipo de despesa" }))
        .getAllByRole("radio")
        .map((b) => b.textContent),
    ).toEqual(["Avulsa", "Recorrente"]);
    for (const jeito of ["Escanear", "Importar", "Banco"]) expect(within(modal).getByText(jeito)).toBeTruthy();
    expect(screen.queryByText("Lançar manualmente")).toBeNull();
    expect(
      within(within(modal).getByRole("radiogroup", { name: "Tipo de despesa" }))
        .getAllByRole("radio")
        .map((b) => b.getAttribute("aria-checked")),
    ).toEqual(["true", "false"]);
    expect(modal.querySelector(".rodape-fixo .botao--largo").getAttribute("aria-disabled")).toBe("true");
    fireEvent.change(campo("Valor"), { target: { value: "30" } });
    expect(modal.querySelector(".rodape-fixo .botao--largo").getAttribute("aria-disabled")).toBe("false");
    fireEvent.change(campo("Valor"), { target: { value: "" } });
    expect([...modal.querySelectorAll(".rodape-fixo .botao")].map((b) => b.textContent)).toEqual(["Cancelar", "Lançar despesa"]);
    expect(modal.querySelector(".linha-despesa")).toBeNull();
    expect(screen.queryByText(/Despesas avulsas/)).toBeNull();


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
    expect(screen.getByRole("combobox", { name: "Categoria" }).getAttribute("aria-haspopup")).toBe("listbox");
    expect(modal.querySelector(".rodape-fixo .botao--largo").getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Calcular valor" }));
    const calc = screen.getByRole("dialog", { name: "Calculadora do valor" });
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
    const teclas = [...document.querySelectorAll(".teclado-divisao__tecla")].map((b) => b.getAttribute("aria-label"));
    const ordem = ["igual", "cotas", "percentual", "valor", "ajuste", "presença", "dias", "horas", "uso", "único"];
    expect(teclas).toEqual(ordem.filter((t) => teclas.includes(t)));
    expect(teclas.slice(0, 5)).toEqual(["igual", "cotas", "percentual", "valor", "ajuste"]);
    const unico = screen.getByRole("radio", { name: "único" });
    expect(unico.classList.contains("teclado-divisao__tecla--tracejada")).toBe(true);
    if (unico.getAttribute("aria-checked") !== "true") fireEvent.click(unico);
    expect(unico.getAttribute("aria-checked") === "true" || Boolean(screen.queryByText("Escolha quem pagou."))).toBe(true);
    if (unico.getAttribute("aria-checked") === "true") {
      expect(screen.getByText(/Quem pagou é o único que divide/)).toBeTruthy();
    }
    const rotulos = [...document.querySelectorAll(".formulario .rotulo")].map((el) => el.textContent);
    expect(rotulos.indexOf("Quem divide")).toBeLessThan(rotulos.indexOf("Como divide"));
    fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
    expect(screen.getByText("Escreva o valor da despesa.")).toBeTruthy();
    fireEvent.change(campo("Valor"), { target: { value: "42" } });
    fireEvent.click(document.querySelector(".rodape-fixo .botao--largo"));
    expect(screen.getByText(/Sucesso\./)).toBeTruthy();
    expect(rolouAte.some((el) => el.classList.contains("sucesso"))).toBe(true);
    Element.prototype.scrollIntoView = antes;
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    clicar("Ver despesa");
    expect(screen.queryByRole("dialog", { name: "Lançar despesa" })).toBeNull();
    expect(document.querySelector(".valor-do-lancamento").textContent).toBe("R$ 42,00");
  });

  it("a recorrente se lança pelo formulário da fatura", () => {
    abrirRepublica();
    clicar("Lançar despesas");
    fireEvent.click(screen.getByRole("radio", { name: "Recorrente" }));
    expect(screen.getByRole("radio", { name: "Luz" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Luz" }));
    const rotulos = [...document.querySelectorAll(".formulario .rotulo")].map((el) => el.textContent);
    expect(rotulos.indexOf("Quem divide")).toBeGreaterThan(-1);
    expect(rotulos.indexOf("Quem divide")).toBeLessThan(rotulos.indexOf("Como divide"));
    expect(screen.getByRole("button", { name: "Registros + régua" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Calculadora" }));
    const teclas = [...document.querySelectorAll(".teclado-divisao__tecla")].map((b) => b.getAttribute("aria-label"));
    expect(teclas).toEqual(["igual", "cotas", "percentual", "valor", "ajuste", "dias", "horas", "uso", "único"]);
    expect(screen.getByRole("combobox", { name: "Quem divide" }).getAttribute("aria-haspopup")).toBe("listbox");
    expect(screen.getByRole("combobox", { name: "Quem paga" }).getAttribute("aria-haspopup")).toBe("listbox");
    fireEvent.click(screen.getByRole("button", { name: "Registros + régua" }));
    fireEvent.change(campo("Energia elétrica"), { target: { value: "180" } });
    expect(rotulos[0]).toBe("Leitura do ciclo");
    const data = (nome) => screen.getByRole("textbox", { name: nome });
    const datas = ["Começo da leitura", "Fim da leitura", "Vencimento", "Pago"];
    for (const nome of datas) {
      expect(data(nome).value).toBe("");
      expect(data(nome).placeholder).toBe("dd/mm/aaaa");
    }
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
    clicar("Ver despesas");
    fireEvent.click(document.querySelector(`[data-chave="${vence.slice(0, 7)}"]`));
    clicar("Pendentes");
    expect([...document.querySelectorAll(".linha-despesa")].map((l) => l.textContent).join()).toMatch(/Luz/);
    clicar("Pagas");
    expect([...document.querySelectorAll(".linha-despesa")].map((l) => l.textContent).join()).not.toMatch(/Luz/);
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
    expect(abas).toEqual(["Todas", "Avulsas", "Recorrentes", "Registradas", "Pendentes", "Pagas", "Atrasadas"]);

    clicar("Pagas");
    expect([...document.querySelectorAll(".linha-despesa")].some((l) => l.textContent.includes("Pizza"))).toBe(true);
    expect([...document.querySelectorAll(".linha-despesa .ponto-da-despesa")].every((el) => el.getAttribute("aria-label") === "paga")).toBe(true);
    clicar("Pendentes");
    expect([...document.querySelectorAll(".linha-despesa")].some((l) => l.textContent.includes("Pizza"))).toBe(false);
    clicar("Atrasadas");
    expect([...document.querySelectorAll(".linha-despesa .ponto-da-despesa")].every((el) => el.getAttribute("aria-label") === "atrasada")).toBe(true);

    clicar("Recorrentes");
    expect([...document.querySelectorAll(".linha-despesa")].some((l) => l.textContent.includes("Pizza"))).toBe(false);
    clicar("Avulsas");
    const linha = document.querySelector(".linha-despesa");
    expect(linha.firstElementChild.getAttribute("aria-label")).toBe("paga");
    expect(linha.textContent).toMatch(/^Pizza.+ pagou (por igual|só para si)R\$\s60,00$/);
    expect(linha.querySelector(".status-despesa, .tipo-despesa")).toBeNull();

    fireEvent.change(busca, { target: { value: "zzz-nada" } });
    expect(screen.getByText("Nenhuma despesa com essa busca.")).toBeTruthy();
    fireEvent.change(busca, { target: { value: "PIZ" } });
    expect(document.querySelectorAll(".linha-despesa").length).toBe(1);

    fireEvent.click(document.querySelector(".linha-despesa"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("heading", { name: /Pizza/ })).toBeTruthy();
    {
      const dados = screen.queryByRole("button", { name: "Dados" });
      if (dados) fireEvent.click(dados);
    }
    expect(screen.getByText("Lançado por")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
    expect(screen.getAllByRole("menuitem").map((b) => b.textContent.trim())).toEqual(["Notificar", "Exportar recibo", "Editar", "Duplicar", "Excluir"]);
    fireEvent.click(acaoDoLancamento("Editar"));
    expect(screen.getByRole("heading", { name: /Editar despesa/ })).toBeTruthy();
    expect(campo("Nome").value).toMatch(/Pizza/);
    expect(screen.queryByText(/o que o conjunto gasta/i)).toBeNull();
  });
});

describe("o painel: período, anel e histórico", () => {
  it("a pasta do painel: Saldos, Despesas, Acertos e Relatórios, sem as teclas; e Configurar período", () => {
    abrirRepublica();
    expect(document.querySelector(".calculadora-do-conjunto")).toBeNull();
    const pasta = screen.getByRole("tablist", { name: "O dinheiro do conjunto" });
    expect(within(pasta).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Saldos", "Despesas", "Acertos", "Relatórios"]);
    expect(within(pasta).getByRole("tab", { selected: true }).textContent).toBe("Saldos");
    fireEvent.click(screen.getByRole("button", { name: "Mais opções" }));
    expect(screen.getAllByRole("menuitem").map((b) => b.textContent.trim())).toEqual(["Compartilhar", "Configurar conjunto", "Histórico"]);
    fireEvent.click(document.querySelector(".menu-pontos__fundo"));
    naPasta("Despesas");
    expect(screen.queryByPlaceholderText("Buscar despesas")).toBeNull();
    fireEvent.click(screen.getByText("Ver todas"));
    expect(screen.getByPlaceholderText("Buscar despesas")).toBeTruthy();
    const [ano, mes] = hojeISO().split("-");
    const curto = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"][Number(mes) - 1];
    expect(within(screen.getByRole("group", { name: "Mês" })).getByRole("button", { pressed: true }).textContent).toBe(`${curto}/${ano}`);
    fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    expect(screen.getByRole("tab", { name: "Despesas" }).getAttribute("aria-selected")).toBe("true");
    naPasta("Acertos");
    expect([...screen.getByRole("region", { name: "Acertos" }).querySelectorAll("strong")].map((b) => b.textContent)).toEqual([
      "Despesas",
      "Transferências",
      "Conjunto",
    ]);
    abaDoPainel("Período");
    const doPeriodo = screen.getByRole("dialog", { name: "Configurar período" });
    expect(doPeriodo.querySelector(".modal-do-periodo__resumo").textContent).toMatch(/^\d{2}\/\d{2} a \d{2}\/\d{2} · \d+ dias$/);
    expect(within(doPeriodo).getByRole("textbox", { name: "Primeiro dia do período" })).toBeTruthy();
    expect(within(doPeriodo).getByRole("group", { name: "Usar período de corte" })).toBeTruthy();
    expect(within(doPeriodo).queryByText(/O início não vai antes de/)).toBeNull();
    expect(within(doPeriodo).queryByText(/Ligue uma conta/)).toBeNull();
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
      naPasta("Acertos");
      return [...screen.getByRole("region", { name: "Acertos" }).querySelectorAll("strong")].map((b) => b.textContent);
    };
    criar("Evento");
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
    const cartao = (nome) => within(screen.getByRole("dialog", { name: "O que vamos criar?" })).getByText(nome).closest("button");
    expect([cartao("Despesa").disabled, cartao("Lembrete").disabled, cartao("Registro").disabled]).toEqual([false, false, true]);
    fireEvent.click(document.querySelector(".folha-fundo"));
    expect(noAcertar()).toEqual(["Despesas", "Transferências", "Conjunto"]);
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
    expect(screen.queryByPlaceholderText(/^Buscar/)).toBeNull();
    expect(screen.queryByRole("tab")).toBeNull();
    const acoes = [...document.querySelectorAll(".historico-do-conjunto .faixa-aviso strong:first-child")].map((el) => el.textContent);
    expect(acoes[0]).toMatch(/Gelo/);
    expect(acoes[acoes.length - 1]).toMatch(/criou o conjunto/);
  });

  it("Ver todos os lembretes tem a busca, o mês e as abas só deles, e o voltar cai no painel", () => {
    abrirRepublica();
    operar("Ver", "Lembretes");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Lembretes");
    expect(screen.getByPlaceholderText("Buscar lembretes")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Mês" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Notas" })).toBeTruthy();
    fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    expect(document.querySelector(".tela--painel")).toBeTruthy();
  });

  it("Relatórios: um só no evento, um por período nas casas; voltar de um relatório cai na mesma aba", () => {
    criar("Evento");
    expect(screen.queryByRole("region", { name: "Relatórios" })).toBeNull();
    naPasta("Relatórios");
    const caixas = within(screen.getByRole("region", { name: "Relatórios" })).getAllByRole("button");
    expect(caixas).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Ver todos os relatórios" })).toBeTruthy();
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
    naPasta("Relatórios");
    fireEvent.click(within(screen.getByRole("region", { name: "Relatórios" })).getByText("vigente").closest("button"));
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Painel › Relatório");
    fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    expect(screen.getByRole("tab", { name: "Relatórios" }).getAttribute("aria-selected")).toBe("true");
  });

  it("a aba Despesas mostra só as três últimas, da mais nova para a mais velha", () => {
    criar("Evento");
    for (const n of [1, 2, 3, 4, 5, 6]) {
      lancarAvulsa("10", `Gelo ${n}`);
      voltarAoPainel();
    }
    naPasta("Despesas");
    const linhas = () => [...document.querySelectorAll(".linha-despesa strong:first-child")].map((l) => l.textContent).filter((t) => t.includes("Gelo"));
    expect(linhas()).toHaveLength(3);
    fireEvent.click(screen.getByText("Ver todas"));
    expect(linhas()).toHaveLength(6);
  });

  it("Ver todos em Relatórios: busca, o ano, e a pasta Período | Análise", () => {
    criar("Evento");
    lancarAvulsa("80", "Gelo");
    voltarAoPainel();
    naPasta("Relatórios");
    fireEvent.click(screen.getByRole("button", { name: "Ver todos os relatórios" }));
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Relatórios");
    expect(within(screen.getByRole("group", { name: "Ano" })).getByRole("button", { pressed: true }).textContent).toMatch(/^\d{4}$/);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Período", "Análise"]);
    const busca = screen.getByPlaceholderText("Buscar relatórios");
    expect(screen.getByText("1 relatório")).toBeTruthy();
    fireEvent.change(busca, { target: { value: "zzz" } });
    expect(screen.getByText("Nenhum relatório com essa busca.")).toBeTruthy();
    fireEvent.change(busca, { target: { value: "" } });
    fireEvent.click(screen.getByRole("tab", { name: "Análise" }));
    for (const quadro of ["Por período", "Por pessoa", "Maiores despesas"]) {
      expect(screen.getByRole("region", { name: quadro }).textContent).toMatch(/80,00/);
    }
    fireEvent.change(busca, { target: { value: "gelo" } });
    expect(screen.getByRole("region", { name: "Maiores despesas" }).textContent).toMatch(/Gelo/);
    expect(screen.queryByRole("region", { name: "Por pessoa" })).toBeNull();
    fireEvent.change(busca, { target: { value: "" } });
    fireEvent.click(screen.getByRole("tab", { name: "Período" }));
    fireEvent.click(document.querySelector(".linha-despesa"));
    expect(document.querySelector(".detalhe-do-periodo")).toBeTruthy();
    fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    expect(screen.getByRole("tab", { name: "Período" }).getAttribute("aria-selected")).toBe("true");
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
      expect(/nenhuma falta|nenhum dia de estadia/.test(impresso)).toBe(comDias);
      cleanup();
      window.localStorage.clear();
      jaConheceACeder();
    }
  });
});

describe("Configurar conjunto e a seção Itens", () => {
  it("Configurar fica nos três pontos, sem engrenagem nem sino no topo do painel", () => {
    abrirRepublica();
    const topo = document.querySelector(".cabecalho-conjunto");
    const rotulos = [...topo.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    expect(rotulos).toEqual(["Voltar", "Configurar conjunto", "Mais opções"]);
    expect(topo.querySelector("h1")).not.toBeNull();
    expect(screen.queryByText(/Movimentação atual/)).toBeNull();
    configurar();
    expect(temBarra()).toBe(false);
    expect(screen.getByText("Nome")).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "Itens" })).toBeNull();
    const cabecalho = document.querySelector(".cabecalho-conjunto");
    expect(cabecalho.querySelector("h2").textContent).toBe("Configurar conjunto");
    expect(within(cabecalho).queryByRole("button", { name: "Notificações" })).toBeNull();
  });

  it("Configurar tem Geral | Preferências: Categorias em todo conjunto; Itens e a régua, só onde existem", () => {
    const menu = () => screen.getByRole("navigation", { name: "O que configurar" });
    abrirRepublica();
    configurar();
    expect([...menu().querySelectorAll("button")].map((b) => [b.textContent, b.getAttribute("aria-current")])).toEqual([
      ["Geral", "page"],
      ["Preferências", null],
    ]);
    expect(screen.queryByText("Categorias")).toBeNull();
    clicar("Preferências");
    expect(screen.queryByText("Apagar conjunto")).toBeNull();
    expect([...document.querySelectorAll(".linha-solta strong")].map((s) => s.textContent)).toEqual(["Categorias", "Itens", "Uso comum"]);
    expect(screen.queryByRole("region", { name: "Régua do uso comum" })).toBeNull();
    clicar("Itens");
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Itens");
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();
    criar("Evento");
    configurar();
    clicar("Preferências");
    expect([...document.querySelectorAll(".linha-solta strong")].map((s) => s.textContent)).toEqual(["Categorias"]);
    expect(screen.queryByRole("region", { name: "Régua do uso comum" })).toBeNull();
  });

  it("na moradia, Itens é onde ficam os aparelhos que geram registros", () => {
    abrirRepublica();
    abrirItens();
    expect(screen.getByRole("heading", { name: noCabecalho("Itens") })).toBeTruthy();
    expect(screen.queryByText(/o que o conjunto gasta/i)).toBeNull();
    expect(screen.queryByText("Nome")).toBeNull();
    const aba = (nome) => fireEvent.click(screen.getByRole("tab", { name: nome }));
    const rol = () => [...document.querySelectorAll(".pasta .linha-despesa")].map((l) => l.textContent);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Todos", "Faturados"]);
    expect(document.querySelector(".texto-apoio").textContent).toMatch(/algo que chega em conta, como um eletrodoméstico/);
    expect(document.querySelector(".texto-apoio").textContent).not.toMatch(/Tabelado/);
    expect(screen.getByText("Nenhum item ainda.")).toBeTruthy();
    abrirFicha();
    expect(fichaDoItem().queryByRole("radiogroup", { name: "Tipo de item" })).toBeNull();
    confirmarItem();
    const nome = () => fichaDoItem().getByLabelText("Nome");
    naLista("🧺 Máquina de lavar");
    expect(nome().value).toBe("Máquina de lavar");
    fireEvent.click(fichaDoItem().getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Nenhum item ainda.")).toBeTruthy();
    abrirFicha();
    naLista("🧺 Máquina de lavar");
    fireEvent.click(fichaDoItem().getByRole("button", { name: "por hora" }));
    confirmarItem();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(rol()).toEqual(["🧺Máquina de lavarfaturado por hora · luz e água · incompleto"]);
    abrirFicha();
    fireEvent.click(fichaDoItem().getByRole("combobox", { name: "Tipo" }));
    fireEvent.change(fichaDoItem().getByRole("combobox", { name: "Tipo" }), { target: { value: "Secadora" } });
    fireEvent.click(fichaDoItem().getByText("Criar “Secadora”"));
    expect(nome().value).toBe("Secadora");
    expect(fichaDoItem().getByRole("combobox", { name: "Tipo" }).value).toBe("🔌 Secadora");
    confirmarItem();
    expect(rol().map((t) => t.split("faturado")[0])).toEqual(["🧺Máquina de lavar", "🔌Secadora"]);
    abrirFicha();
    fireEvent.change(nome(), { target: { value: "secadora" } });
    expect(fichaDoItem().getByText(/já tem um item com o nome secadora/)).toBeTruthy();
    naLista("🧊 Geladeira");
    expect(nome().value).toBe("secadora");
    fireEvent.click(fichaDoItem().getByRole("button", { name: "Fechar" }));
    aba("Faturados");
    expect(rol()).toHaveLength(2);
    fireEvent.click(document.querySelector(".pasta .linha-despesa"));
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
  it("o alfinete ao lado do título lança o lembrete; o de hoje entra como post-it e leva a ele", () => {
    criar("Evento");
    const vazio = document.querySelector(".quadro-do-dia");
    expect(vazio.textContent).toBe("Nenhum lembrete fixado");
    expect(within(vazio).queryByRole("button")).toBeNull();
    expect([...document.querySelectorAll(".titulo-secao__acao")].map((b) => b.nextElementSibling.textContent)).toContain("Lembretes");
    fireEvent.click(within(document.querySelector(".titulo-secao")).getByRole("button", { name: "Lançar lembrete" }));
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

  it("só o lembrete fixado vai ao quadro; o Ver mais aparece passando de três bilhetes", () => {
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
    const cheio = (n) => `Fixado ${n} `.padEnd(50, "x");
    for (const n of [1, 2, 3]) lancarNota(cheio(n), true);
    expect(quadro().querySelectorAll(".post-it")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Ver mais lembretes fixados" })).toBeNull();
    lancarNota(cheio(4), true);
    expect(quadro().querySelectorAll(".post-it")).toHaveLength(3);
    expect([...quadro().querySelector(".post-it").children].map((el) => el.className)).toEqual(["post-it__titulo", "post-it__autor"]);
    expect([...quadro().nextElementSibling.children].map((b) => b.textContent)).toEqual(["Ver mais", "Ver todos"]);
    fireEvent.click(screen.getByRole("button", { name: "Ver mais lembretes fixados" }));
    expect(quadro().querySelectorAll(".post-it")).toHaveLength(4);
  });

  it("o painel não tem Recente: depois da pasta, o título Lembretes e o quadro", () => {
    criar("Evento");
    lancarAvulsa("30");
    voltarAoPainel();
    expect(document.querySelector(".recente")).toBeNull();
    expect(screen.queryByText("Recente")).toBeNull();
    const titulo = [...document.querySelectorAll(".titulo-secao__texto")].find((h) => h.textContent === "Lembretes");
    expect(titulo).toBeTruthy();
    const ordem = [document.querySelector(".pasta-do-painel"), titulo, document.querySelector(".quadro-do-dia")];
    for (let i = 1; i < ordem.length; i++) {
      expect(ordem[i - 1].compareDocumentPosition(ordem[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    noMenu("Histórico");
    expect(document.querySelector(".historico-do-conjunto")).toBeTruthy();
  });

  it("o lápis do período só aparece para o administrador", () => {
    abrirRepublica();
    expect(screen.getByRole("button", { name: "Configurar período" })).toBeTruthy();
    clicar("Pessoas");
    clicar("Convidado");
    fireEvent.change(screen.getByPlaceholderText("Nome do convidado"), { target: { value: "Bia" } });
    clicar("Adicionar");
    fireEvent.click(screen.getByRole("button", { name: "Opções de Bia" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Tornar admin" }));
    expect(document.querySelectorAll(".selo-admin").length).toBe(2);
    clicar("Painel");
    expect(screen.getByRole("button", { name: "Configurar período" })).toBeTruthy();
    clicar("Pessoas");
    fireEvent.click(document.querySelector('.linha-membro [aria-label^="Opções de"]'));
    fireEvent.click(screen.getByRole("menuitem", { name: "Remover admin" }));
    fireEvent.click(screen.getByRole("button", { name: "Opções de Bia" }));
    expect(screen.queryByRole("menuitem", { name: /admin/ })).toBeNull();
    clicar("Painel");
    expect(document.querySelector(".titulo-do-periodo__texto")).toBeTruthy();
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
    const abas = [...document.querySelectorAll(".filtro__opcao")].map((el) => el.textContent);
    expect(abas).toEqual(["Tudo", "Despesas", "Registros", "Lembretes"]);
    expect(screen.getByLabelText("1 atrasada")).toBeTruthy();
    const aba = (nome) => screen.getByRole("tab", { name: nome });
    expect(aba("Tudo").getAttribute("aria-selected")).toBe("true");
    fireEvent.click(aba(/Despesas/));
    expect(aba(/Despesas/).getAttribute("aria-selected")).toBe("true");
    expect(screen.getAllByText(/atrasada/).length).toBeGreaterThan(0);
    expect(document.querySelector(".linha-evento--atraso .linha-conjunto__textos > span").textContent).toBe(ficha.nome);
  });
});

describe("antes do período e equipamentos", () => {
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
    fireEvent.click(fichaDoItem().getByRole("radio", { name: "Tabelado" }));
    naLista("🚤 Embarcação");
    fireEvent.change(fichaDoItem().getByRole("textbox", { name: "Cada hora custa" }), { target: { value: "180" } });
    fireEvent.click(fichaDoItem().getByRole("checkbox", { name: "por dia" }));
    fireEvent.change(fichaDoItem().getByRole("textbox", { name: "Cada dia custa" }), { target: { value: "900" } });
    confirmarItem();
    abrirFicha();
    naLista("❄️ Ar-condicionado");
    confirmarItem();
    const rol = [...document.querySelectorAll(".pasta .linha-despesa")];
    expect(rol.map((l) => l.textContent)).toEqual(["❄️Ar-condicionadofaturado por hora · luz · incompleto", "🚤Embarcaçãotabelado R$ 900,00 por dia · R$ 180,00 por hora"]);
    expect(document.querySelector(".texto-apoio").textContent).toMatch(/Faturado.*Tabelado/);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Todos", "Tabelados", "Faturados"]);
    const naAba = (nome) => {
      fireEvent.click(screen.getByRole("tab", { name: nome }));
      return [...document.querySelectorAll(".pasta .linha-despesa strong")].map((l) => l.textContent);
    };
    expect(naAba("Faturados")).toEqual(["❄️Ar-condicionado"]);
    expect(naAba("Tabelados")).toEqual(["🚤Embarcação"]);
    fireEvent.click(document.querySelector(".pasta .linha-despesa"));
    expect(dadosDoItem()["Cada hora custa"]).toBe("R$ 180,00");
    noMenuDoItem("Editar");
    expect(screen.getByText("Cada dia custa")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "por hora" }));
    expect(screen.queryByText("Cada hora custa")).toBeNull();
    for (const secao of ["Quem paga", "Como divide"]) expect(screen.queryByText(secao)).toBeNull();
    cleanup();
    window.localStorage.clear();
    jaConheceACeder();

    abrirRepublica();
    abrirItens();
    expect(screen.queryByRole("tab", { name: "Tabelados" })).toBeNull();
    abrirFicha();
    expect(fichaDoItem().queryByRole("radio", { name: "Tabelado" })).toBeNull();
    fireEvent.click(fichaDoItem().getByRole("combobox", { name: "Tipo" }));
    expect(fichaDoItem().queryByRole("option", { name: /Embarcação/ })).toBeNull();
  });
});

describe("a moeda do conjunto", () => {
  it("um conjunto em dólar escreve tudo em US$, e o saldo soma por moeda", () => {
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
    expect(screen.getByRole("radio", { name: "valor" }).textContent).toContain("US$");
    voltarAoPainel();
    expect(document.querySelector(".valor-anel").textContent).toBe("US$ 90,00");
    configurar();
    expect(document.querySelector('[aria-label="Moeda do conjunto"]').textContent).toBe("🇺🇸 Dólar americano (US$)");

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    sairParaOInicio();
    expect(document.querySelector(".mensagem-do-saldo").textContent).toContain("US$");
    fireEvent.click(document.querySelector(".mensagem-do-saldo"));
    const seletor = screen.getByRole("combobox", { name: "Moeda do saldo" });
    expect([...seletor.options].map((o) => o.value)).toEqual(["USD"]);
  });
});

describe("o cabeçalho das telas do conjunto", () => {
  const subtitulo = () => document.querySelector(".cabecalho-conjunto h2").textContent;

  it("é o nome do conjunto e 'Seção › Subseção', e a subseção segue a aba", () => {
    abrirRepublica();
    const nome = document.querySelector(".cabecalho-conjunto h1").textContent;
    clicar("Lançar despesas");
    expect(screen.getByRole("dialog", { name: "Lançar despesa" }).querySelector(".cabecalho-conjunto")).toBeNull();
    voltarAoPainel();
    operar("Ver", "Registros");
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe(nome);
    expect(subtitulo()).toBe("Registros");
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

  it("Buscar conjunto filtra a lista ali mesmo; sem achar, leva o termo para a busca geral", () => {
    abrirRepublica();
    sairParaOInicio();
    irAConjuntos();
    const nome = document.querySelector(".linha-conjunto strong").textContent;
    const campoDaBusca = screen.getByRole("searchbox", { name: "Buscar conjunto" });
    fireEvent.change(campoDaBusca, { target: { value: nome.slice(0, 4).toUpperCase() } });
    expect(document.querySelectorAll(".linha-conjunto")).toHaveLength(1);
    fireEvent.change(campoDaBusca, { target: { value: "zzz" } });
    expect(document.querySelector(".linha-conjunto")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Buscar também em/ }));
    expect(screen.getByRole("searchbox", { name: "Buscar em todos os conjuntos" }).value).toBe("zzz");
    expect(screen.getByText("Nada encontrado com “zzz”.")).toBeTruthy();
  });
});

describe("a busca geral do Início", () => {
  const campoGeral = () => screen.getByRole("searchbox", { name: "Buscar em todos os conjuntos" });
  const grupos = () => [...document.querySelectorAll(".achados")].map((g) => g.getAttribute("aria-label"));
  const naBusca = () => {
    abrirRepublica();
    for (const n of [1, 2, 3, 4]) {
      lancarAvulsa("33", `Pão de queijo ${n}`);
      voltarAoPainel();
    }
    mexer((e) => {
      e.moradores[0].nome = "Paola";
    });
    sairParaOInicio();
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
  };

  it("vazia, oferece os conjuntos; um termo acha tudo junto, por tipo, e a pastilha mostra um tipo inteiro", () => {
    naBusca();
    expect(grupos()).toEqual(["Conjuntos recentes"]);
    expect(screen.queryByRole("tablist")).toBeNull();
    fireEvent.change(campoGeral(), { target: { value: "pa" } });
    expect(grupos()).toEqual(["Despesas", "Pessoas"]);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Tudo", "Despesas (4)", "Pessoas (1)"]);
    expect(within(screen.getByRole("region", { name: "Despesas" })).getAllByText(/^Pão de queijo/)).toHaveLength(3);
    fireEvent.click(screen.getByText("Ver mais"));
    expect(grupos()).toEqual(["Despesas"]);
    expect(screen.getAllByText(/^Pão de queijo/)).toHaveLength(4);
  });

  it("o voltar de um achado, ou do conjunto achado, cai na busca como estava; o seguinte, no Início", () => {
    naBusca();
    fireEvent.change(campoGeral(), { target: { value: "queijo 2" } });
    fireEvent.click(screen.getByText("Pão de queijo 2"));
    expect(screen.getByRole("heading", { name: noCabecalho("Pão de queijo 2") })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(campoGeral().value).toBe("queijo 2");
    fireEvent.change(campoGeral(), { target: { value: "" } });
    fireEvent.click(document.querySelector(".linha-achado"));
    expect(document.querySelector(".tela--painel")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(document.querySelector(".tela--inicio")).toBeTruthy();
  });
});

describe("a barra de baixo do conjunto", () => {
  const barraDoConjunto = () => document.querySelector(".menu-do-conjunto");

  it("o menu de cima tem Painel, Agenda e Pessoas; embaixo, a barra do app", () => {
    abrirRepublica();
    const secoes = [...barraDoConjunto().querySelectorAll(".menu-do-conjunto__secao")].map((b) => b.textContent);
    expect(secoes).toEqual(["Painel", "Agenda", "Pessoas"]);
    expect(document.querySelector(".barra-inferior__aba--ativa").textContent).toBe("Conjuntos");

    const nome = document.querySelector(".cabecalho-conjunto h1").textContent;
    for (const secao of ["Pessoas", "Agenda"]) {
      fireEvent.click(within(barraDoConjunto()).getByText(secao));
      expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe(nome);
      expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe(secao);
      expect(document.querySelector(".barra-inferior")).not.toBeNull();
    }

    fireEvent.click(within(barraDoConjunto()).getByText("Pessoas"));
    expect(screen.getByText("Adicionar pessoa")).toBeTruthy();
    fireEvent.click(within(barraDoConjunto()).getByText("Painel"));
    expect(document.querySelector(".quadro-do-saldo")).toBeTruthy();
    fireEvent.click(within(barraDoConjunto()).getByText("Agenda"));
    expect(screen.getByText("Mostrar legenda")).toBeTruthy();
    for (const secao of ["Agenda", "Painel"]) {
      fireEvent.click(within(barraDoConjunto()).getByText(secao));
      fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
      expect(document.querySelector(".barra-inferior")).not.toBeNull();
      expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Conjuntos");
      fireEvent.click(document.querySelector(".linha-conjunto"));
    }
  });

  it("o voltar de uma seção da barra de baixo cai na última tela, também dentro de um conjunto", () => {
    abrirRepublica();
    const nome = document.querySelector(".cabecalho-conjunto h1").textContent;
    const naBarra = (secao) => fireEvent.click(within(document.querySelector(".barra-inferior")).getByText(secao));
    const voltar = () => fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    const titulo = () => document.querySelector(".cabecalho-conjunto h1").textContent;
    naPasta("Acertos");
    for (const secao of ["Conjuntos", "Atividade", "Perfil"]) {
      naBarra(secao);
      expect(titulo()).toBe(secao);
      voltar();
      expect(titulo()).toBe(nome);
      expect(screen.getByRole("tab", { name: "Acertos" }).getAttribute("aria-selected")).toBe("true");
    }
    fireEvent.click(within(barraDoConjunto()).getByText("Agenda"));
    naBarra("Atividade");
    naBarra("Perfil");
    voltar();
    expect(titulo()).toBe("Atividade");
    voltar();
    expect(titulo()).toBe(nome);
    expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe("Agenda");
    naBarra("Início");
    naBarra("Atividade");
    expect(titulo()).toBe("Atividade");
    voltar();
    expect(document.querySelector(".barra-inferior__aba--ativa").textContent).toBe("Início");
    naBarra("Conjuntos");
    fireEvent.click(document.querySelector(".linha-conjunto"));
    voltar();
    expect(titulo()).toBe("Conjuntos");
    voltar();
    expect(document.querySelector(".barra-inferior__aba--ativa").textContent).toBe("Início");
  });

  it("a barra some com um modal aberto e nas telas de dentro; o “+” lança direto no conjunto aberto", () => {
    abrirRepublica();
    operar("Lançar", "Despesa");
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    expect(temBarra()).toBe(false);
    voltarAoPainel();
    expect(temBarra()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Configurar período" }));
    expect(temBarra()).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(temBarra()).toBe(true);
    configurar();
    expect(temBarra()).toBe(false);
    voltarAoPainel();
    fireEvent.click(within(document.querySelector(".barra-inferior")).getByText("Início"));
    expect(document.querySelector(".tela--painel")).toBeNull();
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
    clicar("Novo lançamento");
    expect(within(screen.getByRole("group", { name: "Lançar neste dia" })).getAllByRole("button").map((b) => b.textContent)).toEqual(["Despesa", "Lembrete"]);
    expect(screen.queryByText(/^Quem /)).toBeNull();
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
    expect(document.querySelector(".valor-do-lancamento").textContent).toBe("R$ 80,00");
    const marca = screen.getByRole("checkbox", {
      name: "Marcar como paga por mim",
    });
    expect(marca.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText(/Ninguém assumiu o pagamento do total da despesa/)).toBeTruthy();
    expect(document.querySelector(".minha-parte")).toBeNull();
    const primeira = document.querySelector(".lista-da-divisao__linha");
    expect(primeira.className).toMatch(/--eu/);
    expect(primeira.textContent).toContain("(você)");
    expect(primeira.textContent).toContain("R$ 40,00");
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
    fireEvent.click(acaoDoLancamento("Notificar"));
    expect(screen.getByText("Notificação enviada para Bia.")).toBeTruthy();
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
    const modal = screen.getByRole("dialog", { name: "Quem cede" });
    expect(modal.textContent).toMatch(/falta 1 centavo/);
    expect(screen.queryByText(/Sucesso\./)).toBeNull();
    fireEvent.click(within(modal).getByRole("button", { name: "Bia cede" }));
    expect(screen.queryByRole("dialog", { name: "Quem cede" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    expect(screen.getByText(/Sucesso\./)).toBeTruthy();
    clicar("Ver despesa");
    fireEvent.click(within(screen.getByRole("group", { name: "O que ver da despesa" })).getByRole("button", { name: "Divisão" }));
    const divisao = screen.getByRole("region", { name: "Divisão do custo" });
    const linhaDaBia = [...divisao.querySelectorAll(".lista-da-divisao__linha")].find((l) => l.textContent.includes("Bia"));
    expect(linhaDaBia.textContent).toContain("R$ 33,34");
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
    const aviso = screen.getByRole("status", { name: "Conjunto encerrado" });
    expect(aviso.textContent).toMatch(/^Evento encerrado em/);
    expect(screen.queryByRole("button", { name: "Lançar lembrete" })).toBeNull();
    naPasta("Acertos");
    expect(within(screen.getByRole("region", { name: "Acertos" })).queryByRole("button", { name: "Conjunto" })).toBeNull();
    voltarAoPainel();
    fireEvent.click(within(screen.getByRole("status", { name: "Conjunto encerrado" })).getByRole("button", { name: "Reativar" }));
    expect(screen.queryByRole("status", { name: "Conjunto encerrado" })).toBeNull();
    expect(screen.getByRole("button", { name: "Lançar lembrete" })).toBeTruthy();
  });

  it("Acertos › Transferências: Pagar (vermelho) e Receber (verde); ali se confirma", () => {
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
    fireEvent.click(within(screen.getByRole("region", { name: "Acertos" })).getByRole("button", { name: "Transferências" }));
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
    expect(within(acertar).getByRole("button", { name: "Pago" }).disabled).toBe(true);
    fireEvent.click(linha);
    fireEvent.click(within(acertar).getByRole("button", { name: "Pago" }));
    expect(within(acertar).getByText(/confirmado/)).toBeTruthy();
    fireEvent.click(within(toggle).getByRole("button", { name: /^Receber/ }));
    expect(within(acertar).getByText("Você não tem nada a receber.")).toBeTruthy();
  });

  it("em Saldos, o toggle redondo troca a figura e os valores: os do conjunto ou os meus", () => {
    abrirRepublica();
    lancarAvulsa("80", "Botijão");
    voltarAoPainel();
    mexer((e) => {
      e.voce = e.moradores[0].id;
      e.itens.find((i) => i.nome === "Botijão").pagoPor = null;
    });
    const toggle = () => within(screen.getByRole("group", { name: "De quem são os saldos" }));
    const quadro = (nome) => screen.getByRole("region", { name: nome });
    const linhas = (nome) => [...quadro(nome).querySelectorAll(".linha-do-saldo")].map((l) => [...l.children].slice(1).map((c) => c.textContent));
    expect(toggle().getAllByRole("button").map((b) => [b.getAttribute("aria-label"), b.getAttribute("aria-pressed")])).toEqual([
      ["Minha parte", "false"],
      ["Nosso total", "true"],
    ]);
    expect(linhas("Nosso total")).toEqual([["Pago", "0,00"], ["Pendente", "80,00"]]);
    expect(quadro("Nosso total").querySelector(".figura-total h3")).toBeTruthy();
    expect(within(quadro("Nosso total")).getByRole("heading").textContent).toBe("Nosso total");
    expect(quadro("Nosso total").querySelector(".quadro-do-saldo__total").firstElementChild.className).toBe("toggle-redondo");
    fireEvent.click(toggle().getByRole("button", { name: "Minha parte" }));
    expect(screen.queryByRole("region", { name: "Nosso total" })).toBeNull();
    expect(linhas("Minha parte")).toEqual([["Pagar", "0,00"], ["Receber", "0,00"]]);
    expect(quadro("Minha parte").querySelector(".anel h3")).toBeTruthy();
    expect(within(quadro("Minha parte")).getByRole("heading").textContent).toBe("Minha parte");
  });

  it("Acerto rápido, do Início: todos os conjuntos, Pagar | Receber | Despesas, o mais atrasado primeiro", () => {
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
    expect(screen.queryByRole("dialog", { name: "Acerto rápido" })).toBeNull();
    const modal = document.querySelector(".tela--acerto-rapido");
    expect(modal.querySelector(".cabecalho-conjunto__titulo").textContent).toBe("Acerto rápido");
    expect(within(modal).queryByRole("combobox")).toBeNull();
    const aba = (nome) => within(modal).getByRole("tab", { name: nome });
    expect(within(modal).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Pagar", "Receber", "Despesas (2)"]);
    expect(aba("Pagar").getAttribute("aria-selected")).toBe("true");
    expect(within(modal).getByText("Nada a pagar.")).toBeTruthy();
    fireEvent.click(aba("Receber"));
    expect(within(modal).getByText("Nada a receber.")).toBeTruthy();
    fireEvent.click(aba(/^Despesas/));
    const nomes = () => within(modal).queryAllByRole("checkbox").map((c) => c.getAttribute("aria-label")).filter((n) => n !== null);
    expect(nomes().slice(0, 2)).toEqual(["Pão", "Botijão"]);
    expect(modal.textContent).toMatch(/dias de atraso/);
    fireEvent.click(within(modal).getByRole("checkbox", { name: "Pão" }));
    const rodape = document.querySelector(".rodape-fixo");
    expect(modal.contains(rodape)).toBe(false);
    expect(within(rodape).getByRole("button", { name: "Cancelar" })).toBeTruthy();
    fireEvent.click(within(rodape).getByRole("button", { name: "Pago" }));
    expect(within(modal).queryByRole("checkbox", { name: "Pão" })).toBeNull();
    expect(within(modal).getByRole("checkbox", { name: "Botijão" })).toBeTruthy();
  });

  it("Acertos › Despesas: as em aberto, com Selecionar todas, e Pago marca como pagas por você", () => {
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
    fireEvent.click(within(screen.getByRole("region", { name: "Acertos" })).getByRole("button", { name: "Despesas" }));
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
    fireEvent.click(within(screen.getByRole("region", { name: "Acertos" })).getByRole("button", { name: "Despesas" }));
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
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Acertar Novembro/2026");
    irPara("Fechar");
    acertarDeVez();
    expect(document.querySelector(".cabecalho-conjunto h2").textContent).toBe("Acertar Novembro/2026");
    continuar(document);
    expect(document.querySelector(".rodape-fixo .botao:last-child").textContent).toBe("Concluir");
    continuar(document);
    expect(document.querySelector(".menu-do-conjunto__secao--atual").textContent).toBe("Painel");
    const periodos = screen.getByRole("region", { name: "Relatórios" });
    expect(within(periodos).getByText("fechado")).toBeTruthy();
    expect(within(periodos).getByText("vigente")).toBeTruthy();
    expect(periodos.textContent).toMatch(/Novembro\/2026 · .+de 01\/11 a 28\/11/);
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
      e.ciclos = e.ciclos.map((c) => ({ ...c, ativa: true }));
    });
    operar("Lançar", "Registro");
    const modal = screen.getByRole("dialog", { name: "Lançar registro" });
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
          data: hoje,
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

    clicar("Salvar edição");
    expect(screen.getByText("Nada mudou.")).toBeTruthy();

    fireEvent.change(campo("Valor"), { target: { value: "75" } });
    clicar("Salvar edição");
    expect(screen.getByText("Sucesso. A edição foi lançada.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: noCabecalho("Pizza") })).toBeTruthy();
    expect(document.querySelector(".valor-do-lancamento").textContent).toBe("R$ 75,00");
    expect(screen.queryByText(/\d+ (edição|edições)$/)).toBeNull();
    expect(screen.queryByRole("region", { name: "Edições" })).toBeNull();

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
    abrirNoVer("Pet");
    fireEvent.click(screen.getByText("Dados"));
    expect(screen.getByText("🏷️ Pet")).toBeTruthy();
  });

  it("em Configurar › Preferências, Categorias abre a tela em que elas se renomeiam e se apagam; a despesa da apagada fica em Outras", () => {
    abrirRepublica();
    lancarAvulsa("30", "Pizza");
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
    clicar("Preferências");
    clicar("Categorias");
    fireEvent.click(document.querySelector('.cabecalho-conjunto [aria-label="Voltar"]'));
    expect(screen.getByRole("button", { name: "Preferências" }).getAttribute("aria-current")).toBe("page");
    clicar("Categorias");
    const lista = () => screen.getByRole("list", { name: "Categorias do conjunto" });
    expect(within(lista()).getAllByRole("listitem").at(-1).textContent).toContain("Outras");
    expect(within(lista()).queryByRole("button", { name: "Apagar Outras" })).toBeNull();
    fireEvent.click(within(lista()).getByRole("button", { name: "Renomear Alimentação" }));
    const nome = screen.getByRole("textbox", { name: "Novo nome de Alimentação" });
    fireEvent.change(nome, { target: { value: "Comida" } });
    fireEvent.blur(nome);
    expect(within(lista()).getByText("Comida")).toBeTruthy();
    expect(within(lista()).getByText("1 despesa")).toBeTruthy();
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
    expect(screen.getByRole("heading", { name: "Despesas" })).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText(/^Buscar/), {
      target: { value: "Sorvete" },
    });
    expect(document.querySelectorAll(".linha-despesa").length).toBe(0);
  });

  it("a recorrente se edita sem trocar de conta, e quem lançou continua o mesmo", () => {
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
    fireEvent.click(screen.getByRole("tab", { name: "Recorrentes" }));
    const linha = [...document.querySelectorAll(".linha-despesa")].find((l) => l.textContent.includes(luz.nome));
    fireEvent.click(linha);
    clicar("Abrir");
    fireEvent.click(acaoDoLancamento("Editar"));
    expect(screen.getByRole("heading", { name: /Editar despesa/ })).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Categoria" })).toBeNull();
    const valor = [...document.querySelectorAll(".caixa-com-moeda input")][0];
    expect(valor.value).toBe("200");
    fireEvent.change(valor, { target: { value: "230" } });
    clicar("Salvar edição");
    expect(screen.getByRole("heading", { name: /Editar despesa/ })).toBeTruthy();
    for (const [nome, value] of [["Começo da leitura", "01/10/2026"], ["Fim da leitura", "31/10/2026"], ["Vencimento", "10/11/2026"]])
      fireEvent.change(screen.getByRole("textbox", { name: nome }), { target: { value } });
    clicar("Salvar edição");
    expect(screen.getByText("Sucesso. A edição foi lançada.")).toBeTruthy();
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

const pelaFolhaDeCriar = (cartao) => {
  fireEvent.click(within(document.querySelector(".barra-inferior")).getByRole("button", { name: "Criar" }));
  const folha = screen.getByRole("dialog", { name: "O que vamos criar?" });
  expect(folha.querySelector("select")).toBeNull();
  fireEvent.click(within(folha).getByText(cartao));
};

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
    fireEvent.change(within(lista).getByRole("searchbox"), { target: { value: "giras" } });
    expect([...lista.querySelectorAll(".lancar-em__conjunto strong")].map((n) => n.textContent)).toEqual(["República Girassol"]);
    fireEvent.change(within(lista).getByRole("searchbox"), { target: { value: "" } });

    fireEvent.click(within(lista).getByText("Churrasco do sábado"));
    expect(screen.queryByRole("dialog", { name: "Lançar despesa em" })).toBeNull();
    expect(document.querySelector(".cabecalho-conjunto h1").textContent).toBe("Churrasco do sábado");
    const formulario = screen.getByRole("dialog", { name: "Lançar despesa" });
    expect(within(formulario).getByText("Importar")).toBeTruthy();
    expect(within(formulario).queryByRole("radiogroup", { name: "Tipo de despesa" })).toBeNull();
    fireEvent.change(campo("Valor"), { target: { value: "30" } });
    fireEvent.change(campo("Nome da despesa"), { target: { value: "Gelo" } });
    fireEvent.click(formulario.querySelector(".rodape-fixo .botao--largo"));
    expect(document.querySelector(".valor-anel").textContent).toBe("R$ 30,00");
  });

  it("na moradia, o formulário oferece avulsa e recorrente", () => {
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

describe("um relatório, aberto pela aba Relatórios", () => {
  it("tem Dados, Divisão (o nome abre o relatório individual) e Transferências, e exporta o relatório", () => {
    abrirRepublica();
    lancarAvulsa("90", "Mercado");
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
    naPasta("Relatórios");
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

    fireEvent.click(screen.getByRole("button", { name: "Exportar relatório" }));
    const folha = screen.getByRole("dialog", { name: "Exportar relatório" });
    expect([...folha.querySelectorAll(".calculadora-do-conjunto__opcao")].map((b) => b.getAttribute("aria-label"))).toEqual([
      "Emitir em PDF",
      "Baixar em JPG",
      "Compartilhar",
    ]);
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
    expect(etapa("Pessoas").disabled).toBe(true);
    clicar("Compartilhada");
    irAPessoas();

    expect(etapaAtual()).toBe("Pessoas");
    expect(screen.getByRole("button", { name: "Adicionar pessoa" })).toBeTruthy();
    expect(conjuntos()).toEqual([]);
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

    fireEvent.change(busca, { target: { value: "maq" } });
    expect(botoesDeItem()).toEqual(["Máquina de lavar"]);
    fireEvent.click(item("Máquina de lavar"));
    expect(busca.value).toBe("");
    expect(botoesDeItem()).toHaveLength(total);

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
    expect(screen.getAllByRole("group").map((g) => g.getAttribute("aria-label")).filter((n) => /^(Tabelados|Faturados)/.test(n))).toEqual([
      "Tabelados, fora das contas",
      "Faturados, saem das contas",
    ]);
    const avulsos = () => within(screen.getByRole("group", { name: /^Tabelados/ }));
    expect(avulsos().getByRole("checkbox", { name: "Embarcação" })).toBeTruthy();
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar item" }), { target: { value: "Jet ski" } });
    fireEvent.click(avulsos().getByText("Criar “Jet ski”"));
    expect(avulsos().getByRole("checkbox", { name: "Jet ski" }).getAttribute("aria-checked")).toBe("true");
    expect(within(screen.getByRole("group", { name: /^Faturados/ })).queryByRole("checkbox", { name: "Jet ski" })).toBeNull();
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
      expect(document.querySelector(".quadro-do-saldo")).toBeTruthy();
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
    fireEvent.click(within(document.querySelector(".cabecalho-conjunto")).getByRole("button", { name: "Voltar" }));
    expect(etapaAtual()).toBe("Pessoas");
    expect(document.querySelectorAll(".tubo-pessoas__rostos .avatar")).toHaveLength(2);
    expect(conjuntos()).toEqual([]);
    clicar("Continuar");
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
    expect(screen.getByRole("button", { name: "Mês anterior" }).disabled).toBe(true);
    fireEvent.click(dia("10 de novembro de 2026"));
    expect(document.querySelector(".primeiros-passos > .texto-apoio").textContent).toMatch(/Agora, o último dia\. O período tem de 25 a 40 dias\.$/);
    expect(dia("9 de novembro de 2026").disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /^Início/ }));
    expect(dia("9 de novembro de 2026").disabled).toBe(false);
    fireEvent.click(dia("10 de novembro de 2026"));
    expect(screen.getByText("Concluir").disabled).toBe(true);
    expect(dia("20 de novembro de 2026").disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(dia("3 de dezembro de 2026").disabled).toBe(true);
    expect(dia("4 de dezembro de 2026").disabled).toBe(false);
    expect(dia("19 de dezembro de 2026").disabled).toBe(false);
    expect(dia("20 de dezembro de 2026").disabled).toBe(true);
    fireEvent.click(dia("9 de dezembro de 2026"));
    expect(screen.getByText(/^30 dias\./)).toBeTruthy();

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
    fireEvent.click(dia("26 de dezembro de 2026"));
    expect(screen.getByText(/^2 dias\. O período/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mês anterior" }));
    expect(dia("1 de novembro de 2026").disabled).toBe(false);
    expect(screen.getByRole("button", { name: "Mês anterior" }).disabled).toBe(true);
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
    fireEvent.click(vencimento());
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Vencimento" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Lançar despesa" })).toBeTruthy();
    fireEvent.click(vencimento());
    clicar("Limpar data");
    expect(vencimento().value).toBe("");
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
    fireEvent.click(screen.getByRole("textbox", { name: "Último dia do período" }));
    fireEvent.click(dia("29 de dezembro de 2026"));
    fireEvent.click(agenda().getByText("Confirmar"));
    expect([inicio(), fim()]).toEqual(["05/12/2026", "29/12/2026"]);
  });
});

describe("a apresentação de cada seção, na primeira vez", () => {
  it("Painel, Agenda e Pessoas se apresentam uma vez só", async () => {
    window.localStorage.removeItem("ceder:apresentacoes");
    criar("Moradia");
    const tour = await screen.findByRole("dialog", { name: "Conheça a seção Painel" });
    expect(within(tour).getByText("Seções")).toBeTruthy();
    expect(within(tour).getByText(/1 de \d/)).toBeTruthy();
    fireEvent.click(within(tour).getByText("Próximo"));
    expect(within(tour).getByText(/2 de \d/)).toBeTruthy();
    while (!within(tour).queryByText("Entendi")) fireEvent.click(within(tour).getByText("Próximo"));
    fireEvent.click(within(tour).getByText("Entendi"));
    expect(screen.queryByRole("dialog", { name: "Conheça a seção Painel" })).toBeNull();

    for (const [secao, nome] of [["Agenda", "Agenda"], ["Pessoas", "Pessoas"]]) {
      fireEvent.click(within(document.querySelector(".menu-do-conjunto")).getByText(secao));
      const outro = await screen.findByRole("dialog", { name: `Conheça a seção ${nome}` });
      fireEvent.click(within(outro).queryByText("Pular") ?? within(outro).getByText("Entendi"));
      expect(screen.queryByRole("dialog", { name: `Conheça a seção ${nome}` })).toBeNull();
    }

    for (const secao of ["Painel", "Agenda", "Pessoas"]) {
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

describe("o protótipo de Escanear, Importar e Banco", () => {
  const folha = () => screen.getByRole("dialog", { name: "Lançar despesa" });
  const botao = (nome) => within(folha()).getByRole("button", { name: nome });
  const lancar = () => botao(/^Lançar R\$/);
  const guardado = () => JSON.stringify(Object.entries(window.localStorage).filter(([k]) => k.startsWith("ceder:conjunto:")).map(([, v]) => (JSON.parse(v).estado ?? JSON.parse(v)).itens));

  it("a foto pede conferência; corrigido o item, a nota é uma despesa com os itens, e nada se grava", () => {
    abrirRepublica();
    mexer((e) => e.moradores.push({ ...e.moradores[0], id: "outra-pessoa", nome: "Paola" }));
    clicar("Lançar despesas");
    const antes = guardado();
    fireEvent.change(campo("Nome da despesa"), { target: { value: "Rascunho" } });
    fireEvent.click(botao("Escanear"));
    fireEvent.click(within(folha()).getByRole("tab", { name: "Foto" }));
    fireEvent.click(botao("Usar nota de exemplo"));
    expect(within(folha()).getByText(/Os itens somam/).textContent).toMatch(/215,63.*242,54/);
    if (within(folha()).queryByText("Quem paga?")) {
      fireEvent.focus(within(folha()).getByRole("combobox", { name: "Quem paga" }));
      fireEvent.click(within(folha()).getAllByRole("option")[1]);
    }
    expect(lancar().getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(botao(/Queijo muç 500/));
    const editor = within(folha()).getByRole("group", { name: "Editar Queijo muç 500" });
    fireEvent.change(within(editor).getByRole("textbox", { name: "Valor" }), { target: { value: "29,90" } });
    fireEvent.click(within(editor).getByRole("button", { name: "Pronto" }));
    expect(within(folha()).queryByText(/Os itens somam/)).toBeNull();
    fireEvent.click(botao(/Shampoo/));
    fireEvent.click(botao("Não é do conjunto"));
    fireEvent.click(botao("Selecionar"));
    for (const nome of ["Cerveja 12 un.", "Picanha 1,2 kg"]) fireEvent.click(within(folha()).getByRole("checkbox", { name: nome }));
    fireEvent.focus(within(folha()).getByRole("combobox", { name: "Quem divide o que foi selecionado" }));
    const opcoes = within(folha()).getAllByRole("option").filter((o) => o.getAttribute("aria-selected") === "true" && !/Selecionar todos/.test(o.textContent));
    for (const o of opcoes.slice(1)) fireEvent.click(o);
    fireEvent.click(botao("Aplicar a 2 itens"));
    expect(folha().querySelectorAll(".entrada__excecao")).toHaveLength(2);
    expect(lancar().textContent).toMatch(/223,64/);
    fireEvent.click(lancar());
    expect(within(folha()).getByText(/nada foi gravado/)).toBeTruthy();
    expect(within(folha()).getByText(/7 itens/, { selector: '[aria-label="Como fica no conjunto"] *' })).toBeTruthy();
    fireEvent.click(within(folha()).getByRole("tab", { name: "Paola" }));
    fireEvent.click(botao(/^Não é meu: Arroz/));
    expect(within(folha()).getByText(/que lançou, recebe o aviso: “Paola saiu de Arroz 5 kg”/)).toBeTruthy();
    expect(botao(/^Voltar a dividir: Arroz/)).toBeTruthy();
    expect(guardado()).toBe(antes);
    for (const _ of [1, 2, 3]) fireEvent.click(botao("Voltar"));
    expect(campo("Nome da despesa").value).toBe("Rascunho");
  });

  it("do banco, a compra parecida com uma já lançada pergunta antes de entrar", () => {
    abrirRepublica();
    clicar("Lançar despesas");
    fireEvent.click(botao("Banco"));
    fireEvent.click(botao("Conectar exemplo"));
    fireEvent.click(within(folha()).getByRole("checkbox", { name: "Padaria Pão Quente" }));
    fireEvent.click(within(folha()).getByRole("checkbox", { name: "Mercado Bom Dia" }));
    fireEvent.click(botao("É a mesma"));
    fireEvent.click(botao(/^Conferir 1 · R\$\s32,50$/));
    expect(lancar().textContent).toMatch(/32,50/);
  });
});

it("a recorrente do período seguinte vem preenchida como a anterior, no formulário e na conta importada", () => {
  abrirRepublica();
  mexer((e) => {
    e.moradores.push({ ...e.moradores[0], id: "outra-pessoa", nome: "Paola" });
    const { de } = janelaDoFechamento(e.ciclos, e.periodo, e.corte);
    Object.assign(
      e.ciclos.find((c) => c.id === "luz"),
      { ativa: true, divisao: "calculadora", rateio: "cotas", cotas: { "outra-pessoa": "3" }, anterior: { pagoPor: "outra-pessoa", vencimento: `${de.slice(0, 8)}10`, ate: de } },
    );
  });
  clicar("Lançar despesas");
  const folha = screen.getByRole("dialog", { name: "Lançar despesa" });
  fireEvent.click(within(folha).getByRole("radio", { name: "Recorrente" }));
  fireEvent.click(within(folha).getByRole("radio", { name: "Luz" }));
  expect(within(folha).getByText(/Veio como no período anterior/)).toBeTruthy();
  expect(within(folha).getByRole("combobox", { name: "Quem paga" }).value).toBe("Paola");
  expect(within(folha).getByRole("radio", { name: "cotas" }).getAttribute("aria-checked")).toBe("true");

  fireEvent.click(within(folha).getByRole("button", { name: "Importar" }));
  fireEvent.click(within(folha).getByRole("button", { name: /conta-de-luz/ }));
  const geral = within(folha).getByRole("region", { name: "Vale para tudo" });
  expect(geral.textContent).toMatch(/Como no período anterior.*Paola paga.*por cotas/);
});

it("no menu de baixo, a Atividade ganha um ponto só quando há algo a pagar", () => {
  abrirRepublica();
  const ponto = () => screen.queryByRole("img", { name: "Há algo a pagar" });
  expect(ponto()).toBeNull();
  mexer((e) => {
    e.moradores.push({ ...e.moradores[0], id: "outra-pessoa", nome: "Paola" });
  });
  lancarAvulsa("60", "Pizza");
  mexer((e) => {
    e.itens.find((i) => i.nome === "Pizza").pagoPor = "outra-pessoa";
  });
  expect(ponto().closest("button").textContent).toBe("Atividade");
});
