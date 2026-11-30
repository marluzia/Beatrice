import Icone from "./Icone.jsx";

/**
 * O quadradinho que o lápis risca: marcado, um lápis passa e escreve o ✓
 * (o traço se desenha enquanto o lápis anda por ele).
 */
export function CaixaRiscada({ marcada }) {
  return (
    <span className={`escolha-lapis__caixa ${marcada ? "escolha-lapis__caixa--marcada" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22">
        <path className="escolha-lapis__risco" d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" />
      </svg>
      {marcada && (
        <span className="escolha-lapis__lapis">
          <Icone nome="lapis" tamanho={16} />
        </span>
      )}
    </span>
  );
}

/**
 * Uma escolha entre poucas opções (Avulsa | Cíclica, Lista | Nota) como
 * botões lado a lado, cada um com o quadradinho: o escolhido é riscado pelo
 * lápis.
 */
export default function EscolhaComLapis({ opcoes, valor, aoMudar, rotulo }) {
  return (
    <div className="escolha-lapis" role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => {
        const marcada = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={marcada}
            className={`escolha-lapis__opcao ${marcada ? "escolha-lapis__opcao--marcada" : ""}`}
            onClick={() => aoMudar(o.valor)}
          >
            <CaixaRiscada marcada={marcada} />
            <span>{o.rotulo}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Um sim ou não (fixar no quadro) com o mesmo quadradinho riscado pelo lápis. */
export function MarcaComLapis({ marcada, aoMudar, children }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      className={`escolha-lapis__opcao escolha-lapis__opcao--sozinha ${marcada ? "escolha-lapis__opcao--marcada" : ""}`}
      onClick={() => aoMudar(!marcada)}
    >
      <CaixaRiscada marcada={marcada} />
      <span>{children}</span>
    </button>
  );
}
