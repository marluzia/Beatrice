import { useContext } from "react";
import { NaFolha } from "./CabecalhoDoConjunto.jsx";

/**
 * O rodapé de um formulário de lançar: o botão de lançar, esmaecido enquanto
 * falta algo obrigatório (tocar nele assim diz o que falta). No modal de um
 * lançamento, à esquerda dele vem Cancelar, que fecha o modal.
 *
 * Quem abre o formulário pode trocar o nome da esquerda: nos primeiros
 * lançamentos de um conjunto, ele é Continuar.
 */
export default function RodapeDeLancar({ rotulo, aoLancar, pronto = true }) {
  const folha = useContext(NaFolha);
  return (
    <div className={`rodape-fixo ${folha ? "rodape-fixo--com-cancelar" : ""}`}>
      {folha && (
        <button type="button" className="botao botao--fantasma" onClick={folha.aoFechar}>
          {folha.rotuloDoFechar ?? "Cancelar"}
        </button>
      )}
      <button
        type="button"
        className={`botao botao--largo ${pronto ? "" : "botao--esmaecido"}`}
        aria-disabled={!pronto}
        onClick={aoLancar}
      >
        {rotulo}
      </button>
    </div>
  );
}
