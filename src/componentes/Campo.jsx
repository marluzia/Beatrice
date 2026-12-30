import { simboloDe } from "../nucleo/moedas.js";
import BotaoDaCalculadora from "./BotaoDaCalculadora.jsx";
import Rotulo from "./Rotulo.jsx";

/** Um campo de texto (`texto`) ou de número; o de número traz a calculadora dentro da caixa. */
export default function Campo({
  rotulo,
  valor,
  aoMudar,
  sufixo,
  placeholder,
  largura = "",
  tipoDeTeclado = "decimal",
  texto = false,
  rotuloSolto = false,
  aceitaNegativo = false,
  maxLength,
}) {
  const caixa = (
    <input
      type="text"
      inputMode={texto ? "text" : tipoDeTeclado}
      value={valor}
      placeholder={placeholder}
      maxLength={maxLength}
      onChange={(e) => aoMudar(e.target.value)}
      className={texto ? "caixa caixa--texto" : "caixa"}
      // Sem isto, o nome do campo levaria junto o do botão da calculadora.
      aria-label={texto ? undefined : rotulo}
    />
  );
  return (
    <label className={`campo ${largura} ${texto ? "" : "campo--com-calculadora"}`}>
      {rotulo && <Rotulo solto={rotuloSolto}>{rotulo}</Rotulo>}
      <span className="campo-corpo">
        {texto ? (
          caixa
        ) : (
          <span className="caixa-com-calculadora">
            {caixa}
            <BotaoDaCalculadora
              rotulo={rotulo ?? "valor"}
              valor={valor}
              aoMudar={aoMudar}
              unidade={sufixo === simboloDe() ? undefined : sufixo ?? ""}
              aceitaNegativo={aceitaNegativo}
            />
          </span>
        )}
        {sufixo && <span className="sufixo">{sufixo}</span>}
      </span>
    </label>
  );
}
