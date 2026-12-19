import { useEffect, useMemo } from "react";
import Icone from "./Icone.jsx";
import { NaFolha } from "./CabecalhoDoConjunto.jsx";

/**
 * O modal de um lançamento (Lançar despesa, lembrete, item ou registro): sobe
 * de baixo como "O que vamos criar?", com o título e, logo embaixo, o
 * formulário de lançar à mão. Dentro dele, as telas de lançar não mostram o
 * cabeçalho do conjunto (o título é o da folha).
 */
export default function FolhaDeLancamento({
  titulo,
  aoFechar,
  classe = "folha--lancamento",
  children,
}) {
  const naFolha = useMemo(() => ({ aoFechar }), [aoFechar]);
  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && aoFechar();
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  return (
    <div className="folha-fundo" onClick={aoFechar}>
      <section className={`folha ${classe}`} role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <span className="folha__alca" aria-hidden="true" />
        <div className="folha__topo">
          <h2 className="titulo-tela">{titulo}</h2>
          <button type="button" className="icone-botao" onClick={aoFechar} aria-label="Fechar">
            <Icone nome="x" tamanho={22} />
          </button>
        </div>
        <NaFolha.Provider value={naFolha}>{children}</NaFolha.Provider>
      </section>
    </div>
  );
}
