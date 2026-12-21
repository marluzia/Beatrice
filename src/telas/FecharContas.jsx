import { useState } from "react";
import { Navegacao } from "../componentes/index.js";
import { mesDoRelatorio } from "../nucleo/retrato.js";
import { CabecalhoDaSecao, mesEAno } from "../componentes/CabecalhoDoConjunto.jsx";
import { passosDe } from "../nucleo/modos.js";
import { curta, periodoDe } from "../nucleo/resumo.js";
import { cessaoDe } from "../nucleo/cessao.js";
import { mostrarAviso } from "../componentes/Interface.jsx";
import { temPeriodo } from "./Periodo.jsx";
import PassoRateio from "../passos/PassoRateio.jsx";
import { RevisaoAgenda, RevisaoDespesas, RevisaoItens, RevisaoPessoas } from "../passos/Revisao.jsx";
import { secoesDaEtapa, vizinha } from "../passos/secoes.js";

/**
 * Os passos: Pessoas, Itens, Despesas e Agenda são revisão (listas, e a agenda
 * para lançar o que falta); o Fechar é onde o acerto se decide. No evento, o
 * passo "itens" é o das despesas.
 */
const telaDoPasso = (chave, modo) =>
  ({
    moradores: RevisaoPessoas,
    itens: modo.faturas === false ? RevisaoDespesas : RevisaoItens,
    contas: RevisaoDespesas,
    agenda: RevisaoAgenda,
    rateio: PassoRateio,
  })[chave];

/** O dia seguinte ao último dia do período: onde o próximo começa. */
/** Evento e temporada: o acerto fecha as contas e encerra o conjunto. */
export const encerra = (modo) => modo?.faturas === false;

const proximoInicio = (ultimoDia) => {
  const d = new Date(`${ultimoDia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

function aoTopo() {
  try {
    window.scrollTo({ top: 0, behavior: "instant" });
  } catch {
    window.scrollTo(0, 0);
  }
}

/**
 * Fechar contas: o assistente de sempre (pessoas, contas, itens, agenda,
 * rateio), uma seção por vez, com a linha de etapas no topo.
 */
export default function FecharContas({ app, rota }) {
  const { estado, resultado, indicePorId, modo, acoes, nomeDoConjunto, voltar, eu, perfil, ir } = app;
  const passos = passosDe(modo);

  const inicioPedido = rota?.passo ? Math.max(0, passos.findIndex((p) => p.chave === rota.passo)) : 0;
  const [passo, setPasso] = useState(inicioPedido);
  const [secao, setSecao] = useState(() => {
    if (!rota?.secao) return 0;
    const n = secoesDaEtapa(passos[inicioPedido]?.chave, estado, modo).findIndex((s) => s.chave === rota.secao);
    return Math.max(0, n);
  });

  // As faturas pela metade não seguram mais o acerto: o aviso fica em Despesas.
  const preso = false;
  const indiceDasContas = passos.findIndex((p) => p.chave === "contas");
  const secoesDe = (i) => secoesDaEtapa(passos[i]?.chave, estado, modo);

  const irPara = (i, s = 0) => {
    if (preso && indiceDasContas >= 0 && i > indiceDasContas) {
      setPasso(indiceDasContas);
      setSecao(0);
      aoTopo();
      return;
    }
    const alvo = Math.max(0, Math.min(passos.length - 1, i));
    const quantas = secoesDe(alvo).length;
    setPasso(alvo);
    setSecao(Math.max(0, Math.min(quantas - 1, s)));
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
  const travaAoAvancar = preso && ultimaSecao && indiceDasContas >= 0 && indice >= indiceDasContas;
  const rotuloDaProxima = !proxima
    ? "Concluir"
    : proxima.passo === indice
      ? secoes[proxima.secao].titulo
      : passos[proxima.passo].titulo;

  const irParaSecao = (chave) => {
    const n = secoes.findIndex((x) => x.chave === chave);
    if (n >= 0) irPara(indice, n);
  };

  const periodo = periodoDe(estado);

  // Concluir fecha o período: guarda como ficou e abre o próximo, que começa no fim deste.
  // Com centavo sem dono, ainda não dá: alguém precisa ceder antes.
  const concluir = () => {
    if (cessaoDe(estado, resultado).precisaEscolher) {
      mostrarAviso("Antes de concluir, escolha quem cede o centavo que não fecha.");
      return irParaSecao("quemcede");
    }
    // Evento e temporada: fechar as contas é encerrar o conjunto.
    if (encerra(modo)) {
      acoes.encerrarConjunto();
      mostrarAviso(`${modo.chave === "temporada" ? "Temporada encerrada" : "Evento encerrado"}. Só o administrador reativa.`);
      return app.irAoPainel();
    }
    if (!temPeriodo(modo)) return voltar();
    acoes.concluirFechamento();
    mostrarAviso(`Período fechado. O próximo começa em ${curta(proximoInicio(periodo.ate))}.`);
    app.irParaSecao("analise", { aba: "relatorios" });
  };
  // O cabeçalho: o nome do conjunto e "Acertar Novembro/2026"; embaixo, os passos.
  const titulo = temPeriodo(modo) ? `Acertar ${mesEAno(mesDoRelatorio(estado))}` : "Acertar";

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
  };

  return (
    <div className="tela tela--assistente tela--com-rodape">
      <div className="assistente-topo">
        <CabecalhoDaSecao app={app} secao={titulo} />
        <Navegacao
          passos={passos.map((p) => p.titulo)}
          atual={indice}
          aoEscolher={(i) => irPara(i)}
          bloqueadosApos={preso && indiceDasContas >= 0 ? indiceDasContas : undefined}
          secoes={secoes.length > 1 ? secoes.map((x) => x.titulo) : null}
          secaoAtual={nDaSecao}
          aoEscolherSecao={(n) => irPara(indice, n)}
        />
      </div>

      <div className="embutido">
        <Tela {...comuns} />
      </div>

      <div className="rodape-fixo rodape-fixo--dois">
        <button
          type="button"
          className="botao botao--fantasma"
          onClick={() => {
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
          disabled={travaAoAvancar}
          onClick={() => {
            if (!proxima || (ultimaEtapa && ultimaSecao)) concluir();
            else irPara(proxima.passo, proxima.secao);
          }}
        >
          {rotuloDaProxima}
        </button>
      </div>
    </div>
  );
}
