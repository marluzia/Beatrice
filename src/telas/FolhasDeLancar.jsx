import { useContext, useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { NaFolha } from "../componentes/CabecalhoDoConjunto.jsx";
import EscolhaComLapis from "../componentes/EscolhaComLapis.jsx";
import EntradaDeDespesa, { ENTRADAS } from "./EntradaDeDespesa.jsx";
import LancarDespesa from "./LancarDespesa.jsx";
import LancarLembrete from "./LancarLembrete.jsx";
import LancarRegistro from "./LancarRegistro.jsx";

export const TITULO_DA_FOLHA = {
  despesa: "Lançar despesa",
  lembrete: "Lançar lembrete",
  registro: "Lançar registro",
};

export function DespesaNaFolha({ app, params, comCiclica = app.modo.faturas !== false, aoMudarTipo = null }) {
  const semFaturas = !comCiclica;
  const [tipo, setTipoCru] = useState(!semFaturas && params?.tipo === "ciclica" ? "ciclica" : "avulsa");
  const folha = useContext(NaFolha);
  const [entrada, setEntrada] = useState(null);
  const setTipo = (t) => {
    setTipoCru(t);
    aoMudarTipo?.(t);
  };
  return (
    <>
      {entrada && <EntradaDeDespesa app={app} tipo={entrada} aoVoltar={() => setEntrada(null)} aoFechar={folha?.aoFechar ?? (() => setEntrada(null))} />}
      <div className="entrada__formulario" hidden={Boolean(entrada)}>
      <div className="jeitos-de-lancar jeitos-de-lancar--teclas">
        {ENTRADAS.map((e) => (
          <button key={e.valor} type="button" className="jeito-de-lancar jeito-de-lancar--tecla" onClick={() => setEntrada(e.valor)}>
            <Icone nome={e.icone} tamanho={20} />
            <strong>{e.rotulo}</strong>
          </button>
        ))}
      </div>
      {!semFaturas && (
        <EscolhaComLapis
          opcoes={[
            { valor: "avulsa", rotulo: "Avulsa" },
            { valor: "ciclica", rotulo: "Recorrente" },
          ]}
          valor={tipo}
          aoMudar={setTipo}
          rotulo="Tipo de despesa"
        />
      )}
      <LancarDespesa key={tipo} app={app} rota={{ ...params, tipo }} />
      </div>
    </>
  );
}

export default function ConteudoDaFolha({ app, oque, params = {} }) {
  if (oque === "despesa") return <DespesaNaFolha app={app} params={params} />;
  if (oque === "lembrete") return <LancarLembrete app={app} rota={params} />;
  if (oque === "registro") return <LancarRegistro app={app} rota={params} />;
  return null;
}
