import { useCallback, useState } from "react";
import { FolhaDeExportar } from "../componentes/ExportarRelatorio.jsx";
import Segmentado from "../componentes/Segmentado.jsx";
import Icone from "../componentes/Icone.jsx";
import { Avatar, centavosEmDinheiro, dinheiro, tomDoSaldo } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { temPeriodo } from "../nucleo/modos.js";
import { tituloDoRelatorio } from "../nucleo/relatorio.js";
import { periodoDetalhado } from "../nucleo/retrato.js";
import { curta, hojeISO } from "../nucleo/resumo.js";

/** O relatório de uma pessoa: de onde veio o valor, a participação em cada item e os dias contados. */
function RelatorioIndividual({ pessoa }) {
  const r = pessoa.individual;
  if (!r) {
    return (
      <p className="ajuda-campo detalhe-do-periodo__individual">
        Este período fechou antes de o app guardar o relatório de cada pessoa: ficou só a parte de cada um.
      </p>
    );
  }
  return (
    <div className="detalhe-do-periodo__individual">
      {pessoa.saldo != null && (
        <dl className="detalhe-do-periodo__numeros">
          <div>
            <dt>Parte</dt>
            <dd>{centavosEmDinheiro(pessoa.parte)}</dd>
          </div>
          <div>
            <dt>Adiantou</dt>
            <dd>{centavosEmDinheiro(pessoa.pagou)}</dd>
          </div>
          <div>
            <dt>Saldo</dt>
            <dd className={`valor--${tomDoSaldo(pessoa.saldo / 100)}`}>{centavosEmDinheiro(pessoa.saldo, { sinal: true })}</dd>
          </div>
        </dl>
      )}
      {r.linhas.length > 0 && (
        <>
          <h4 className="rotulo">De onde veio o valor</h4>
          <ul className="detalhe-do-periodo__linhas">
            {r.linhas.map((l, i) => (
              <li key={i}>
                <span>{l.nome}</span>
                <strong>{dinheiro(l.valor)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {r.participacoes.length > 0 && (
        <>
          <h4 className="rotulo">Participação em cada item</h4>
          <ul className="detalhe-do-periodo__linhas">
            {r.participacoes.map((p, i) => (
              <li key={i}>
                <span>
                  {p.item} · {(p.proporcao * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                  {p.detalhe && <small>{p.detalhe}</small>}
                </span>
                <strong>{dinheiro(p.total)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {r.presenca.length > 0 && (
        <>
          <h4 className="rotulo">Dias contados</h4>
          <ul className="detalhe-do-periodo__linhas">
            {r.presenca.map((p, i) => (
              <li key={i}>
                <span>Na {p.conta}</span>
                <strong>
                  {p.contados} de {p.de}
                </strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

const VISTAS = [
  { valor: "dados", texto: "Dados" },
  { valor: "divisao", texto: "Divisão" },
  { valor: "transferencias", texto: "Transferências" },
];

/**
 * O relatório de um conjunto num período: a consolidação dele. O título é o
 * Mês/Ano e o nome do conjunto, com o exportar ao lado; embaixo, o toggle
 * Dados (intervalo, total e pessoas) | Divisão (tocar no nome abre o relatório
 * individual) | Transferências.
 */
function Relatorio({ app, periodo = "aberto" }) {
  const { estado, resultado, nomeDoConjunto, eu, modo } = app;
  const [vista, setVista] = useState("dados");
  const [aberta, setAberta] = useState(null);
  const [exportando, setExportando] = useState(false);
  const fecharExportar = useCallback(() => setExportando(false), []);
  const d = periodoDetalhado(estado, resultado, periodo, { hoje: hojeISO(), nomeDoConjunto });

  if (!d) return <p className="vazio-suave">Este relatório não existe mais.</p>;

  const titulo = tituloDoRelatorio(d.titulo, nomeDoConjunto);
  const status = <span className={`status-despesa status-despesa--${d.fechado ? "agua" : "ouro"}`}>{d.fechado ? "fechado" : "vigente"}</span>;

  return (
    <div className="detalhe-do-periodo">
      <div className="detalhe-do-periodo__topo">
        <h2 className="titulo-secao__texto">{titulo}</h2>
        <button type="button" className="icone-botao" onClick={() => setExportando(true)} aria-label="Exportar relatório">
          <Icone nome="exportar" tamanho={24} />
        </button>
      </div>

      {exportando && <FolhaDeExportar oque="relatório" titulo={titulo} texto={d.texto} arquivo={d.arquivo} aoFechar={fecharExportar} />}

      <Segmentado rotuloDoGrupo="O que ver do relatório" opcoes={VISTAS} valor={vista} aoMudar={setVista} />

      {vista === "dados" && (
      <section className="detalhe-do-periodo__secao" aria-label="Dados">
        <div className="cartao-lista">
          {/* O evento não tem período: só a situação dele. */}
          <div className="linha-despesa linha-despesa--estatica">
            <span>
              <strong>{temPeriodo(modo) ? "Intervalo" : "Situação"}</strong>
              {temPeriodo(modo) && (
                <span>
                  de {curta(d.de)} a {curta(d.ultimoDia)} · {d.dias} {d.dias === 1 ? "dia" : "dias"}
                </span>
              )}
            </span>
            <span className="linha-despesa__fim">{status}</span>
          </div>
          {d.total != null && (
            <div className="linha-despesa linha-despesa--estatica">
              <span>
                <strong>Total</strong>
                {d.pago != null && (
                  <span>
                    {centavosEmDinheiro(d.pago)} pago · {centavosEmDinheiro(d.pendente)} pendente
                  </span>
                )}
              </span>
              <span className="linha-despesa__fim">
                <strong>{centavosEmDinheiro(d.total)}</strong>
              </span>
            </div>
          )}
          <div className="linha-despesa linha-despesa--estatica">
            <span>
              <strong>Pessoas</strong>
              <span>{d.pessoas.map((p) => p.nome).join(", ") || "Ninguém ainda"}</span>
            </span>
          </div>
        </div>
      </section>
      )}

      {vista === "divisao" && (
      <section className="detalhe-do-periodo__secao" aria-label="Divisão">
        {d.emAberto && <p className="ajuda-campo">Falta escolher quem cede o centavo que não fecha: a divisão ainda está em aberto.</p>}
        {d.pessoas.length === 0 ? (
          <p className="vazio-suave">Sem pessoas neste período.</p>
        ) : (
          <div className="cartao-lista">
            {d.pessoas.map((p, i) => {
              const aberto = aberta === p.id;
              return (
                <div key={p.id} className="detalhe-do-periodo__pessoa">
                  <button
                    type="button"
                    className="linha-despesa detalhe-do-periodo__nome"
                    aria-expanded={aberto}
                    onClick={() => setAberta(aberto ? null : p.id)}
                  >
                    <Avatar nome={p.nome} indice={i} tamanho={36} />
                    <span>
                      <strong>
                        {p.nome}
                        {p.id === eu && <span className="voce"> (você)</span>}
                      </strong>
                      <span>{aberto ? "relatório individual" : "tocar para ver o relatório"}</span>
                    </span>
                    <span className="linha-despesa__fim">
                      <strong>{centavosEmDinheiro(p.parte)}</strong>
                      <Icone nome="baixo" tamanho={16} />
                    </span>
                  </button>
                  {aberto && <RelatorioIndividual pessoa={p} />}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {vista === "transferencias" && (
      <section className="detalhe-do-periodo__secao" aria-label="Transferências">
        {d.transferencias.length === 0 ? (
          <p className="vazio-suave">{d.emAberto ? "As transferências saem quando a divisão fechar." : "Nenhuma transferência neste período."}</p>
        ) : (
          <div className="cartao-lista">
            {d.transferencias.map((t, i) => (
              <div key={i} className="linha-despesa linha-despesa--estatica">
                <span>
                  <strong>
                    {t.deNome} → {t.paraNome}
                  </strong>
                  <span>{centavosEmDinheiro(t.centavos)}</span>
                </span>
                <span className="linha-despesa__fim">
                  <span className={`status-despesa status-despesa--${t.confirmada ? "agua" : "ouro"}`}>{t.confirmada ? "confirmada" : "pendente"}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
      )}
    </div>
  );
}

/** A tela de um relatório, aberta pela lista de Relatórios do Financeiro ou de Consultar. */
export default function DetalheDoPeriodo({ app, rota }) {
  return (
    <div className="tela">
      <CabecalhoDaSecao app={app} secao={rota?.secao ?? "Financeiro"} subsecao="Relatório" />
      <Relatorio app={app} periodo={rota?.periodo ?? "aberto"} />
    </div>
  );
}
