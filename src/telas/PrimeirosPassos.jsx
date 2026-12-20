import { useMemo, useState } from "react";
import CabecalhoDoConjunto, { NaFolha } from "../componentes/CabecalhoDoConjunto.jsx";
import { DespesaNaFolha } from "./FolhasDeLancar.jsx";
import LancarRegistro from "./LancarRegistro.jsx";
import { ItensDoConjunto } from "./Configurar.jsx";
import { registraveisDe } from "../nucleo/lancarEm.js";
import CampoData from "../componentes/CampoData.jsx";
import { diaISO, janelaDoFechamento, partesDoDia, somarDias, ultimoDiaDaJanela } from "../nucleo/calendario.js";
import { DIAS_MAXIMOS, DIAS_MINIMOS } from "../nucleo/periodos.js";
import { hojeISO, periodoDe } from "../nucleo/resumo.js";

/** Cada passo: o nome no cabeçalho e a linha que diz o que fazer nele. */
const PASSOS = {
  despesa: {
    titulo: "Lançar despesa",
    texto: "Lance as despesas que o conjunto já tem. Dá para lançar uma atrás da outra; Continuar segue em frente (ou pula).",
  },
  periodo: {
    titulo: "Definir período",
    texto: `O período delimita o alinhamento financeiro das despesas do grupo e calcula os valores que cabem a cada um nesse intervalo. Tem de ${DIAS_MINIMOS} a ${DIAS_MAXIMOS} dias e pode ser alterado depois.`,
  },
  item: {
    titulo: "Lançar item",
    texto: "Os aparelhos e equipamentos que dividem as contas pelo uso: geladeira, máquina, ar-condicionado. Continuar segue em frente (ou pula).",
  },
  registro: {
    titulo: "Lançar registro",
    texto: "O uso dos itens que você lançou: que dia, quantas vezes ou horas, quem usou. Continuar abre o conjunto.",
  },
};

/** O dia 1 do mês anterior ao de hoje: o início mais cedo que se escolhe ao criar. */
export function primeiroDoMesAnterior(hoje = hojeISO()) {
  const { ano, mes } = partesDoDia(hoje);
  return mes === 1 ? diaISO(ano - 1, 12, 1) : diaISO(ano, mes - 1, 1);
}

/**
 * Definir período, na moradia: começa no dia 1 do mês vigente e vai até o
 * dia 1 do seguinte (o último dia contado é o fim do mês). O início vai até o
 * dia 1 do mês anterior; o fim fica entre 25 e 40 dias depois do início.
 */
function PassoDoPeriodo({ estado, acoes, aoContinuar, aoVoltar }) {
  const janela = janelaDoFechamento(estado.ciclos, estado.periodo, estado.corte);
  const fim = ultimoDiaDaJanela(janela);
  const minimo = primeiroDoMesAnterior();
  const mudar = (de, ultimo) => acoes.definirJanelaDeCorte({ de, ate: somarDias(ultimo, 1) }, { minimo });
  return (
    <>
      <section className="cartao cartao--periodo">
        <strong className="modal-do-periodo__resumo">{periodoDe(estado).texto}</strong>
        <div className="linha-campos linha-campos--duas">
          <CampoData
            rotulo="Início"
            valor={janela.de}
            min={minimo}
            aoMudar={(v) => {
              if (!v || v < minimo) return;
              // Mudou o início: o fim vem junto para caber entre 25 e 40 dias.
              const menor = somarDias(v, DIAS_MINIMOS - 1);
              const maior = somarDias(v, DIAS_MAXIMOS - 1);
              mudar(v, fim < menor ? menor : fim > maior ? maior : fim);
            }}
            etiqueta="Primeiro dia do período"
          />
          <CampoData
            rotulo="Fim"
            valor={fim}
            min={somarDias(janela.de, DIAS_MINIMOS - 1)}
            max={somarDias(janela.de, DIAS_MAXIMOS - 1)}
            aoMudar={(v) => v && v >= janela.de && mudar(janela.de, v)}
            etiqueta="Último dia do período"
          />
        </div>
      </section>
      <RodapeDeVoltarEContinuar aoVoltar={aoVoltar} aoContinuar={aoContinuar} />
    </>
  );
}

