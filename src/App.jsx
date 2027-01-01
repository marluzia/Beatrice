import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCDR } from "./ganchos/useCDR.js";
import { Avisos, mostrarAviso, SinoContexto } from "./componentes/Interface.jsx";
import { dadosDoLink, lerLink } from "./nucleo/compartilhar/link.js";
import { definirMoedaAtual } from "./nucleo/moedas.js";
import { BarraContexto } from "./componentes/semBarra.js";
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
import Historico from "./telas/Historico.jsx";
import Busca from "./telas/Busca.jsx";
import Pessoas from "./telas/Pessoas.jsx";
import Itens from "./telas/Itens.jsx";
import Lancamento from "./telas/Lancamento.jsx";
import EditarLancamento from "./telas/EditarLancamento.jsx";
import Saldos from "./telas/Saldos.jsx";
import FecharContas from "./telas/FecharContas.jsx";
import AgendaDoConjunto from "./telas/AgendaDoConjunto.jsx";
import DespesaCiclica from "./telas/DespesaCiclica.jsx";
import Notificacoes from "./telas/Notificacoes.jsx";
import { perguntasPara } from "./nucleo/votacao.js";
import Atividade from "./telas/Atividade.jsx";
import Perfil from "./telas/Perfil.jsx";
import Configurar from "./telas/Configurar.jsx";
import CategoriasDoConjunto from "./telas/CategoriasDoConjunto.jsx";
import Ver from "./telas/Ver.jsx";
import VerRelatorios from "./telas/VerRelatorios.jsx";
import AcertoRapido from "./telas/AcertoRapido.jsx";
import LancarEm from "./telas/LancarEm.jsx";
import PrimeirosPassos from "./telas/PrimeirosPassos.jsx";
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

const TELAS_DO_CONJUNTO = {
  hub: Hub,
  historico: Historico,
  saldos: Saldos,
  fechar: FecharContas,
  agenda: AgendaDoConjunto,
  pessoas: Pessoas,
  itens: Itens,
  lancamento: Lancamento,
  editarLancamento: EditarLancamento,
  ciclo: DespesaCiclica,
  configurar: Configurar,
  categorias: CategoriasDoConjunto,
  notificacoes: Notificacoes,
  ver: Ver,
  relatorios: VerRelatorios,
  primeiros: PrimeirosPassos,
  periodoDoConjunto: DetalheDoPeriodo,
};

const COM_BARRA = new Set(["hub", "agenda", "pessoas"]);

const SO_ATIVO = new Set(["fechar", "editarLancamento", "ciclo"]);

