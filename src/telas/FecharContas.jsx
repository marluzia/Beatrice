import { useMemo, useState } from "react";
import { Navegacao } from "../componentes/index.js";
import { mesDoRelatorio } from "../nucleo/retrato.js";
import { CabecalhoDaSecao, mesEAno } from "../componentes/CabecalhoDoConjunto.jsx";
import { encerra, passosDe } from "../nucleo/modos.js";
import { acertoDe } from "../nucleo/acerto.js";
import { calcular } from "../nucleo/adaptador.js";
import { semPendentes } from "../nucleo/naConta.js";
import AvisoDeAcertar from "./AvisoDeAcertar.jsx";
import { curta, hojeISO } from "../nucleo/resumo.js";
import { cessaoDe } from "../nucleo/cessao.js";
import { mostrarAviso } from "../componentes/Interface.jsx";
import { temPeriodo } from "../nucleo/modos.js";
import { acertaDesde, ateHoje, janelaDoAcerto } from "../nucleo/periodos.js";
import PassoRateio from "../passos/PassoRateio.jsx";
import { RevisaoAgenda, RevisaoDespesas, RevisaoItens, RevisaoPessoas } from "../passos/Revisao.jsx";
import { secoesDaEtapa, vizinha } from "../passos/secoes.js";

const AS_TRANSFERENCIAS = secoesDaEtapa("rateio").findIndex((s) => s.chave === "transferencias");

const telaDoPasso = (chave, modo) =>
  ({
    moradores: RevisaoPessoas,
    itens: modo.faturas === false ? RevisaoDespesas : RevisaoItens,
    contas: RevisaoDespesas,
    agenda: RevisaoAgenda,
    rateio: PassoRateio,
  })[chave];

function aoTopo() {
  try {
    window.scrollTo({ top: 0, behavior: "instant" });
  } catch {
    window.scrollTo(0, 0);
  }
}

