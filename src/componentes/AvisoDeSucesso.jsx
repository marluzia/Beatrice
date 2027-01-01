import { useEffect, useRef } from "react";
import Icone from "./Icone.jsx";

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
