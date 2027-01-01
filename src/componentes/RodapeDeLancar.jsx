import { useContext } from "react";
import { NaFolha } from "./CabecalhoDoConjunto.jsx";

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
