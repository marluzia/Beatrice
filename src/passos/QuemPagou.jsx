import { Rotulo } from "../componentes/index.js";
import ListaDePessoas from "../componentes/ListaDePessoas.jsx";

export default function QuemPagou({ pessoas, indicePorId, valor, aoMudar, semNinguem, comAlguem }) {
  return (
    <div className="grupo quem-pagou">
      <Rotulo>Quem paga</Rotulo>
      <ListaDePessoas
        uma
        rotulo="Quem paga"
        pessoas={pessoas}
        indicePorId={indicePorId}
        selecionados={valor ? [valor] : []}
        aoMudar={(ids) => aoMudar(ids[0] ?? null)}
      />
      {(valor ? comAlguem : semNinguem) && <p className="dica">{valor ? comAlguem : semNinguem}</p>}
    </div>
  );
}
