import { simboloDe } from "../nucleo/moedas.js";
import { Ajuda } from "../componentes/index.js";

export function AjudaCentavos() {
  return (
    <Ajuda titulo="Leitura">
      <p>
        A conferência no fim compara as estimativas de despesa das pessoas com o que o
        conjunto deve de verdade. 
      </p>
      <p>
        Divisão exata geralmente possui mais casas decimais que o formato monetário, isso causa arredondamentos. Por exemplo, cem reais entre três pessoas:
      </p>
      <div className="ajuda__conta">
        {`${simboloDe()} 100,00 ÷ 3  =  ${simboloDe()} 33,3333...\n` +
          `arredondando   =  ${simboloDe()} 33,33 para cada\n` +
          `somando         =  ${simboloDe()} 99,99\n` +
          "                   falta 1 centavo"}
      </div>
      <p>
        O centavo não sumiu por erro de cálculo. 3 pessoas juntas não conseguem formar {simboloDe()} 100,00 com fatias iguais em
        centavos inteiros.
      </p>
      <p>
        A CEDER, quando falta ou sobra, avisa exatamente a quantidade que "foge" da conta.
      </p>
      <p>
        Quem cobre a diferença é decisão do grupo, não da calculadora.
      </p>
    </Ajuda>
  );
}