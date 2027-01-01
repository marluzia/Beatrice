import { useState } from "react";
import CalculadoraDoValor from "./CalculadoraDoValor.jsx";
import Icone from "./Icone.jsx";

export default function BotaoDaCalculadora({ rotulo, valor, aoMudar, unidade, aceitaNegativo }) {
  const [calculando, setCalculando] = useState(false);
  return (
    <>
      <button
        type="button"
        className="caixa-com-moeda__calculadora"
        onClick={(e) => {
          e.preventDefault();
          setCalculando(true);
        }}
        aria-label={`Calcular ${rotulo.toLowerCase()}`}
      >
        <Icone nome="calculadora" tamanho={22} />
      </button>
      {calculando && (
        <CalculadoraDoValor
          valorInicial={valor}
          unidade={unidade}
          aceitaNegativo={aceitaNegativo}
          aoCancelar={() => setCalculando(false)}
          aoConfirmar={(v) => {
            aoMudar(v);
            setCalculando(false);
          }}
        />
      )}
    </>
  );
}
