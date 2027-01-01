import { CabecalhoDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { PainelDoSaldo } from "./SaldoGeral.jsx";

export default function Atividade({ app }) {
  return (
    <div className="tela">
      <CabecalhoDaAba titulo="Atividade" aoVoltar={app.voltarDaAba} comSino />
      <PainelDoSaldo panorama={app.panorama} />
      <p className="atividade-aguardando">Aguardando Sir Artur, Sir Charles e Sir Gabriel.</p>
    </div>
  );
}
