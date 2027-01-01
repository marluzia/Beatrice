import { createPortal } from "react-dom";
import { useSemBarra } from "../componentes/semBarra.js";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import Icone from "../componentes/Icone.jsx";
import { SetaComBarra } from "../componentes/Interface.jsx";
import ListaDePessoas, { porDiferenca } from "../componentes/ListaDePessoas.jsx";
import { dentroDaJanela } from "../nucleo/agenda/datas.js";
import { quemPagouAFatura } from "../nucleo/ciclos.js";
import { MESES, nomeOu, reais } from "../nucleo/formato.js";
import { dataAgendada } from "../nucleo/lembretes.js";
import { diaPorExtenso } from "../nucleo/resumo.js";
import { polaridadeDaPessoa, polaridadesEmUso } from "../nucleo/modos.js";
import { totalDaFatura } from "../nucleo/traducao/fatura.js";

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

function perguntaDaPresenca(modo, polaridade) {
  const lugar = modo.palavras.noLugar;
  if (polaridade === "presenca") return `Quem esteve ${lugar ?? "no espaço"} neste dia`;
  return (lugar ?? "em casa") === "em casa" ? "Quem não dormiu em casa nesta noite" : `Quem faltou ${lugar} neste dia`;
}

function NovoLancamento({ aoClicar }) {
  useSemBarra();
  return createPortal(
    <div className="rodape-fixo">
      <button type="button" className="botao botao--largo botao--novo-lancamento" onClick={aoClicar}>
        Novo lançamento
      </button>
    </div>,
    document.body,
  );
}

export default function DiaDaAgenda({ dia, estado, acoes, modo, marcacoes, vencimentos, limite = null, cores, aoLancar, aoAbrirLancamento, aoFechar, folhaAberta = false, aoAbrirFolha = null, lancando = false }) {
  const { semana, resto } = diaPorExtenso(dia);
  const grupos = polaridadesEmUso(estado)
    .filter((p) => p !== "nenhuma")
    .map((polaridade) => {
      const pessoas = estado.moradores
        .map((m, i) => ({ ...m, nome: nomeOu(m.nome, i) }))
        .filter((m) => polaridadeDaPessoa(estado, m) === polaridade);
      const campo = polaridade === "presenca" ? "presencas" : "ausencias";
      return { polaridade, pessoas, marcados: pessoas.filter((m) => (m[campo] ?? []).includes(dia)).map((m) => m.id) };
    });
  const foraDaTemporada = Boolean(limite) && !dentroDaJanela(dia, limite);
  const lembretes = (estado.lembretes ?? []).filter((l) => dataAgendada(l) === dia);
  const nomeDaPessoa = (id) => {
    const i = estado.moradores.findIndex((m) => m.id === id);
    return i < 0 ? "" : nomeOu(estado.moradores[i].nome, i);
  };
  const botoes = [
    { oque: "despesa", nome: "Despesa", icone: "despesa", cor: "vermelho" },
    ...(modo.faturas !== false || modo.equipamentos ? [{ oque: "registro", nome: "Registro", icone: "registro", cor: "azul" }] : []),
    { oque: "lembrete", nome: "Lembrete", icone: "nota", cor: "ouro" },
  ];
  const temLancamentos = vencimentos.length + marcacoes.length + lembretes.length > 0;

  const titulo = `${semana}, ${resto}`;

  const presencas = (
    <>
      {foraDaTemporada && <p className="dica">Fora do período da temporada: estadias marcadas aqui não contam.</p>}

      {!foraDaTemporada &&
        grupos.map(({ polaridade, pessoas, marcados }) => (
          <div key={polaridade} className="grupo">
            <span className="rotulo">{perguntaDaPresenca(modo, polaridade)}</span>
            <ListaDePessoas
              rotulo={polaridade === "presenca" ? "Estadia no dia" : "Falta no dia"}
              pessoas={pessoas}
              selecionados={marcados}
              aoMudar={(depois) => porDiferenca(marcados, depois, (id) => acoes.alternarDiaDaPessoa(id, dia))}
            />
          </div>
        ))}
    </>
  );

  const teclas = !estado.encerrado && (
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
  );

  const lancados = temLancamentos && (
    <section className="lancados-no-dia" aria-label="Lançado neste dia">
      {vencimentos.map((c) => (
        <LinhaDoDia
          key={c.id}
          selo="despesa recorrente"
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
  );

  if (!aoAbrirFolha) {
    return createPortal(
      <FolhaDeLancamento titulo={titulo} aoFechar={aoFechar} classe="folha--lancamento folha--dia">
        {presencas}
        {teclas}
        {lancados}
      </FolhaDeLancamento>,
      document.body,
    );
  }

  return (
    <section className="dia-escolhido" aria-label={titulo}>
      <h2 className="titulo-tela">{titulo}</h2>
      {presencas}
      {lancados || <p className="vazio-suave">Nada lançado neste dia.</p>}
      {!estado.encerrado && <NovoLancamento aoClicar={() => aoAbrirFolha(true)} />}
      {folhaAberta &&
        !lancando &&
        teclas &&
        createPortal(
          <FolhaDeLancamento titulo={titulo} aoFechar={() => aoAbrirFolha(false)} classe="folha--lancamento folha--dia">
            {teclas}
          </FolhaDeLancamento>,
          document.body,
        )}
    </section>
  );
}
