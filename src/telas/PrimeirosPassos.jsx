import { useState } from "react";
import { NaFolha } from "../componentes/CabecalhoDoConjunto.jsx";
import TopoDaCriacao, { etapasDaCriacao } from "../componentes/TopoDaCriacao.jsx";
import { DespesaNaFolha } from "./FolhasDeLancar.jsx";
import EscolherItens from "./EscolherItens.jsx";
import { EscolhaDePeriodo, mensagemDoPeriodo } from "../componentes/EscolhaDeDatas.jsx";
import { escolhaDoPeriodo } from "./Periodo.jsx";

/** A linha que diz o que fazer em cada etapa. */
const TEXTOS = {
  Itens: "Toque nos aparelhos e equipamentos que o conjunto divide pelo uso. Quanto cada um gasta se configura depois, em Itens.",
  Despesas: "Lance as despesas que o conjunto já tem. Dá para lançar uma atrás da outra.",
  Período: "O intervalo em que as despesas se somam e se dividem. Dá para mudar depois, no lápis do Painel.",
};

/**
 * A etapa Período: o calendário já aberto, com o período de agora marcado (o
 * mês de hoje; na temporada, uma semana). Escolhido só o início, Concluir
 * espera o fim. O texto de cima diz o que falta escolher.
 */
function EscolherPeriodo({ app, aoVoltar, aoConcluir }) {
  const { aoMudar, ...escolha } = escolhaDoPeriodo(app, { criando: true });
  const [pelaMetade, setPelaMetade] = useState(null);
  const mudar = (r) => {
    if (r.de && r.ate) {
      aoMudar(r.de, r.ate);
      setPelaMetade(null);
    } else setPelaMetade(r);
  };
  return (
    <>
      <p className="texto-apoio">
        {TEXTOS.Período} <span aria-live="polite">{mensagemDoPeriodo({ ...escolha, ...pelaMetade })}</span>
      </p>
      <section className="cartao">
        <EscolhaDePeriodo {...escolha} {...pelaMetade} aoMudar={mudar} />
      </section>
      <div className="rodape-fixo rodape-fixo--dois">
        <button type="button" className="botao botao--fantasma" onClick={aoVoltar}>
          Voltar
        </button>
        <button type="button" className="botao" disabled={pelaMetade !== null} onClick={aoConcluir}>
          Concluir
        </button>
      </div>
    </>
  );
}

/**
 * As últimas etapas de criar um conjunto, já com ele criado: os itens (menos
 * no evento e na temporada), as despesas e o período (menos no evento). Concluir leva ao painel. Voltar da
 * primeira delas, ou tocar em Conjunto ou Pessoas, reabre a criação
 * (NovoConjunto) naquela etapa.
 */
export default function PrimeirosPassos({ app }) {
  const { modo, irAoPainel, voltarParaACriacao, aoTopo } = app;
  const etapas = etapasDaCriacao(modo);
  const [etapa, setEtapa] = useState(etapas[2]);
  const indice = etapas.indexOf(etapa);

  const irPara = (nome) => {
    if (!TEXTOS[nome]) return voltarParaACriacao(nome);
    setEtapa(nome);
    aoTopo();
  };
  const voltar = () => irPara(etapas[indice - 1]);
  const avancar = () => irPara(etapas[indice + 1]);
  // Em Despesas, o rodapé de lançar tem Voltar, Lançar e Continuar (Concluir, se é a última).
  const ultima = indice === etapas.length - 1;
  const naFolha = { aoFechar: ultima ? irAoPainel : avancar, rotuloDoFechar: ultima ? "Concluir" : "Continuar", aoVoltar: voltar };

  return (
    <div className="tela tela--com-rodape primeiros-passos">
      <TopoDaCriacao modo={modo} etapa={etapa} aoVoltar={voltar} aoEscolher={irPara} />
      {etapa !== "Período" && <p className="texto-apoio">{TEXTOS[etapa]}</p>}
      {etapa === "Itens" ? (
        <>
          <EscolherItens app={app} />
          <div className="rodape-fixo rodape-fixo--dois">
            <button type="button" className="botao botao--fantasma" onClick={voltar}>
              Voltar
            </button>
            <button type="button" className="botao" onClick={avancar}>
              Continuar
            </button>
          </div>
        </>
      ) : etapa === "Período" ? (
        <EscolherPeriodo app={app} aoVoltar={voltar} aoConcluir={irAoPainel} />
      ) : (
        <NaFolha.Provider value={naFolha}>
          <DespesaNaFolha app={app} params={{}} />
        </NaFolha.Provider>
      )}
    </div>
  );
}