export default function App() {
  const cdr = useCDR();
  const { estado, resultado, acoes, conjuntos, panorama, perfil, idDoConjunto } = cdr;

  const [aba, setAba] = useState("inicio");
  const [boasVindasVistas, setBoasVindasVistas] = useState(jaViuAsBoasVindas);
  const [revendoBoasVindas, setRevendoBoasVindas] = useState(false);
  const [tipoDasBoasVindas, setTipoDasBoasVindas] = useState(null);
  const [pilha, setPilha] = useState([{ tela: "hub" }]);
  const [anteriores, setAnteriores] = useState([]);
  const [fora, setFora] = useState(null);
  const [criacao, setCriacao] = useState(null);
  const [folha, setFolha] = useState(false);
  const [lancando, setLancando] = useState(null);
  const fecharLancamento = useCallback(() => setLancando(null), []);
  const [lancandoEm, setLancandoEm] = useState(null);
  const fecharLancarEm = useCallback(() => setLancandoEm(null), []);
  const [barraOculta, setBarraOculta] = useState(false);
  const esconderBarra = useCallback((sim) => setBarraOculta(Boolean(sim)), []);
  const [modais, setModais] = useState(0);
  const segurarBarra = useCallback(() => {
    setModais((n) => n + 1);
    return () => setModais((n) => n - 1);
  }, []);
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

  const surgirIA = useCallback(() => {
    if (!atalhoDaIAJaDecidido()) ativarAtalhoDaIA();
  }, [ativarAtalhoDaIA]);
  const noPainel = Boolean(estado) && !fora && pilha[pilha.length - 1]?.tela === "hub";
  useEffect(() => {
    if (boasVindasVistas && noPainel && !atalhoDaIA && jaViu("hub")) surgirIA();
  }, [boasVindasVistas, noPainel, atalhoDaIA, surgirIA]);

  const encerrado = Boolean(estado?.encerrado);
  const ir = useCallback(
    (tela, params = {}) => {
      if (encerrado && SO_ATIVO.has(tela)) return mostrarAviso("Este conjunto está encerrado: só o administrador reativa.");
      setPilha((p) => [...p, { tela, ...params }]);
      aoTopo();
    },
    [encerrado],
  );

  const irParaSecao = useCallback((tela, params = {}) => {
    setPilha([{ tela: "hub" }, { tela, ...params }]);
    setFolha(false);
    setLancando(null);
    aoTopo();
  }, []);

  const irAoPainel = useCallback(() => {
    setPilha([{ tela: "hub" }]);
    setFolha(false);
    setLancando(null);
    aoTopo();
  }, []);

  const irAAbaDoPainel = useCallback((aba) => {
    irAoPainel();
    setPilha([{ tela: "hub", aba }]);
  }, [irAoPainel]);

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

  const trocar = useCallback((tela, params = {}) => {
    setPilha((p) => [...p.slice(0, -1), { tela, daBusca: p[p.length - 1]?.daBusca, ...params }]);
    aoTopo();
  }, []);

  const lembrar = useCallback((params) => {
    setPilha((p) => [...p.slice(0, -1), { ...p[p.length - 1], ...params }]);
  }, []);

  const sairDoConjunto = useCallback(() => {
    setLancando(null);
    acoes.fecharConjunto();
    setPilha([{ tela: "hub" }]);
    aoTopo();
  }, [acoes]);

  const voltarSem = useCallback((telas) => {
    setPilha((p) => {
      let q = p.slice(0, -1);
      while (q.length > 1 && telas.includes(q[q.length - 1].tela)) q = q.slice(0, -1);
      return q.length ? q : [{ tela: "hub" }];
    });
    aoTopo();
  }, []);

  const daBusca = pilha[pilha.length - 1]?.daBusca;
  const voltarABusca = useCallback(() => {
    sairDoConjunto();
    setFora({ tela: "busca", ...daBusca });
  }, [sairDoConjunto, daBusca]);

  const voltar = useCallback(() => {
    if (daBusca) return voltarABusca();
    if (pilha.length > 1) {
      setPilha((p) => p.slice(0, -1));
      aoTopo();
      return;
    }
    sairDoConjunto();
  }, [pilha.length, sairDoConjunto, daBusca, voltarABusca]);

  const abrir = useCallback(
    (id, destino = null, { daBusca: busca = null } = {}) => {
      if (id !== idDoConjunto) {
        if (estado) acoes.fecharConjunto();
        if (!acoes.abrirConjunto(id)) return;
      }
      const { lancar = null, ...resto } = destino ?? {};
      const alvo = destino && !lancar ? resto : null;
      setAnteriores([]);
      if (busca) setPilha([{ ...(alvo ?? { tela: "hub" }), daBusca: busca }]);
      else setPilha(!alvo ? [{ tela: "hub" }] : alvo.tela === "hub" ? [alvo] : [{ tela: "hub" }, alvo]);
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

  const tocarNaBarra = useCallback(
    (chave) => {
      if (estado) setAnteriores((a) => [...a, { id: idDoConjunto, pilha }]);
      else if (chave !== aba) setAnteriores((a) => [...a, { aba }]);
      escolherAba(chave);
    },
    [estado, idDoConjunto, pilha, aba, escolherAba],
  );

  const voltarDaAba = useCallback(() => {
    const restam = [...anteriores];
    while (restam.length > 0) {
      const ultima = restam.pop();
      if (ultima.id && !acoes.abrirConjunto(ultima.id)) continue;
      setAnteriores(restam);
      if (!ultima.id) return escolherAba(ultima.aba);
      setPilha(ultima.pilha);
      return aoTopo();
    }
    setAnteriores([]);
    escolherAba("inicio");
  }, [anteriores, acoes, escolherAba]);

  const irAosConjuntos = useCallback(
    () => (daBusca ? voltarABusca() : escolherAba("conjuntos")),
    [escolherAba, daBusca, voltarABusca],
  );

  const comecarACriar = useCallback(() => {
    setFolha(false);
    if (estado) acoes.fecharConjunto();
    setFora({ tela: "criar" });
    aoTopo();
  }, [acoes, estado]);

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

  const ultimoLink = useRef(null);
  useEffect(() => {
    const abrirDoLink = async () => {
      const dados = dadosDoLink(window.location.hash);
      if (!dados || ultimoLink.current === dados) return;
      ultimoLink.current = dados;
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch {
      }
      await abrirDadosDoLink(dados);
    };
    abrirDoLink();
    window.addEventListener("hashchange", abrirDoLink);
    return () => window.removeEventListener("hashchange", abrirDoLink);
  }, [abrirDadosDoLink]);

  const nomeDoConjunto = conjuntos.find((c) => c.id === idDoConjunto)?.nome;

  definirMoedaAtual(estado?.moeda);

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
    lembrar,
    voltar,
    voltarSem,
    abrir,
    sairDoConjunto,
    escolherAba,
    irParaAba: tocarNaBarra,
    voltarDaAba,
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
    irAAbaDoPainel,
    voltarParaACriacao,
    lancando: Boolean(lancando),
    lancarNaFolha: (oque, params = {}) => {
      if (encerrado) return mostrarAviso("Este conjunto está encerrado: só o administrador reativa.");
      setFolha(false);
      setLancando({ oque, ...params });
    },
    entrarPeloLink: (texto) => {
      const dados = dadosDoLink(String(texto ?? "").trim());
      return dados ? abrirDadosDoLink(dados) : null;
    },
    apagarTudo: () => {
      acoes.apagarTudo();
      setBoasVindasVistas(false);
      setTipoDasBoasVindas(null);
      setAtalhoDaIA(false);
      escolherAba("inicio");
    },
    reverBoasVindas: () => {
      setTipoDasBoasVindas(null);
      setRevendoBoasVindas(true);
      aoTopo();
    },
    abrirFolhaDeCriar: () => setFolha(true),
    lancarEm: (oque) => {
      setFolha(false);
      if (estado && !encerrado) return setLancando({ oque });
      setLancandoEm(oque);
    },
    abrirAcertoRapido: () => {
      setFora({ tela: "acertoRapido" });
      aoTopo();
    },
    abrirBusca: ({ termo = "" } = {}) => {
      setFora({ tela: "busca", termo });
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

  if (revendoBoasVindas || (!boasVindasVistas && !estado && !fora && panorama.length === 0)) {
    comBarra = false;
    corpo = (
      <BoasVindas
        app={app}
        tipoInicial={tipoDasBoasVindas}
        aoConfirmar={(tipo) => {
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
          setCriacao({ id: acoes.criarConjuntoNovo(pedido), rascunho });
          setPilha([{ tela: "hub" }, { tela: "primeiros" }]);
          setFora(null);
          setAnteriores([]);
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
    corpo = <Busca app={app} termoInicial={fora.termo} abaInicial={fora.aba} aoVoltar={() => setFora(null)} />;
  } else if (fora?.tela === "notificacoes" && !estado) {
    comBarra = false;
    corpo = <Notificacoes app={app} aoVoltar={() => setFora(null)} />;
  } else if (estado) {
    const rota = pilha[pilha.length - 1] ?? { tela: "hub" };
    const Tela = TELAS_DO_CONJUNTO[rota.tela] ?? Hub;
    comBarra = COM_BARRA.has(rota.tela);
    abaAtiva = "conjuntos";
    const chave = `${idDoConjunto}-${pilha.length}-${rota.tela}-${rota.vez ?? ""}`;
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

  if (barraOculta || modais > 0) comBarra = false;
  if (estado && lancando) comBarra = false;
  if (lancandoEm) comBarra = false;

  const sino = { abrir: app.abrirNotificacoes, pendente: panorama.some((p) => p.resumo?.aPagar > 0 || perguntasPara(p.estado, p.resumo?.eu).length > 0) };

  return (
    <SinoContexto.Provider value={sino}>
    <BarraContexto.Provider value={segurarBarra}>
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
          aoEscolher={tocarNaBarra}
          aoCriar={() => setFolha((f) => !f)}
          criando={folha}
          lixeira={arrastandoIA}
          avisos={panorama.some((p) => p.resumo?.aPagar > 0) ? { atividade: "Há algo a pagar" } : undefined}
        />
      )}

      {arrastandoIA && !comBarra && (
        <div className={`lixeira-ia ${arrastandoIA === "sobre" ? "lixeira-ia--sobre" : ""}`} data-lixeira-ia aria-hidden="true">
          <Icone nome="lixo" tamanho={26} espessura={2} />
        </div>
      )}

      {atalhoDaIA && (
        <BotaoIA surgimento={surgimentoDaIA} aoArrastar={setArrastandoIA} aoDescartar={desativarAtalhoDaIA} />
      )}

      <Avisos />
    </div>
    </BarraContexto.Provider>
    </SinoContexto.Provider>
  );
}
