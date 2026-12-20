import { createPortal } from "react-dom";
import { useCallback, useState } from "react";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import OpcoesDeExportar, { compartilharTexto, imprimirRelatorio, relatorioEmJPG } from "../componentes/ExportarRelatorio.jsx";
import Icone from "../componentes/Icone.jsx";
import { Avatar, centavosEmDinheiro, dinheiro, TituloDeSecao, tomDoSaldo } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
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

/**
 * Um período, aberto pela lista de Períodos do Financeiro: Dados (intervalo e
 * pessoas), Divisão (tocar no nome abre o relatório individual) e
 * Transferências. No canto de cima, exportar o relatório do período.
 */
export default function DetalheDoPeriodo({ app, rota }) {
  const { estado, resultado, nomeDoConjunto, eu } = app;
  const [aberta, setAberta] = useState(null);
  const [exportando, setExportando] = useState(false);
  const fecharExportar = useCallback(() => setExportando(false), []);
  const d = periodoDetalhado(estado, resultado, rota?.periodo ?? "aberto", { hoje: hojeISO(), nomeDoConjunto });

  if (!d) {
    return (
      <div className="tela">
        <CabecalhoDaSecao app={app} secao="Financeiro" subsecao="Período" />
        <p className="vazio-suave">Este período não existe mais.</p>
      </div>
    );
  }

  // Exportar: as três opções de sempre (PDF, JPG e Compartilhar), num modal.
  const exportar = () => setExportando(true);
  const titulo = nomeDoConjunto ? `${nomeDoConjunto} · ${d.titulo}` : d.titulo;

  return (
    <div className="tela detalhe-do-periodo">
      <CabecalhoDaSecao
        app={app}
        secao="Financeiro"
        subsecao={d.titulo}
        acoes={[{ icone: "exportar", rotulo: "Exportar relatório do período", aoClicar: exportar }]}
      />

      {exportando &&
        createPortal(
          <FolhaDeLancamento titulo="Exportar relatório" aoFechar={fecharExportar} classe="folha--operacoes">
            <OpcoesDeExportar
              aoPDF={() => {
                fecharExportar();
                imprimirRelatorio(d.texto());
              }}
              aoJPG={() => {
                fecharExportar();
                relatorioEmJPG(d.texto(), { titulo, arquivo: d.arquivo });
              }}
              aoCompartilhar={() => {
                fecharExportar();
                compartilharTexto(titulo, d.texto(), "Relatório do período copiado.");
              }}
              sobreCompartilhar="o relatório do período, para o grupo"
            />
          </FolhaDeLancamento>,
          document.body,
        )}

      <section className="detalhe-do-periodo__secao" aria-label="Dados">
        <TituloDeSecao>Dados</TituloDeSecao>
        <div className="cartao-lista">
          <div className="linha-despesa linha-despesa--estatica">
            <span>
              <strong>Intervalo</strong>
              <span>
                de {curta(d.de)} a {curta(d.ultimoDia)} · {d.dias} {d.dias === 1 ? "dia" : "dias"}
              </span>
            </span>
            <span className="linha-despesa__fim">
              <span className={`status-despesa status-despesa--${d.fechado ? "agua" : "ouro"}`}>{d.fechado ? "fechado" : "vigente"}</span>
            </span>
          </div>
          <div className="linha-despesa linha-despesa--estatica">
            <span>
              <strong>Pessoas</strong>
              <span>{d.pessoas.map((p) => p.nome).join(", ") || "Ninguém ainda"}</span>
            </span>
          </div>
        </div>
      </section>

      <section className="detalhe-do-periodo__secao" aria-label="Divisão">
        <TituloDeSecao>Divisão</TituloDeSecao>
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

      <section className="detalhe-do-periodo__secao" aria-label="Transferências">
        <TituloDeSecao>Transferências</TituloDeSecao>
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
    </div>
  );
}
