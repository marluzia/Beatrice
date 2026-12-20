import { CabecalhoDaAba } from "../componentes/CabecalhoDoConjunto.jsx";

/** Atividade: por enquanto, só o aviso de espera. */
export default function Atividade({ app }) {
  return (
    <div className="tela">
      <CabecalhoDaAba titulo="Atividade" aoVoltar={() => app.escolherAba("inicio")} comSino />
      <p className="atividade-aguardando">Aguardando Sir Artur, Sir Charles e Sir Gabriel.</p>
    </div>
  );
}
