import { useMemo, useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { AbasDePasta, centavosEmDinheiro } from "../componentes/Interface.jsx";
import { ATE_VER_MAIS } from "../nucleo/limites.js";
import { normal } from "../nucleo/meses.js";
import { hojeISO } from "../nucleo/resumo.js";
import { periodoDetalhado } from "../nucleo/retrato.js";
import { LinhaDoRelatorio, relatoriosDe } from "./Relatorios.jsx";
import { BarraDeMeses } from "./Ver.jsx";

function analisar(app, relatorios) {
  const periodos = [];
  const pessoas = new Map();
  const despesas = new Map();
  const somar = (mapa, chave, nome, valor) => mapa.set(chave, { chave, nome, valor: (mapa.get(chave)?.valor ?? 0) + valor });
  for (const r of relatorios) {
    const d = periodoDetalhado(app.estado, app.resultado, r.chave, { hoje: hojeISO() });
    if (!d) continue;
    if (d.total != null) periodos.push({ chave: r.chave, nome: r.titulo, valor: d.total });
    for (const p of d.pessoas) {
      somar(pessoas, p.id, p.nome, p.parte ?? 0);
      for (const i of p.individual?.participacoes ?? []) somar(despesas, i.item, i.item, i.total * 100);
    }
  }
  const doMaior = (mapa) => [...mapa.values()].filter((x) => Math.round(x.valor) > 0).sort((a, b) => b.valor - a.valor);
  return { periodos, pessoas: doMaior(pessoas), despesas: doMaior(despesas) };
}

function Quadro({ titulo, linhas }) {
  const [tudo, setTudo] = useState(false);
  if (linhas.length === 0) return null;
  const maior = Math.max(1, ...linhas.map((l) => l.valor));
  return (
    <section className="analise" aria-label={titulo}>
      <h3 className="rotulo">{titulo}</h3>
      <ul className="analise__linhas">
        {(tudo ? linhas : linhas.slice(0, ATE_VER_MAIS)).map((l) => (
          <li key={l.chave}>
            <span>{l.nome}</span>
            <strong>{centavosEmDinheiro(Math.round(l.valor))}</strong>
            <i style={{ width: `${(l.valor / maior) * 100}%` }} aria-hidden="true" />
          </li>
        ))}
      </ul>
      {linhas.length > ATE_VER_MAIS && (
        <button type="button" className="link-mono link-mono--centro" onClick={() => setTudo((v) => !v)}>
          {tudo ? "Mostrar menos" : `Ver mais ${linhas.length - ATE_VER_MAIS}`}
        </button>
      )}
    </section>
  );
}

export default function VerRelatorios({ app, rota }) {
  const [busca, setBusca] = useState("");
  const aba = rota?.aba ?? "periodo";
  const todos = relatoriosDe(app);
  const anos = [...new Set(todos.map((r) => r.ano))].sort((a, b) => a - b).map((a) => ({ chave: String(a), rotulo: String(a) }));
  const ano = anos.some((a) => a.chave === rota?.ano) ? rota.ano : String(todos[0].ano);
  const doAno = todos.filter((r) => String(r.ano) === ano);

  const termo = normal(busca.trim());
  const passa = (...textos) => !termo || textos.some((t) => normal(t).includes(termo));
  const lista = doAno.filter((r) => passa(r.titulo, r.detalhe, r.fechado ? "fechado" : "vigente"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const analise = useMemo(() => (aba === "analise" ? analisar(app, doAno) : null), [aba, ano, app.estado, app.resultado]);
  const achados = (linhas) => linhas.filter((l) => passa(l.nome));
  const quadros = analise && [
    { titulo: "Por período", linhas: achados(analise.periodos) },
    { titulo: "Por pessoa", linhas: achados(analise.pessoas) },
    { titulo: "Maiores despesas", linhas: achados(analise.despesas) },
  ];

  return (
    <div className="tela tela--ver">
      <CabecalhoDaSecao app={app} secao="Relatórios" />
      <label className="busca">
        <Icone nome="busca" tamanho={22} />
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar relatórios" aria-label="Buscar relatórios" />
      </label>
      <BarraDeMeses meses={anos} valor={ano} aoMudar={(a) => app.lembrar({ ano: a })} rotulo="Ano" />
      <div className="ver__pasta">
        <AbasDePasta
          opcoes={[
            { valor: "periodo", rotulo: "Período" },
            { valor: "analise", rotulo: "Análise" },
          ]}
          valor={aba}
          aoMudar={(v) => app.lembrar({ aba: v })}
          rotulo="O que ver dos relatórios"
        >
          {aba === "periodo" &&
            (lista.length === 0 ? (
              <p className="vazio-suave vazio-suave--na-pasta">Nenhum relatório com essa busca.</p>
            ) : (
              <>
                <p className="rotulo-secao rotulo-secao--na-pasta">
                  {lista.length} {lista.length === 1 ? "relatório" : "relatórios"}
                </p>
                <div className="cartao-lista">
                  {lista.map((r) => (
                    <LinhaDoRelatorio key={r.chave} app={app} relatorio={r} />
                  ))}
                </div>
              </>
            ))}
          {quadros &&
            (quadros.every((q) => q.linhas.length === 0) ? (
              <p className="vazio-suave vazio-suave--na-pasta">{termo ? "Nada com essa busca." : "Ainda não há valores para analisar neste ano."}</p>
            ) : (
              quadros.map((q) => <Quadro key={q.titulo} {...q} />)
            ))}
        </AbasDePasta>
      </div>
    </div>
  );
}
