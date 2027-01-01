import { useEffect, useRef } from "react";

export default function Filtro({ opcoes, valor, aoMudar, rotulo, pastilhas = false }) {
  const trilho = useRef(null);
  useEffect(() => {
    const caixa = trilho.current;
    const escolhida = pastilhas && caixa?.querySelector('[aria-selected="true"]');
    if (escolhida) caixa.scrollLeft = escolhida.offsetLeft + escolhida.offsetWidth / 2 - caixa.clientWidth / 2;
  }, [valor, pastilhas]);

  return (
    <div className={`filtro ${pastilhas ? "filtro--pastilhas" : "filtro--segmentado"}`} role="tablist" aria-label={rotulo} ref={trilho}>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="tab"
          aria-selected={o.valor === valor}
          className="filtro__opcao"
          onClick={() => aoMudar(o.valor)}
        >
          {o.rotulo}
          {o.aviso && <i className="pasta__ponto" aria-label={o.aviso} />}
        </button>
      ))}
    </div>
  );
}

export function FiltroComFolha({ children, ...filtro }) {
  return (
    <div className="filtro-com-folha">
      <Filtro {...filtro} />
      <div className="pasta__conteudo" role="tabpanel">
        {children}
      </div>
    </div>
  );
}