/** Num passo sem nada para lançar: Voltar e Continuar, lado a lado. */
function RodapeDeVoltarEContinuar({ aoVoltar, aoContinuar }) {
  return (
    <div className="rodape-fixo rodape-fixo--dois">
      <button type="button" className="botao botao--fantasma" onClick={aoVoltar}>
        Voltar
      </button>
      <button type="button" className="botao" onClick={aoContinuar}>
        Continuar
      </button>
    </div>
  );
}

/**
 * Os Primeiros Passos, logo depois de criar um conjunto: as despesas e,
 * na moradia, o período; num conjunto com despesas cíclicas, os itens e (se algum item foi lançado)
 * os registros. Cada passo tem Continuar no lugar de Cancelar; o último leva
 * ao painel do conjunto.
 */
export default function PrimeirosPassos({ app }) {
  const { estado, modo, acoes, nomeDoConjunto, irAoPainel, voltarParaACriacao } = app;
  // Os passos já vistos, para o Voltar: o último é o de agora.
  const [caminho, setCaminho] = useState(["despesa"]);
  const passo = caminho[caminho.length - 1];
  const setPasso = (proximo) => setCaminho((c) => [...c, proximo]);
  // Voltar (e a seta do cabeçalho) leva ao passo anterior; no primeiro, de volta à criação do conjunto.
  const voltar = () => (caminho.length > 1 ? setCaminho((c) => c.slice(0, -1)) : voltarParaACriacao());
  const comItens = modo.faturas !== false;
  // A moradia (e a familiar, que nasce dela) define o período logo depois das despesas.
  const comPeriodo = modo.chave === "moradia" || modo.chave === "familia";
  // Quantos itens havia ao chegar no passo do item: se aumentou, algum foi lançado.
  const [itensAntes, setItensAntes] = useState(0);

  const continuar = () => {
    if (passo === "despesa" && comPeriodo) return setPasso("periodo");
    if ((passo === "despesa" || passo === "periodo") && comItens) {
      setItensAntes(estado.itens.length);
      return setPasso("item");
    }
    if (passo === "item" && estado.itens.length > itensAntes) return setPasso("registro");
    irAoPainel();
  };
  // Um item recém-lançado só recebe registro quando sai de uma conta cíclica ligada.
  const semRegistraveis = passo === "registro" && registraveisDe(estado).length === 0;
  // Dentro dos passos, o rodapé de lançar tem Voltar, Lançar e Continuar (no lugar de Cancelar).
  const naFolha = useMemo(
    () => ({ aoFechar: continuar, rotuloDoFechar: "Continuar", aoVoltar: voltar }),
    [caminho, estado, itensAntes],
  );

  const { titulo, texto } = PASSOS[passo];
  return (
    <div className="tela tela--com-rodape primeiros-passos">
      {/* O cabeçalho e o título do passo ficam presos no alto; os botões, presos embaixo. */}
      <div className="topo-fixo">
        <CabecalhoDoConjunto nome={nomeDoConjunto} subtitulo="Lançamentos iniciais" aoVoltar={voltar} />
        <h2 className="titulo-tela">{titulo}</h2>
      </div>
      <p className="texto-apoio">{texto}</p>
      <NaFolha.Provider value={naFolha}>
        {passo === "despesa" ? (
          <DespesaNaFolha app={app} params={{}} />
        ) : passo === "periodo" ? (
          <PassoDoPeriodo estado={estado} acoes={acoes} aoContinuar={continuar} aoVoltar={voltar} />
        ) : passo === "item" ? (
          <ItensDoConjunto app={app} soAdicionar />
        ) : semRegistraveis ? (
          <>
            <p className="nota-tipo">
              O item que você lançou ainda não recebe registros: ele precisa sair de uma conta cíclica ligada (luz, água ou
              gás). Lance a fatura da conta e ligue o item a ela em Itens; depois os registros se lançam pelo painel.
            </p>
            <RodapeDeVoltarEContinuar aoVoltar={voltar} aoContinuar={continuar} />
          </>
        ) : (
          <LancarRegistro app={app} rota={{}} />
        )}
      </NaFolha.Provider>
    </div>
  );
}
