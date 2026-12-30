import { reais } from "../nucleo/formato.js";

export default function LinhaDoSaldo({ titulo, valor, cor }) {
  return (
    <li className="linha-do-saldo">
      <span className="linha-do-saldo__ponto" style={{ background: cor }} aria-hidden="true" />
      <span className="linha-do-saldo__nome">{titulo}</span>
      <strong>{reais(valor)}</strong>
    </li>
  );
}

/** O total cabe na linha dele: quanto mais comprido, menor a letra. */
export const letraDoTotal = (texto) => (texto.length > 12 ? 13 : texto.length > 10 ? 14.5 : 15.5);
