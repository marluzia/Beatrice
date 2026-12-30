import { useState } from "react";
import { AbasDePasta, dinheiro } from "../componentes/Interface.jsx";
import { todasAsDespesas } from "../nucleo/resumo.js";
import { destinoDaDespesa, LinhaDaDespesa } from "./linhasDeDespesa.jsx";
import { naJanela } from "../nucleo/meses.js";

const normal = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export default function VerDespesas({ app, rota, busca, janela }) {
  const { estado, resultado, modo, ir } = app;
  const [tipo, setTipo] = useState(rota?.tipo ?? "todas");
  const semFaturas = modo.faturas === false;

  const todas = todasAsDespesas(estado, resultado).filter((d) => naJanela(d.dia ?? d.quando, janela));
  const filtros = [
    { valor: "todas", rotulo: "Todas" },
    ...[
      { valor: "avulsa", rotulo: "Avulsas" },
      { valor: "ciclica", rotulo: "Recorrentes" },
      { valor: "registrada", rotulo: "Registradas" },
    ].filter((f) => !semFaturas || f.valor === "avulsa"),
    { valor: "aberta", rotulo: "Pendentes" },
    { valor: "paga", rotulo: "Pagas" },
    ...(semFaturas ? [] : [{ valor: "atrasada", rotulo: "Atrasadas" }]),
  ];

  /**
   * Pelo tipo (avulsa, recorrente, registrada) ou pela situação do pagamento.
   * Aberta é o que ninguém pagou e ainda não venceu (a vencer entra aqui);
   * registro de uso não tem pagamento próprio, então não entra nessas três.
   */
  const SITUACOES = { aberta: ["aberta", "avencer"], paga: ["paga"], atrasada: ["atrasada"] };
  const passa = (d) =>
    tipo === "todas" ||
    d.tipo === tipo ||
    (SITUACOES[tipo] && d.tipo !== "registrada" && SITUACOES[tipo].includes(d.status));

  const termo = normal(busca.trim());
  const lista = todas.filter(
    (d) => passa(d) && (!termo || normal(d.nome).includes(termo) || normal(d.detalhe).includes(termo)),
  );
  const total = lista.reduce((s, d) => s + (d.tipo === "registrada" || d.naConta === false ? 0 : d.valor), 0);

  return (
    <AbasDePasta opcoes={filtros} valor={tipo} aoMudar={setTipo} rotulo="Filtrar despesas">
      {tipo === "registrada" && (
        <button type="button" className="link-sublinhado ver__registros" onClick={() => ir("ver", { simbolo: "registros" })}>
          Ver registros por item
        </button>
      )}
      {lista.length === 0 ? (
        <p className="vazio-suave vazio-suave--na-pasta">
          {todas.length === 0
            ? "Nada lançado neste mês."
            : termo
              ? "Nenhuma despesa com essa busca."
              : { aberta: "Nenhuma despesa pendente.", paga: "Nenhuma despesa paga ainda.", atrasada: "Nenhuma despesa atrasada." }[tipo] ??
                "Nenhuma despesa aqui."}
        </p>
      ) : (
        <>
          <p className="rotulo-secao rotulo-secao--na-pasta">
            {lista.length} {lista.length === 1 ? "lançamento" : "lançamentos"}
            {tipo !== "registrada" ? ` · ${dinheiro(total)}` : ""}
          </p>
          <div className="cartao-lista">
            {lista.map((d) => (
              <LinhaDaDespesa key={`${d.tipo}-${d.id}`} d={d} aoClicar={() => ir(...destinoDaDespesa(d))} />
            ))}
          </div>
        </>
      )}
    </AbasDePasta>
  );
}
