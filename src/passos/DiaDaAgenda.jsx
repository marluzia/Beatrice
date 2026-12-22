import { createPortal } from "react-dom";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import Icone from "../componentes/Icone.jsx";
import { SetaComBarra } from "../componentes/Interface.jsx";
import ListaDePessoas, { porDiferenca } from "../componentes/ListaDePessoas.jsx";
import { dentroDaJanela } from "../nucleo/agenda/datas.js";
import { quemPagouAFatura } from "../nucleo/ciclos.js";
import { MESES, nomeOu, reais } from "../nucleo/formato.js";
import { dataAgendada } from "../nucleo/lembretes.js";
import { diaPorExtenso } from "../nucleo/resumo.js";
import { totalDaFatura } from "../nucleo/traducao/fatura.js";

/** Um lançamento do dia como linha só de ver: tocar abre o lançamento sozinho. */
function LinhaDoDia({ selo, titulo, detalhe, valor, cor, aoAbrir, postIt = false }) {
  return (
    <button type="button" className={`linha-do-dia ${postIt ? "post-it post-it--na-linha" : ""}`} onClick={aoAbrir}>
      <i className="marca marca--losango" style={{ background: cor }} aria-hidden="true" />
      <span className="linha-do-dia__textos">
        <strong>{titulo}</strong>
        <span>
          {selo}
          {detalhe ? ` · ${detalhe}` : ""}
        </span>
      </span>
      {valor && <strong className="linha-do-dia__valor">{valor}</strong>}
      <SetaComBarra />
    </button>
  );
}

/** "Quem não dormiu em casa nesta noite", ou quem esteve (ou faltou), conforme o tipo do conjunto. */
function perguntaDaPresenca(modo) {
  const lugar = modo.palavras.noLugar;
  if (modo.presenca === "presenca") return `Quem esteve ${lugar ?? "no espaço"} neste dia`;
  return (lugar ?? "em casa") === "em casa" ? "Quem não dormiu em casa nesta noite" : `Quem faltou ${lugar} neste dia`;
}

/**
 * O dia tocado na agenda, num modal: o título é o dia da semana e a data;
 * embaixo, quem não dormiu em casa nesta noite, os botões de lançar com o
 * símbolo colorido (os mesmos do "+": despesa vermelha, registro azul, lembrete
 * amarelo) e o que já foi lançado nele.
 *
 * `marcacoes` são os usos e as despesas do dia; `vencimentos`, as contas que
 * vencem nele; `limite`, o período da temporada (fora dele a estadia não conta).
 */
export default function DiaDaAgenda({ dia, estado, acoes, modo, marcacoes, vencimentos, limite = null, cores, aoLancar, aoAbrirLancamento, aoFechar }) {
  const { semana, resto } = diaPorExtenso(dia);
  const estadia = modo.presenca === "presenca";
  const campo = estadia ? "presencas" : "ausencias";
  const marcados = estado.moradores.filter((m) => (m[campo] ?? []).includes(dia)).map((m) => m.id);
  const foraDaTemporada = Boolean(limite) && !dentroDaJanela(dia, limite);
  const lembretes = (estado.lembretes ?? []).filter((l) => dataAgendada(l) === dia);
  const nomeDaPessoa = (id) => {
    const i = estado.moradores.findIndex((m) => m.id === id);
    return i < 0 ? "" : nomeOu(estado.moradores[i].nome, i);
  };
  const botoes = [
    { oque: "despesa", nome: "Despesa", icone: "despesa", cor: "vermelho" },
    // Registro de uso só existe onde há faturas ou equipamentos.
    ...(modo.faturas !== false || modo.equipamentos ? [{ oque: "registro", nome: "Registro", icone: "registro", cor: "azul" }] : []),
    { oque: "lembrete", nome: "Lembrete", icone: "nota", cor: "ouro" },
  ];
  const temLancamentos = vencimentos.length + marcacoes.length + lembretes.length > 0;

  return createPortal(
    <FolhaDeLancamento titulo={`${semana}, ${resto}`} aoFechar={aoFechar} classe="folha--lancamento folha--dia">
      {foraDaTemporada && <p className="dica">Fora do período da temporada: estadias marcadas aqui não contam.</p>}

      {modo.presenca !== "nenhuma" && estado.moradores.length > 0 && !foraDaTemporada && (
        <div className="grupo">
          <span className="rotulo">{perguntaDaPresenca(modo)}</span>
          <ListaDePessoas
            rotulo={estadia ? "Estadia no dia" : "Falta no dia"}
            pessoas={estado.moradores}
            selecionados={marcados}
            aoMudar={(depois) => porDiferenca(marcados, depois, (id) => acoes.alternarDiaDaPessoa(id, dia))}
          />
        </div>
      )}

      {!estado.encerrado && (
        <div className="lancar-no-dia" role="group" aria-label="Lançar neste dia">
          {botoes.map((b) => (
            <button key={b.oque} type="button" className="lancar-no-dia__botao" onClick={() => aoLancar(b.oque, dia)}>
              <span className={`criar-cartao__icone evento-icone--${b.cor}`} aria-hidden="true">
                <Icone nome={b.icone} tamanho={24} />
              </span>
              {b.nome}
            </button>
          ))}
        </div>
      )}

      {temLancamentos && (
        <section className="lancados-no-dia" aria-label="Lançado neste dia">
          {vencimentos.map((c) => (
            <LinhaDoDia
              key={c.id}
              selo="despesa cíclica"
              titulo={`${c.nome || "Conta"} de ${MESES[estado.periodo.mes - 1]} vence`}
              detalhe={quemPagouAFatura(c) ? `paga por ${nomeDaPessoa(c.pagoPor)}` : "ninguém pagou ainda"}
              valor={reais(totalDaFatura(c))}
              cor={cores.despesa}
              aoAbrir={() => aoAbrirLancamento({ tipo: "ciclica", id: c.id })}
            />
          ))}
          {lembretes.map((l) => (
            <LinhaDoDia
              key={l.id}
              selo={l.tipo === "lista" ? "lista" : "nota"}
              titulo={(l.tipo === "lista" ? l.titulo : l.texto) || "Lembrete"}
              cor="var(--azul)"
              postIt
              aoAbrir={() => aoAbrirLancamento({ tipo: "lembrete", id: l.id })}
            />
          ))}
          {marcacoes.map((e) => {
            const uso = e.natureza === "uso";
            return (
              <LinhaDoDia
                key={e.id}
                selo={uso ? "registro" : "despesa avulsa"}
                titulo={e.titulo || (uso ? "Uso" : "Despesa")}
                detalhe={e.detalhe}
                cor={uso ? cores.uso : cores.despesa}
                aoAbrir={() => aoAbrirLancamento(uso ? { tipo: "registro", item: e.itemId, id: e.usoId } : { tipo: "avulsa", id: e.itemId })}
              />
            );
          })}
        </section>
      )}
    </FolhaDeLancamento>,
    document.body,
  );
}
