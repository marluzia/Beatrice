/** Um toggle de poucas opções lado a lado. Uma opção pode vir desabilitada (`desabilitada: true`). */
export default function Segmentado({ opcoes, valor, aoMudar, rotuloDoGrupo }) {
  return (
    <div className="segmentado" role="group" aria-label={rotuloDoGrupo}>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={o.valor === valor}
          disabled={o.desabilitada === true}
          onClick={() => aoMudar(o.valor)}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}
