import { dataAgendada } from "../nucleo/lembretes.js";
import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { AbasDePasta } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao, rotuloDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { autoriaDe } from "../nucleo/autoria.js";
import { curta, nomeDe } from "../nucleo/resumo.js";
import { naJanela } from "../nucleo/meses.js";

const normal = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const tituloDe = (l) => (l.tipo === "lista" ? l.titulo || "Lista sem nome" : l.texto || "Nota em branco");

/** Ver lembretes: as listas e as notas, com busca e a pasta Todos | Listas | Notas, numa lista como a de Ver despesas. */
export default function VerLembretes({ app, embutida = null }) {
  const { estado, ir } = app;
  const [buscaPropria, setBusca] = useState("");
  const busca = embutida ? embutida.busca : buscaPropria;
  const [tipo, setTipo] = useState("todos");

  const termo = normal(busca.trim());
  const todos = [...(estado.lembretes ?? [])].filter((l) => naJanela(dataAgendada(l) ?? autoriaDe(l).em ?? l.criadoEm, embutida?.janela)).sort((a, b) =>
    String(autoriaDe(b).em ?? "").localeCompare(String(autoriaDe(a).em ?? "")),
  );
  const lista = todos.filter(
    (l) =>
      (tipo === "todos" || l.tipo === tipo) &&
      (!termo || [l.titulo, l.texto, ...(l.itens ?? []).map((x) => x.texto)].some((t) => normal(t).includes(termo))),
  );

  // A segunda linha: quantos itens feitos (na lista) e quem lançou.
  const detalhe = (l) => {
    const { por } = autoriaDe(l);
    const feitos = (l.itens ?? []).filter((x) => x.feito).length;
    return [l.tipo === "lista" ? `${feitos} de ${(l.itens ?? []).length} feitos` : null, por ? nomeDe(estado, por) : null]
      .filter(Boolean)
      .join(" · ");
  };

  const pasta = (
      <AbasDePasta
        opcoes={[
          { valor: "todos", rotulo: "Todos" },
          { valor: "lista", rotulo: "Listas" },
          { valor: "nota", rotulo: "Notas" },
        ]}
        valor={tipo}
        aoMudar={setTipo}
        rotulo="Tipo de lembrete"
      >
        {lista.length === 0 ? (
          <p className="vazio-suave vazio-suave--na-pasta">
            {todos.length === 0 ? (embutida ? "Nenhum lembrete neste mês." : "Nenhum lembrete lançado ainda.") : "Nenhum lembrete com essa busca."}
          </p>
        ) : (
          <>
            <p className="rotulo-secao rotulo-secao--na-pasta">
              {lista.length} {lista.length === 1 ? "lembrete" : "lembretes"}
            </p>
            {/* Como em Ver despesas: uma linha por lembrete; tocar abre a tela dele. */}
            <div className="cartao-lista">
              {lista.map((l) => (
                <button key={l.id} type="button" className="linha-despesa linha-lembrete" onClick={() => ir("lancamento", { tipo: "lembrete", id: l.id })}>
                  <span>
                    <strong>{tituloDe(l)}</strong>
                    <span>
                      <span className={`tipo-despesa tipo-despesa--${l.tipo === "lista" ? "lembrete" : "nota"}`}>{l.tipo === "lista" ? "lista" : "nota"}</span> {detalhe(l)}
                    </span>
                  </span>
                  <span className="linha-despesa__fim">
                    <strong className="linha-despesa__valor">{dataAgendada(l) ? curta(dataAgendada(l)) : "—"}</strong>
                    {l.fixado && <span className="status-despesa status-despesa--ouro">fixado</span>}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </AbasDePasta>
  );
  if (embutida) return pasta;

  return (
    <div className="tela tela--com-rodape">
      <CabecalhoDaSecao app={app} secao="Ver lembretes" subsecao={{ todos: "Todos", lista: "Listas", nota: "Notas" }[tipo]} />

      <label className="busca">
        <Icone nome="busca" tamanho={22} />
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar lembrete" aria-label="Buscar lembrete" />
      </label>

      {pasta}

      <div className="rodape-fixo">
        <button type="button" className="botao botao--largo" onClick={() => ir("lancarLembrete")}>
          + Lançar lembrete
        </button>
      </div>
    </div>
  );
}
