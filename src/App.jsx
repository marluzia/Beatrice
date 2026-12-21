import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCDR } from "./ganchos/useCDR.js";
import { Avisos, mostrarAviso, SinoContexto } from "./componentes/Interface.jsx";
import { dadosDoLink, lerLink } from "./nucleo/compartilhar/link.js";
import { definirMoedaAtual } from "./nucleo/moedas.js";
import BarraInferior from "./componentes/BarraInferior.jsx";
import { quemSouEu, resumoDoConjunto } from "./nucleo/resumo.js";
import Inicio from "./telas/Inicio.jsx";
import ListaDeConjuntos from "./telas/ListaDeConjuntos.jsx";
import FolhaDeCriar from "./telas/FolhaDeCriar.jsx";
import FolhaDeLancamento from "./componentes/FolhaDeLancamento.jsx";
import BotaoIA, { atalhoDaIAJaDecidido, guardarAtalhoDaIA, lerAtalhoDaIA } from "./componentes/BotaoIA.jsx";
import Icone from "./componentes/Icone.jsx";
import { jaViu } from "./componentes/Apresentacao.jsx";
import BoasVindas, { jaViuAsBoasVindas, marcarBoasVindasVistas } from "./telas/BoasVindas.jsx";
import ConteudoDaFolha, { TITULO_DA_FOLHA } from "./telas/FolhasDeLancar.jsx";
import NovoConjunto from "./telas/NovoConjunto.jsx";
import Hub from "./telas/Hub.jsx";
import Despesas from "./telas/Despesas.jsx";
import VerDespesas from "./telas/VerDespesas.jsx";
import Historico from "./telas/Historico.jsx";
import LancarDespesa from "./telas/LancarDespesa.jsx";
import Busca from "./telas/Busca.jsx";
import Pessoas from "./telas/Pessoas.jsx";
import Itens from "./telas/Itens.jsx";
import Analise from "./telas/Analise.jsx";
import Lancamento from "./telas/Lancamento.jsx";
import LancarLembrete from "./telas/LancarLembrete.jsx";
import EditarLancamento from "./telas/EditarLancamento.jsx";
import EditarItem from "./telas/EditarItem.jsx";
import VerLembretes from "./telas/VerLembretes.jsx";
import LancarRegistro from "./telas/LancarRegistro.jsx";
import VerRegistros from "./telas/VerRegistros.jsx";
import Saldos from "./telas/Saldos.jsx";
import FecharContas from "./telas/FecharContas.jsx";
import AgendaDoConjunto from "./telas/AgendaDoConjunto.jsx";
import DespesaCiclica from "./telas/DespesaCiclica.jsx";
import Notificacoes from "./telas/Notificacoes.jsx";
import Atividade from "./telas/Atividade.jsx";
import Perfil from "./telas/Perfil.jsx";
import Configurar from "./telas/Configurar.jsx";
import CategoriasDoConjunto from "./telas/CategoriasDoConjunto.jsx";
import { TelaDoPeriodo } from "./telas/Periodo.jsx";
import Ver, { SIMBOLO_DA_TELA } from "./telas/Ver.jsx";
import AcertoRapido from "./telas/AcertoRapido.jsx";
import LancarEm from "./telas/LancarEm.jsx";
import PrimeirosPassos from "./telas/PrimeirosPassos.jsx";
import TelaDosRelatorios from "./telas/Relatorios.jsx";
import DetalheDoPeriodo from "./telas/DetalheDoPeriodo.jsx";

function aoTopo() {
  try {
    const reduz =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduz ? "auto" : "instant" });
  } catch {
    window.scrollTo(0, 0);
  }
}

