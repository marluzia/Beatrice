import { CabecalhoDaAba } from "../componentes/CabecalhoDoConjunto.jsx";

export default function Atividade({ app }) {
  return (
    <div className="tela">
      <CabecalhoDaAba titulo="Atividade" aoVoltar={app.voltarDaAba} comSino />
      <p className="atividade-aguardando">Aguardando Sir Artur, Sir Charles e Sir Gabriel.</p>
    </div>
  );
}
