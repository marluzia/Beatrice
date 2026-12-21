import { useContext } from "react";
import { NaFolha } from "./CabecalhoDoConjunto.jsx";

/**
 * O rodapé de um formulário de lançar: o botão de lançar, esmaecido enquanto
 * falta algo obrigatório (tocar nele assim diz o que falta). No modal de um
 * lançamento, à esquerda dele vem Cancelar, que fecha o modal.
 *
 * Quem abre o formulário pode trocar o nome da esquerda: na etapa
 * Despesas de criar um conjunto, ele é Continuar ou Concluir. Lá também há Voltar (`aoVoltar`):
 * os três ficam lado a lado, Voltar, Lançar e Continuar.
 */
export default function RodapeDeLancar({ rotulo, aoLancar, pronto = true }) {
  const folha = useContext(NaFolha);
  const lancar = (
    <button
      type="button"
      className={`botao botao--largo ${pronto ? "" : "botao--esmaecido"}`}
      aria-disabled={!pronto}
      onClick={aoLancar}
    >
      {rotulo}
    </button>
  );
  if (folha?.aoVoltar) {
    return (
      <div className="rodape-fixo rodape-fixo--tres">
        <button type="button" className="botao botao--fantasma" onClick={folha.aoVoltar}>
          Voltar
        </button>
        {lancar}
        <button type="button" className="botao botao--fantasma" onClick={folha.aoFechar}>
          {folha.rotuloDoFechar ?? "Cancelar"}
        </button>
      </div>
    );
  }
  return (
    <div className={`rodape-fixo ${folha ? "rodape-fixo--com-cancelar" : ""}`}>
      {folha && (
        <button type="button" className="botao botao--fantasma" onClick={folha.aoFechar}>
          {folha.rotuloDoFechar ?? "Cancelar"}
        </button>
      )}
      {lancar}
    </div>
  );
}
