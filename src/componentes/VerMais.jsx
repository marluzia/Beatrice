export default function VerMais({ oQue, aberta, aoClicar, texto = aberta ? "Ver menos" : "Ver mais" }) {
  return (
    <button type="button" className="ver-mais" aria-label={`${texto} ${oQue}`} aria-expanded={aberta} onClick={aoClicar}>
      {texto}
    </button>
  );
}
