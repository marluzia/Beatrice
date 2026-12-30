import { useEffect, useMemo } from "react";
import Icone from "./Icone.jsx";
import { useSemBarra } from "./semBarra.js";
import { NaFolha } from "./CabecalhoDoConjunto.jsx";

export default function FolhaDeLancamento({
  titulo,
  aoFechar,
  classe = "folha--lancamento",
  children,
}) {
  useSemBarra();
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