export default function FecharContas({ app, rota }) {
  const { estado, resultado, indicePorId, modo, acoes, nomeDoConjunto, voltar, lembrar, eu, perfil, ir } = app;
  const passos = passosDe(modo);
  const hoje = hojeISO();
  const [acertado, setAcertado] = useState(rota?.acertado ?? null);
  const noAcerto = useMemo(() => {
    if (acertado) return acertado;
    const e = semPendentes(encerra(modo) ? estado : ateHoje(estado, hoje));
    return { estado: e, resultado: calcular(e), pendentes: acertoDe(estado, resultado).diretas.map((d) => d.nome) };
  }, [estado, resultado, modo, hoje, acertado]);

  const inicioPedido = rota?.passo ? Math.max(0, passos.findIndex((p) => p.chave === rota.passo)) : 0;
  const [passo, setPasso] = useState(inicioPedido);
  const [secao, setSecao] = useState(() => {
    if (!rota?.secao) return 0;
    const n = secoesDaEtapa(passos[inicioPedido]?.chave).findIndex((s) => s.chave === rota.secao);
    return Math.max(0, rota.acertado ? n : Math.min(n, AS_TRANSFERENCIAS - 1));
  });

  const secoesDe = (i) => secoesDaEtapa(passos[i]?.chave);

  const [avisando, setAvisando] = useState(null);
  const irPara = (i, s = 0) => {
    const alvo = Math.max(0, Math.min(passos.length - 1, i));
    const acerta = passos[alvo].chave === "rateio" && s >= AS_TRANSFERENCIAS;
    if (acertado) return acerta ? mudarPara(alvo, s) : mostrarAviso("O conjunto já foi acertado: o que fechou não se altera mais.");
    if (!acerta) return mudarPara(alvo, s);
    const desde = encerra(modo) ? null : acertaDesde(estado, hoje);
    if (desde) return mostrarAviso(`O período ainda não tem 25 dias: dá para acertar a partir de ${curta(desde)}.`);
    if (cessaoDe(noAcerto.estado, noAcerto.resultado).precisaEscolher || acertoDe(noAcerto.estado, noAcerto.resultado).precisaCeder) {
      mostrarAviso("Antes de acertar, escolha quem cede o centavo que não fecha.");
      return mudarPara(alvo, 0);
    }
    setAvisando([alvo, s]);
  };
  const mudarPara = (i, s) => {
    const alvo = Math.max(0, Math.min(passos.length - 1, i));
    const secoesDoAlvo = secoesDe(alvo);
    const n = Math.max(0, Math.min(secoesDoAlvo.length - 1, s));
    setPasso(alvo);
    setSecao(n);
    lembrar({ passo: passos[alvo].chave, secao: secoesDoAlvo[n].chave });
    aoTopo();
  };

  const indice = Math.min(passo, passos.length - 1);
  const atual = passos[indice];
  const Tela = telaDoPasso(atual.chave, modo);
  const secoes = secoesDe(indice);
  const nDaSecao = Math.min(secao, secoes.length - 1);
  const ultimaSecao = nDaSecao === secoes.length - 1;
  const ultimaEtapa = indice === passos.length - 1;
  const quantas = passos.map((_, i) => secoesDe(i).length);

  const proxima = vizinha({ passo: indice, secao: nDaSecao }, 1, quantas);
  const rotuloDaProxima = !proxima
    ? "Concluir"
    : proxima.passo === indice
      ? secoes[proxima.secao].titulo
      : passos[proxima.passo].titulo;

  const irParaSecao = (chave) => {
    const n = secoes.findIndex((x) => x.chave === chave);
    if (n >= 0) irPara(indice, n);
  };

  const acertar = () => {
    const [i, s] = avisando;
    setAvisando(null);
    if (encerra(modo)) {
      acoes.encerrarConjunto();
      mostrarAviso(`${modo.chave === "temporada" ? "Temporada encerrada" : "Evento encerrado"}. Só o administrador reativa.`);
    } else {
      acoes.acertarConjunto(hoje);
      mostrarAviso(`Período fechado. O próximo começa em ${curta(janelaDoAcerto(estado, hoje).ate)}.`);
    }
    setAcertado(noAcerto);
    lembrar({ acertado: noAcerto });
    mudarPara(i, s);
  };

  const concluir = () => (encerra(modo) ? app.irAoPainel() : app.irAAbaDoPainel("relatorios"));
  const titulo = temPeriodo(modo) ? `Acertar ${mesEAno(mesDoRelatorio(acertado?.estado ?? estado))}` : "Acertar";

  const comuns = {
    estado,
    resultado,
    indicePorId,
    modo,
    acoes,
    nomeDoConjunto,
    secao: secoes[nDaSecao].chave,
    irParaSecao,
    eu,
    perfil,
    ir,
    app,
    dia: rota?.dia ?? null,
  };

  return (
    <div className="tela tela--assistente tela--com-rodape">
      <div className="assistente-topo">
        <CabecalhoDaSecao app={app} secao={titulo} />
        <Navegacao
          passos={passos.map((p) => p.titulo)}
          atual={indice}
          aoEscolher={(i) => irPara(i)}
          secoes={secoes.length > 1 ? secoes.map((x) => x.titulo) : null}
          secaoAtual={nDaSecao}
          aoEscolherSecao={(n) => irPara(indice, n)}
        />
      </div>

      <div className="embutido">
        <Tela {...comuns} {...(atual.chave === "rateio" ? noAcerto : {})} />
      </div>

      <div className="rodape-fixo rodape-fixo--dois">
        <button
          type="button"
          className="botao botao--fantasma"
          onClick={() => {
            if (acertado && nDaSecao <= AS_TRANSFERENCIAS) return concluir();
            const anterior = vizinha({ passo: indice, secao: nDaSecao }, -1, quantas);
            if (anterior) irPara(anterior.passo, anterior.secao);
            else voltar();
          }}
        >
          Voltar
        </button>
        <button
          type="button"
          className="botao"
          onClick={() => {
            if (!proxima || (ultimaEtapa && ultimaSecao)) concluir();
            else irPara(proxima.passo, proxima.secao);
          }}
        >
          {rotuloDaProxima}
        </button>
      </div>
      {avisando && <AvisoDeAcertar estado={estado} modo={modo} efetiva aoFechar={() => setAvisando(null)} aoContinuar={acertar} />}
    </div>
  );
}
