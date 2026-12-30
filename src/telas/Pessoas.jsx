import { TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import { ApresentacaoDa } from "../componentes/Apresentacao.jsx";
import { Membros } from "./Hub.jsx";

export default function Pessoas({ app }) {
  return (
    <div className="tela">
      <TopoDoConjunto app={app} atual="pessoas" />
      <Membros app={app} />
      <ApresentacaoDa secao="pessoas" />
    </div>
  );
}
