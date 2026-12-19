import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { emBreve } from "../componentes/Interface.jsx";
import EscolhaComLapis from "../componentes/EscolhaComLapis.jsx";
import LancarDespesa from "./LancarDespesa.jsx";
import LancarLembrete from "./LancarLembrete.jsx";
import LancarRegistro from "./LancarRegistro.jsx";
import { ItensDoConjunto } from "./Configurar.jsx";

/** O título de cada modal de lançamento. */
export const TITULO_DA_FOLHA = {
  despesa: "Lançar despesa",
  lembrete: "Lançar lembrete",
  item: "Lançar item",
  registro: "Lançar registro",
};

/**
 * Lançar despesa, no modal: no topo, importar arquivo e foto (teclas
 * pequenas, de calculadora); embaixo, a escolha Avulsa | Cíclica, que começa
 * em branco, e o formulário inteiro logo abaixo (o da avulsa, até escolher a
 * cíclica). Sem marcar a escolha, não se lança. Sem faturas, só há a avulsa.
 */
export function DespesaNaFolha({ app, params, comCiclica = app.modo.faturas !== false, aoMudarTipo = null }) {
  // No "+", a cíclica aparece se algum conjunto da pessoa tem faturas (`comCiclica`).
  const semFaturas = !comCiclica;
  const [tipo, setTipoCru] = useState(semFaturas ? "avulsa" : params?.tipo === "ciclica" || params?.tipo === "avulsa" ? params.tipo : null);
  const setTipo = (t) => {
    setTipoCru(t);
    aoMudarTipo?.(t);
  };
  return (
    <>
      <div className="jeitos-de-lancar jeitos-de-lancar--teclas">
        <button type="button" className="jeito-de-lancar jeito-de-lancar--tecla" onClick={() => emBreve("Importar arquivo")}>
          <Icone nome="importar" tamanho={20} />
          <strong>Importar arquivo</strong>
        </button>
        <button type="button" className="jeito-de-lancar jeito-de-lancar--tecla" onClick={() => emBreve("Lançar por foto")}>
          <Icone nome="camera" tamanho={20} />
          <strong>Foto</strong>
        </button>
      </div>
      {!semFaturas && (
        <EscolhaComLapis
          opcoes={[
            { valor: "avulsa", rotulo: "Avulsa" },
            { valor: "ciclica", rotulo: "Cíclica" },
          ]}
          valor={tipo}
          aoMudar={setTipo}
          rotulo="Tipo de despesa"
        />
      )}
      {/* O formulário já vem inteiro (o da avulsa); a escolha se marca na hora, e sem ela não se lança. */}
      <LancarDespesa
        key={tipo === "ciclica" ? "ciclica" : "avulsa"}
        app={app}
        rota={{ ...params, tipo: tipo ?? "avulsa" }}
        falta={tipo ? null : "Marque se a despesa é avulsa ou cíclica."}
      />
    </>
  );
}

/** O que vai dentro de cada modal de lançamento. */
export default function ConteudoDaFolha({ app, oque, params = {} }) {
  if (oque === "despesa") return <DespesaNaFolha app={app} params={params} />;
  if (oque === "lembrete") return <LancarLembrete app={app} rota={params} />;
  if (oque === "registro") return <LancarRegistro app={app} rota={params} />;
  if (oque === "item") return <ItensDoConjunto app={app} soAdicionar />;
  return null;
}
