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
import { TelaDoPeriodo } from "./telas/Periodo.jsx";
import Ver, { SIMBOLO_DA_TELA } from "./telas/Ver.jsx";
import AcertoRapido from "./telas/AcertoRapido.jsx";
import LancarEm from "./telas/LancarEm.jsx";
import PrimeirosLancamentos from "./telas/PrimeirosLancamentos.jsx";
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
  notificacoes: Notificacoes,
  periodo: TelaDoPeriodo,
  ver: Ver,
  primeiros: PrimeirosLancamentos,
  periodoDoConjunto: DetalheDoPeriodo,
};

/**
 * Dentro de um conjunto não há barra de baixo: o painel tem as próprias
 * teclas, o menu de cima leva às seções e a seta de voltar sai do conjunto.
 */
/** As telas que mexem no conjunto: num conjunto encerrado, não abrem. */
const SO_ATIVO = new Set(["lancar", "lancarLembrete", "lancarRegistro", "despesas", "fechar", "editarLancamento", "editarItem", "ciclo"]);
/** A ordem do menu de cima: chegar numa seção à direita arrasta da direita, e vice-versa. */
const ORDEM_DO_MENU = ["hub", "analise", "agenda", "pessoas"];

/** Ver despesas, lembretes e registros viraram uma tela só: Arquivos, no símbolo de cada um. */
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
  // As telas abertas dentro do conjunto, a última por cima.
  const [pilha, setPilha] = useState([{ tela: "hub" }]);
  // Telas que não são de conjunto nenhum: criar, notificações.
  const [fora, setFora] = useState(null);
  const [folha, setFolha] = useState(false);
  // O modal de um lançamento aberto por cima do conjunto: { oque: "despesa" | "lembrete" | "item" | "registro", ...params }.
  const [lancando, setLancando] = useState(null);
  const fecharLancamento = useCallback(() => setLancando(null), []);
  // O lançamento pelo "+" (despesa, registro ou lembrete): primeiro se escolhe o conjunto.
  const [lancandoEm, setLancandoEm] = useState(null);
  const fecharLancarEm = useCallback(() => setLancandoEm(null), []);
  // Uma tela pode tirar a barra de baixo por um tempo (a agenda, com um dia escolhido).
  const [barraOculta, setBarraOculta] = useState(false);
  // A última tela de conjunto mostrada, para o arrasto de lado ao chegar numa seção.
  const telaAnterior = useRef(null);
  const secaoAnterior = useRef("hub");
  const chegada = useRef({ chave: null, lado: null });
  const esconderBarra = useCallback((sim) => setBarraOculta(Boolean(sim)), []);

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

  const comecarACriar = useCallback(() => {
    setFolha(false);
    if (estado) acoes.fecharConjunto();
    setFora({ tela: "criar" });
    aoTopo();
  }, [acoes, estado]);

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
      let id = null;
      try {
        id = acoes.importar(await lerLink(dados));
      } catch {
        id = null;
      }
      if (!id) {
        mostrarAviso("Não consegui abrir esse link de conjunto. Peça um link novo para quem enviou.");
        return;
      }
      abrir(id);
      mostrarAviso("Conjunto aberto pelo link. É uma cópia: o que mudar aqui não muda para quem enviou.");
    };
    abrirDoLink();
    window.addEventListener("hashchange", abrirDoLink);
    return () => window.removeEventListener("hashchange", abrirDoLink);
  }, [acoes, abrir]);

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
    comecarACriar,
    esconderBarra,
    irParaSecao,
    irAoPainel,
    /** Abre o modal de um lançamento (despesa, lembrete, item, registro) por cima da tela. */
    lancarNaFolha: (oque, params = {}) => {
      if (encerrado) return mostrarAviso("Este conjunto está encerrado: só o administrador reativa.");
      setFolha(false);
      setLancando({ oque, ...params });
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
    abrirBusca: ({ aba: abaDaBusca = "conjuntos", animar = false } = {}) => {
      setFora({ tela: "busca", aba: abaDaBusca, animar });
      aoTopo();
    },
    abrirNotificacoes: () => {
      if (estado) ir("notificacoes");
      else setFora({ tela: "notificacoes" });
      aoTopo();
    },
  };

  let corpo;
  let marcarTela = null;
  let comBarra = true;
  let abaAtiva = aba;

  if (fora?.tela === "criar") {
    comBarra = false;
    corpo = (
      <NovoConjunto
        app={app}
        aoCancelar={() => setFora(null)}
        aoCriar={(pedido) => {
          acoes.criarConjuntoNovo(pedido);
          // Logo depois de criar, os primeiros lançamentos; o painel vem no fim deles.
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
    corpo = <Busca app={app} abaInicial={fora.aba} animar={fora.animar} aoVoltar={() => setFora(null)} />;
  } else if (fora?.tela === "notificacoes" && !estado) {
    comBarra = false;
    corpo = <Notificacoes app={app} aoVoltar={() => setFora(null)} />;
  } else if (estado) {
    const rota = pilha[pilha.length - 1] ?? { tela: "hub" };
    const Tela = TELAS_DO_CONJUNTO[rota.tela] ?? Hub;
    comBarra = false;
    abaAtiva = "conjuntos";
    const chave = `${idDoConjunto}-${pilha.length}-${rota.tela}-${rota.vez ?? ""}`;
    corpo = <Tela key={chave} app={app} rota={rota} />;
    // Chegar numa seção do menu de cima (Painel, Financeiro, Agenda, Pessoas)
    // vindo de outra tela: a seção entra arrastada de lado.
    const naSecao = ORDEM_DO_MENU.indexOf(rota.tela);
    if (naSecao >= 0) {
      // O lado é decidido uma vez, quando a tela chega, e fica com ela.
      if (chegada.current.chave !== chave) {
        const veioDeOutra = telaAnterior.current && telaAnterior.current !== chave;
        const antes = ORDEM_DO_MENU.indexOf(secaoAnterior.current);
        chegada.current = { chave, lado: veioDeOutra ? (naSecao >= antes ? "da-direita" : "da-esquerda") : null };
      }
      const { lado } = chegada.current;
      corpo = (
        <div key={chave} className={`arrasto ${lado ? `arrasto--${lado}` : ""}`}>
          {corpo}
        </div>
      );
    }
    marcarTela = { chave, secao: naSecao >= 0 ? rota.tela : null };
  } else if (aba === "conjuntos") {
    corpo = <ListaDeConjuntos app={app} />;
  } else if (aba === "atividade") {
    corpo = <Atividade app={app} />;
  } else if (aba === "perfil") {
    corpo = <Perfil app={app} />;
  } else {
    corpo = <Inicio app={app} />;
  }

  // Depois de mostrar, guarda onde se estava (para o próximo arrasto).
  if (marcarTela) {
    telaAnterior.current = marcarTela.chave;
    if (marcarTela.secao) secaoAnterior.current = marcarTela.secao;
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
        />
      )}

      <Avisos />
    </div>
    </SinoContexto.Provider>
  );
}
