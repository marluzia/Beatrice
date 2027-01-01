import { dinheiro } from "../componentes/Interface.jsx";

const PONTO = { paga: "paga", atrasada: "atrasada", avencer: "pendente", aberta: "pendente" };

export function PontoDaDespesa({ status }) {
  const qual = PONTO[status];
  if (!qual) return <i className="ponto-da-despesa" aria-hidden="true" />;
  return <i className={`ponto-da-despesa ponto-da-despesa--${qual}`} role="img" aria-label={qual} title={qual} />;
}

export function LinhaDaDespesa({ d, aoClicar }) {
  return (
    <button type="button" className={`linha-despesa linha-despesa--com-ponto ${d.naConta === false ? "linha-despesa--fora" : ""}`} onClick={aoClicar}>
      <PontoDaDespesa status={d.status} />
      <span>
        <strong>{d.nome}</strong>
        <span>
          {d.subtitulo ?? d.detalhe}
          {d.naConta === false ? (d.fechada ? " · período fechado" : " · fora da conta") : ""}
        </span>
      </span>
      <strong className="linha-despesa__valor">{d.valor > 0 ? dinheiro(d.valor) : "—"}</strong>
    </button>
  );
}

export const destinoDaDespesa = (d) =>
  d.tipo === "ciclica"
    ? ["lancamento", { tipo: "ciclica", id: d.id }]
    : d.tipo === "registrada"
      ? ["lancamento", { tipo: "registro", item: d.item, id: d.registro?.id ?? String(d.id).split(":").pop() }]
      : ["lancamento", { tipo: "avulsa", id: d.id }];
