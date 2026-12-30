import { useState } from "react";
import CalculadoraDoValor from "./CalculadoraDoValor.jsx";
import Icone from "./Icone.jsx";

/**
 * Abre a calculadora e põe o resultado no campo. Sem `unidade`, o número é dinheiro; com
 * ela (kWh, h, %, ou "" quando não há nenhuma), é uma quantidade.
 */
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
