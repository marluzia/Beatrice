import { useEffect, useRef } from "react";
import Icone from "./Icone.jsx";

/**
 * O aviso de sucesso depois de lançar. Ao aparecer, a tela (ou o modal de
 * lançar, que rola por conta própria) vai até ele. Para rolar de novo a cada
 * lançamento, quem usa passa `key` com o número de lançados.
 */
export default function AvisoDeSucesso({ children }) {
  const caixa = useRef(null);
  useEffect(() => {
    const el = caixa.current;
    if (!el?.scrollIntoView) return;
    const suave = !(typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    el.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "center" });
  }, []);
  return (
    <div className="sucesso" role="status" ref={caixa}>
      <Icone nome="check" tamanho={20} espessura={2.4} />
      <span>{children}</span>
    </div>
  );
}