/** As telas de dentro de um conjunto, pela chave da rota. */
const TELAS_DO_CONJUNTO = {
  hub: Hub,
  despesas: Despesas,
  verDespesas: VerDespesas,
  historico: Historico,
  lancar: LancarDespesa,
  saldos: Saldos,
  fechar: FecharContas,
  agenda: AgendaDoConjunto,
  pessoas: Pessoas,
  itens: Itens,
  analise: Analise,
  lancamento: Lancamento,
  lancarLembrete: LancarLembrete,
  editarLancamento: EditarLancamento,
  editarItem: EditarItem,
  verLembretes: VerLembretes,
  lancarRegistro: LancarRegistro,
  verRegistros: VerRegistros,
  ciclo: DespesaCiclica,
  configurar: Configurar,
  categorias: CategoriasDoConjunto,
  notificacoes: Notificacoes,
  periodo: TelaDoPeriodo,
  ver: Ver,
  primeiros: PrimeirosPassos,
  periodoDoConjunto: DetalheDoPeriodo,
  relatorios: TelaDosRelatorios,
};

/**
 * Dentro de um conjunto não há barra de baixo: o painel tem as próprias
 * teclas, o menu de cima leva às seções e a seta de voltar sai do conjunto.
 */
/** As telas que mexem no conjunto: num conjunto encerrado, não abrem. */
const SO_ATIVO = new Set(["lancar", "lancarLembrete", "lancarRegistro", "despesas", "fechar", "editarLancamento", "editarItem", "ciclo"]);

/** Ver despesas, lembretes e registros viraram uma tela só: Consultar, cada um com a sua busca. */
const VIROU_VER = new Set(["verDespesas", "verLembretes", "verRegistros"]);
const naAba = (destino) => {
  if (!destino) return destino;
  const { tela } = destino;
  if (VIROU_VER.has(tela)) return { ...destino, tela: "ver", simbolo: destino.simbolo ?? SIMBOLO_DA_TELA[tela] };
  return destino;
};

