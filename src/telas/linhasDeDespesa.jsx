import { dinheiro } from "../componentes/Interface.jsx";
import { STATUS_DA_DESPESA } from "../nucleo/resumo.js";

const TIPO_EM_TEXTO = { avulsa: "avulsa", ciclica: "recorrente", registrada: "registrada" };

export function LinhaDaDespesa({ d, aoClicar }) {
  const s = d.status ? STATUS_DA_DESPESA[d.status] : null;
  return (
    <button type="button" className={`linha-despesa ${d.naConta === false ? "linha-despesa--fora" : ""}`} onClick={aoClicar}>
      <span>
        <strong>{d.nome}</strong>
        <span>
          <span className={`tipo-despesa tipo-despesa--${d.tipo}`}>{TIPO_EM_TEXTO[d.tipo]}</span> {d.detalhe}
          {d.naConta === false ? (d.fechada ? " · período fechado" : " · fora da conta") : ""}
        </span>
      </span>
      <span className="linha-despesa__fim">
        <strong className="linha-despesa__valor">{d.valor > 0 ? dinheiro(d.valor, { simbolo: false }) : "—"}</strong>
        {s && <span className={`status-despesa status-despesa--${s.tom}`}>{s.rotulo}</span>}
      </span>
    </button>
  );
}

export const destinoDaDespesa = (d) =>
  d.tipo === "ciclica"
    ? ["lancamento", { tipo: "ciclica", id: d.id }]
    : d.tipo === "registrada"
      ? ["lancamento", { tipo: "registro", item: d.item, id: d.registro?.id ?? String(d.id).split(":").pop() }]
      : ["lancamento", { tipo: "avulsa", id: d.id }];
