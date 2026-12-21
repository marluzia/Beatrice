import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { AbasDePasta, dinheiro } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao, rotuloDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { todasAsDespesas } from "../nucleo/resumo.js";
import { destinoDaDespesa, LinhaDaDespesa } from "./linhasDeDespesa.jsx";
import { naJanela } from "../nucleo/meses.js";

const normal = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Ver despesas: todas, com busca e filtro por tipo, da mais recente para a mais antiga. */
export default function VerDespesas({ app, rota, embutida = null }) {
  const { estado, resultado, modo, ir } = app;
  const [buscaPropria, setBusca] = useState("");
  // Dentro da tela Ver, a busca e o mês vêm de lá.
  const busca = embutida ? embutida.busca : buscaPropria;
  const [tipo, setTipo] = useState(rota?.tipo ?? "todas");
  const semFaturas = modo.faturas === false;

  const todas = todasAsDespesas(estado, resultado).filter((d) => naJanela(d.dia ?? d.quando, embutida?.janela));
  const filtros = [
    { valor: "todas", rotulo: "Todas" },
    ...[
      { valor: "avulsa", rotulo: "Avulsas" },
      { valor: "ciclica", rotulo: "Cíclicas" },
      { valor: "registrada", rotulo: "Registradas" },
    ].filter((f) => !semFaturas || f.valor === "avulsa"),
    { valor: "aberta", rotulo: "Pendentes" },
    { valor: "paga", rotulo: "Pagas" },
    ...(semFaturas ? [] : [{ valor: "atrasada", rotulo: "Atrasadas" }]),
  ];

  /**
   * Pelo tipo (avulsa, cíclica, registrada) ou pela situação do pagamento.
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

  const pasta = (
      <AbasDePasta opcoes={filtros} valor={tipo} aoMudar={setTipo} rotulo="Filtrar despesas">
        {lista.length === 0 ? (
          <p className="vazio-suave vazio-suave--na-pasta">
            {todas.length === 0
              ? embutida
                ? "Nada lançado neste mês."
                : "Nada lançado ainda."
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
  if (embutida) return pasta;

  return (
    <div className="tela tela--com-rodape">
      <CabecalhoDaSecao app={app} secao="Ver despesas" subsecao={rotuloDaAba(filtros, tipo)} />

      <label className="busca">
        <Icone nome="busca" tamanho={22} />
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar despesa" aria-label="Buscar despesa" />
      </label>

      {pasta}

      <div className="rodape-fixo">
        <button type="button" className="botao botao--largo" onClick={() => ir("despesas")}>
          + Lançar despesa
        </button>
      </div>
    </div>
  );
}
