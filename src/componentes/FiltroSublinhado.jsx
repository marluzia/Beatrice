/** `aviso` põe um ponto vermelho no nome e diz o que ele é. */
export default function FiltroSublinhado({ opcoes, valor, aoMudar, rotulo }) {
  return (
    <div className="filtro-sublinhado" role="tablist" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="tab"
          aria-selected={o.valor === valor}
          className="filtro-sublinhado__opcao"
          onClick={() => aoMudar(o.valor)}
        >
          {o.rotulo}
          {o.aviso && <i className="pasta__ponto" aria-label={o.aviso} />}
        </button>
      ))}
    </div>
  );
}