export default function App() {
  const cdr = useCDR();
  const { estado, resultado, modo, acoes, conjuntos, panorama, perfil, idDoConjunto } = cdr;

  // A aba de baixo, quando nenhum conjunto está aberto.
  const [aba, setAba] = useState("inicio");
  // A primeira visita à CEDER: as boas-vindas antes do Início.
  const [boasVindasVistas, setBoasVindasVistas] = useState(jaViuAsBoasVindas);
  // Rever as boas-vindas pelo Perfil, sem apagar nada (nem precisar de aba anônima).
  const [revendoBoasVindas, setRevendoBoasVindas] = useState(false);
  // O tipo confirmado nas boas-vindas, para o Voltar da criação reabri-las nele.
  const [tipoDasBoasVindas, setTipoDasBoasVindas] = useState(null);
  // As telas abertas dentro do conjunto, a última por cima.
  const [pilha, setPilha] = useState([{ tela: "hub" }]);
  // Telas que não são de conjunto nenhum: criar, notificações.
  const [fora, setFora] = useState(null);
  // O conjunto que acabou de ser criado e o rascunho da criação, para o Voltar de Itens e Despesas.
  const [criacao, setCriacao] = useState(null);
  const [folha, setFolha] = useState(false);
  // O modal de um lançamento aberto por cima do conjunto: { oque: "despesa" | "lembrete" | "registro", ...params }.
  const [lancando, setLancando] = useState(null);
  const fecharLancamento = useCallback(() => setLancando(null), []);
  // O lançamento pelo "+" (despesa, registro ou lembrete): primeiro se escolhe o conjunto.
  const [lancandoEm, setLancandoEm] = useState(null);
  const fecharLancarEm = useCallback(() => setLancandoEm(null), []);
  // Uma tela pode tirar a barra de baixo por um tempo (a agenda, com um dia escolhido).
  const [barraOculta, setBarraOculta] = useState(false);
  const esconderBarra = useCallback((sim) => setBarraOculta(Boolean(sim)), []);
  // O atalho da .IA: na tela ou não; cada surgimento novo explode a nuvem; e,
  // enquanto é arrastado, a lixeira no lugar do "+" ("arrastando" ou "sobre" ela).
  const [atalhoDaIA, setAtalhoDaIA] = useState(lerAtalhoDaIA);
  const [surgimentoDaIA, setSurgimentoDaIA] = useState(0);
  const [arrastandoIA, setArrastandoIA] = useState(null);
  const ativarAtalhoDaIA = useCallback(() => {
    guardarAtalhoDaIA(true);
    setAtalhoDaIA(true);
    setSurgimentoDaIA((n) => n + 1);
  }, []);
  const desativarAtalhoDaIA = useCallback(() => {
    guardarAtalhoDaIA(false);
    setAtalhoDaIA(false);
    setArrastandoIA(null);
  }, []);

  // A .IA surge (uma nuvem explodindo) uma vez só: na apresentação do Painel ou,
  // para quem já a viu, na primeira ida ao painel de um conjunto.
  const surgirIA = useCallback(() => {
    if (!atalhoDaIAJaDecidido()) ativarAtalhoDaIA();
  }, [ativarAtalhoDaIA]);
  const noPainel = Boolean(estado) && !fora && pilha[pilha.length - 1]?.tela === "hub";
  useEffect(() => {
    if (boasVindasVistas && noPainel && !atalhoDaIA && jaViu("hub")) surgirIA();
  }, [boasVindasVistas, noPainel, atalhoDaIA, surgirIA]);

  // Encerrado (evento ou temporada que fechou as contas), o conjunto só se vê.
  const encerrado = Boolean(estado?.encerrado);
  const ir = useCallback(
    (tela, params = {}) => {
      if (encerrado && SO_ATIVO.has(tela)) return mostrarAviso("Este conjunto está encerrado: só o administrador reativa.");
      setPilha((p) => [...p, naAba({ tela, ...params })]);
      aoTopo();
    },
    [encerrado],
  );

  /** Uma das seções da barra do conjunto: fica logo acima do painel. */
  const irParaSecao = useCallback((tela, params = {}) => {
    setPilha([{ tela: "hub" }, { tela, ...params }]);
    setFolha(false);
    setLancando(null);
    aoTopo();
  }, []);

  /** Conjunto, na barra do conjunto: o painel, sem nada empilhado. */
  const irAoPainel = useCallback(() => {
    setPilha([{ tela: "hub" }]);
    setFolha(false);
    setLancando(null);
    aoTopo();
  }, []);

  /**
   * Voltar de Itens ou Despesas às primeiras etapas da criação: o conjunto recém-criado
   * é desfeito e a criação reabre na etapa pedida, com tudo como estava. Se algo
   * já foi lançado, pergunta antes. Sem criação guardada (o app recarregou), vai ao painel.
   */
  const voltarParaACriacao = (etapa) => {
    if (!criacao || criacao.id !== idDoConjunto) return irAoPainel();
    const lancado =
      (estado?.itens ?? []).length > 0 ||
      (estado?.lembretes ?? []).length > 0 ||
      (estado?.ciclos ?? []).some((c) => c.pagoPor || (c.linhas ?? []).some((l) => String(l.valor ?? "").trim()));
    if (lancado && !window.confirm("Voltar à criação desfaz este conjunto, com o que já foi lançado nele. Continuar?")) return;
    acoes.apagarConjunto(criacao.id);
    setPilha([]);
    setFora({ tela: "criar", rascunho: criacao.rascunho, etapa });
    setCriacao(null);
    aoTopo();
  };

  /** Troca a tela de cima por outra (sem empilhar). */
  const trocar = useCallback((tela, params = {}) => {
    setPilha((p) => [...p.slice(0, -1), { tela, ...params }]);
    aoTopo();
  }, []);

  const sairDoConjunto = useCallback(() => {
    setLancando(null);
    acoes.fecharConjunto();
    setPilha([{ tela: "hub" }]);
    aoTopo();
  }, [acoes]);

  /**
   * Volta e tira também as telas de baixo que eram do lançamento apagado
   * (apagar em Editar despesa não cai em "este lançamento não existe mais").
   */
  const voltarSem = useCallback((telas) => {
    setPilha((p) => {
      let q = p.slice(0, -1);
      while (q.length > 1 && telas.includes(q[q.length - 1].tela)) q = q.slice(0, -1);
      return q.length ? q : [{ tela: "hub" }];
    });
    aoTopo();
  }, []);

  const voltar = useCallback(() => {
    if (pilha.length > 1) {
      setPilha((p) => p.slice(0, -1));
      aoTopo();
      return;
    }
    sairDoConjunto();
  }, [pilha.length, sairDoConjunto]);

  /** Abre um conjunto, já numa tela de dentro dele se `destino` vier. */
  const abrir = useCallback(
    (id, destino = null) => {
      if (id !== idDoConjunto) {
        // Grava o que estiver pendente no conjunto aberto antes de trocar.
        if (estado) acoes.fecharConjunto();
        if (!acoes.abrirConjunto(id)) return;
      }
      // `lancar` abre o painel com o modal daquele lançamento por cima.
      const { lancar = null, ...resto } = destino ?? {};
      const alvo = naAba(destino && !lancar ? resto : null);
      setPilha(!alvo ? [{ tela: "hub" }] : alvo.tela === "hub" ? [alvo] : [{ tela: "hub" }, alvo]);
      setLancando(lancar ? { oque: lancar } : null);
      setFora(null);
      setFolha(false);
      aoTopo();
    },
    [acoes, idDoConjunto, estado],
  );

  const escolherAba = useCallback(
    (chave) => {
      if (estado) acoes.fecharConjunto();
      setPilha([{ tela: "hub" }]);
      setFora(null);
      setFolha(false);
      setLancando(null);
      setAba(chave);
      aoTopo();
    },
    [acoes, estado],
  );

  /** A seta do cabeçalho do conjunto: sai dele e vai à seção Conjuntos. */
  const irAosConjuntos = useCallback(() => escolherAba("conjuntos"), [escolherAba]);

  const comecarACriar = useCallback(() => {
    setFolha(false);
    if (estado) acoes.fecharConjunto();
    setFora({ tela: "criar" });
    aoTopo();
  }, [acoes, estado]);

  /** Abre a cópia de um conjunto que veio nos dados de um link. Diz se deu certo. */
  const abrirDadosDoLink = useCallback(
    async (dados) => {
      let id = null;
      try {
        id = acoes.importar(await lerLink(dados));
      } catch {
        id = null;
      }
      if (!id) {
        mostrarAviso("Não consegui abrir esse link de conjunto. Peça um link novo para quem enviou.");
        return false;
      }
      abrir(id);
      mostrarAviso("Conjunto aberto pelo link. É uma cópia: o que mudar aqui não muda para quem enviou.");
      return true;
    },
    [acoes, abrir],
  );

  // Um link de conjunto (…#conjunto=…) abre a cópia que veio nele.
  const ultimoLink = useRef(null);
  useEffect(() => {
    const abrirDoLink = async () => {
      const dados = dadosDoLink(window.location.hash);
      if (!dados || ultimoLink.current === dados) return;
      ultimoLink.current = dados;
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch {
        /* sem history: o # fica, e o ref impede abrir duas vezes */
      }
      await abrirDadosDoLink(dados);
    };
    abrirDoLink();
    window.addEventListener("hashchange", abrirDoLink);
    return () => window.removeEventListener("hashchange", abrirDoLink);
  }, [abrirDadosDoLink]);

  const nomeDoConjunto = conjuntos.find((c) => c.id === idDoConjunto)?.nome;

  // Dentro de um conjunto, todo valor sai na moeda dele; fora, em real (quem
  // mostra valores de vários conjuntos diz a moeda de cada um).
  definirMoedaAtual(estado?.moeda);

  // O saldo de você no conjunto aberto, ao vivo (o panorama só relê ao gravar).
  const resumo = useMemo(
    () => (estado && resultado ? resumoDoConjunto(estado, { perfil, resultado }) : null),
    [estado, resultado, perfil],
  );
  const eu = estado ? quemSouEu(estado, perfil) : null;

  const app = {
    ...cdr,
    nomeDoConjunto,
    resumo,
    eu,
    ir,
    trocar,
    voltar,
    voltarSem,
    abrir,
    sairDoConjunto,
    escolherAba,
    irAosConjuntos,
    comecarACriar,
    esconderBarra,
    atalhoDaIA,
    ativarAtalhoDaIA,
    desativarAtalhoDaIA,
    surgirIA,
    aoTopo,
    irParaSecao,
    irAoPainel,
    voltarParaACriacao,
    /** Há um modal de lançar aberto por cima da tela. */
    lancando: Boolean(lancando),
    /** Abre o modal de um lançamento (despesa, lembrete, item, registro) por cima da tela. */
    lancarNaFolha: (oque, params = {}) => {
      if (encerrado) return mostrarAviso("Este conjunto está encerrado: só o administrador reativa.");
      setFolha(false);
      setLancando({ oque, ...params });
    },
    /**
     * Entrar num conjunto pelo link que alguém mandou (colado inteiro ou só o
     * #conjunto=…). Devolve null se o texto não é um link de conjunto.
     */
    entrarPeloLink: (texto) => {
      const dados = dadosDoLink(String(texto ?? "").trim());
      return dados ? abrirDadosDoLink(dados) : null;
    },
    /** Apagar tudo: os dados do app somem e ele volta à primeira visita (boas-vindas e Início). */
    apagarTudo: () => {
      acoes.apagarTudo();
      setBoasVindasVistas(false);
      setTipoDasBoasVindas(null);
      // O atalho da .IA volta a surgir no primeiro painel.
      setAtalhoDaIA(false);
      escolherAba("inicio");
    },
    /** Rever as boas-vindas, pelo Perfil: os dados ficam como estão. */
    reverBoasVindas: () => {
      setTipoDasBoasVindas(null);
      setRevendoBoasVindas(true);
      aoTopo();
    },
    /** Lançar, no Início: abre a mesma folha do "+" (despesa, registro, lembrete). */
    abrirFolhaDeCriar: () => setFolha(true),
    /** Pelo "+": escolher o conjunto e, nele, o formulário de lançar. */
    lancarEm: (oque) => {
      setFolha(false);
      setLancandoEm(oque);
    },
    /** O acerto rápido do Início: uma tela, por cima de tudo. */
    abrirAcertoRapido: () => {
      setFora({ tela: "acertoRapido" });
      aoTopo();
    },
    abrirBusca: ({ aba: abaDaBusca = "conjuntos" } = {}) => {
      setFora({ tela: "busca", aba: abaDaBusca });
      aoTopo();
    },
    abrirNotificacoes: () => {
      if (estado) ir("notificacoes");
      else setFora({ tela: "notificacoes" });
      aoTopo();
    },
  };

  let corpo;
  let comBarra = true;
  let abaAtiva = aba;

  // A primeira visita (sem conjunto nenhum): as boas-vindas, sem a barra de baixo.
  // Quem chega por um link já tem conjunto, e cai direto nele.
  if (revendoBoasVindas || (!boasVindasVistas && !estado && !fora && panorama.length === 0)) {
    comBarra = false;
    corpo = (
      <BoasVindas
        app={app}
        tipoInicial={tipoDasBoasVindas}
        aoConfirmar={(tipo) => {
          // Na primeira visita, elas só contam como vistas com o conjunto criado:
          // o Voltar da criação traz de volta para cá. Revendo, a criação é a de sempre.
          setTipoDasBoasVindas(tipo);
          setFora({ tela: "criar", tipo, dasBoasVindas: !revendoBoasVindas });
          setRevendoBoasVindas(false);
          aoTopo();
        }}
      />
    );
  } else if (fora?.tela === "criar") {
    comBarra = false;
    corpo = (
      <NovoConjunto
        app={app}
        rascunho={fora.rascunho ?? null}
        etapaInicial={fora.etapa}
        tipoInicial={fora.tipo ?? null}
        aoVoltarAoTipo={
          fora.dasBoasVindas
            ? () => {
                setFora(null);
                aoTopo();
              }
            : null
        }
        aoCancelar={() => setFora(null)}
        aoCriar={(pedido, rascunho) => {
          marcarBoasVindasVistas();
          setBoasVindasVistas(true);
          // Guardado para o Voltar de Itens e Despesas reabrir a criação como estava.
          setCriacao({ id: acoes.criarConjuntoNovo(pedido), rascunho });
          // Logo depois de criar, as etapas Itens e Despesas; o painel vem no fim deles.
          setPilha([{ tela: "hub" }, { tela: "primeiros" }]);
          setFora(null);
          setAba("conjuntos");
          aoTopo();
        }}
      />
    );
  } else if (fora?.tela === "acertoRapido") {
    comBarra = false;
    corpo = <AcertoRapido app={app} aoVoltar={() => setFora(null)} />;
  } else if (fora?.tela === "busca") {
    comBarra = false;
    corpo = <Busca app={app} abaInicial={fora.aba} aoVoltar={() => setFora(null)} />;
  } else if (fora?.tela === "notificacoes" && !estado) {
    comBarra = false;
    corpo = <Notificacoes app={app} aoVoltar={() => setFora(null)} />;
  } else if (estado) {
    const rota = pilha[pilha.length - 1] ?? { tela: "hub" };
    const Tela = TELAS_DO_CONJUNTO[rota.tela] ?? Hub;
    comBarra = false;
    abaAtiva = "conjuntos";
    const chave = `${idDoConjunto}-${pilha.length}-${rota.tela}-${rota.vez ?? ""}`;
    // Sem transição: a tela nova chega pronta.
    corpo = <Tela key={chave} app={app} rota={rota} />;
  } else if (aba === "conjuntos") {
    corpo = <ListaDeConjuntos app={app} />;
  } else if (aba === "atividade") {
    corpo = <Atividade app={app} />;
  } else if (aba === "perfil") {
    corpo = <Perfil app={app} />;
  } else {
    corpo = <Inicio app={app} />;
  }

  if (barraOculta) comBarra = false;
  // Com o modal de um lançamento aberto, a barra de baixo sai (o botão de lançar fica no fim do modal).
  if (estado && lancando) comBarra = false;
  if (lancandoEm) comBarra = false;

  const sino = { abrir: app.abrirNotificacoes, pendente: panorama.some((p) => p.resumo?.aPagar > 0) };

  return (
    <SinoContexto.Provider value={sino}>
    <div className={`app ${comBarra ? "app--com-barra" : ""}`}>
      <main className="app__corpo">{corpo}</main>

      {folha && <FolhaDeCriar app={app} aoFechar={() => setFolha(false)} />}

      {lancandoEm && <LancarEm
          key={lancandoEm}
          app={app}
          oque={lancandoEm}
          aoFechar={fecharLancarEm}
          aoVoltar={() => {
            fecharLancarEm();
            setFolha(true);
          }}
        />}

      {estado && lancando && (
        <FolhaDeLancamento key={lancando.oque} titulo={TITULO_DA_FOLHA[lancando.oque]} aoFechar={fecharLancamento}>
          <ConteudoDaFolha
            app={{
              ...app,
              // Dentro do modal, voltar fecha o modal; ir a outra tela fecha e vai.
              voltar: fecharLancamento,
              ir: (tela, params) => {
                fecharLancamento();
                ir(tela, params);
              },
              trocar: (tela, params) => {
                fecharLancamento();
                ir(tela, params);
              },
            }}
            oque={lancando.oque}
            params={(({ oque: _o, ...p }) => p)(lancando)}
          />
        </FolhaDeLancamento>
      )}

      {comBarra && (
        <BarraInferior
          aba={abaAtiva}
          aoEscolher={escolherAba}
          aoCriar={() => setFolha((f) => !f)}
          criando={folha}
          lixeira={arrastandoIA}
        />
      )}

      {/* Sem a barra, a lixeira da .IA surge sozinha, no lugar do "+". */}
      {arrastandoIA && !comBarra && (
        <div className={`lixeira-ia ${arrastandoIA === "sobre" ? "lixeira-ia--sobre" : ""}`} data-lixeira-ia aria-hidden="true">
          <Icone nome="lixo" tamanho={26} espessura={2} />
        </div>
      )}

      {/* O atalho do chat com IA: arrastável, sempre acima do menu de baixo; na lixeira, sai da tela. */}
      {atalhoDaIA && (
        <BotaoIA surgimento={surgimentoDaIA} aoArrastar={setArrastandoIA} aoDescartar={desativarAtalhoDaIA} />
      )}

      <Avisos />
    </div>
    </SinoContexto.Provider>
  );
}
