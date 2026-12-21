import { useState } from "react";
import { AbasDePasta, Avatar, LinhaDeMenu } from "../componentes/Interface.jsx";
import { Alerta } from "../componentes/index.js";
import { GRUPO_DA_FATURA, GRUPO_DOS_EQUIPAMENTOS, itensPorGrupo } from "../nucleo/catalogo.js";
import { polaridadeDoConjunto, registrosDe } from "../nucleo/adaptador.js";
import { faltasDoFechamento } from "../nucleo/calendario.js";
import { hojeISO, nomeDe, todasAsDespesas } from "../nucleo/resumo.js";
import { LinhaDaDespesa } from "../telas/linhasDeDespesa.jsx";
import PassoAgenda from "./PassoAgenda.jsx";
import { AntesDoPeriodo } from "../telas/Periodo.jsx";

/**
 * Os passos de revisão do Acertar conjunto: o que entra no fechamento, para
 * conferir antes de fechar. Pessoas, Itens e Despesas são listas; a Agenda é
 * a do conjunto, onde ainda dá para lançar o que falta.
 */

/** Pessoas: só o nome de cada um e, à direita, os dias (onde o conjunto conta dias). */
export function RevisaoPessoas({ estado, resultado, modo, indicePorId = {}, eu = null }) {
  const moradores = estado.moradores ?? [];
  const contaDias = polaridadeDoConjunto(estado) !== "nenhuma";
  const dias = Object.fromEntries((resultado?.moradores ?? []).map((m) => [m.moradorId, m.diasContados]));
  if (moradores.length === 0) return <p className="vazio-suave">Ninguém ainda.</p>;
  return (
    <section className="revisao" aria-label="Pessoas">
      <div className="cartao-lista">
        {moradores.map((m, i) => (
          <div className="linha-membro" key={m.id}>
            <Avatar nome={nomeDe(estado, m.id)} indice={indicePorId[m.id] ?? i} />
            <div className="linha-membro__textos">
              <strong>
                {nomeDe(estado, m.id)}
                {m.id === eu && <span className="voce"> (você)</span>}
              </strong>
            </div>
            {contaDias && Number.isFinite(dias[m.id]) && (
              <span className="revisao__dias">
                {dias[m.id]} {dias[m.id] === 1 ? "dia" : "dias"}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

const COMO_MEDE = { porUso: "por uso", porHora: "por hora", consumo: "consumo no mês", reais: "em dinheiro" };

/** Itens: o que está cadastrado, na pasta Avulsos | Cíclicos. Abre em Avulsos se houver algum. */
export function RevisaoItens({ estado, modo, ir }) {
  const grupos = itensPorGrupo(estado.itens, modo, true);
  const doGrupo = (g) => grupos.find((x) => x.grupo === g)?.itens ?? [];
  const [aba, setAba] = useState(() => (doGrupo(GRUPO_DOS_EQUIPAMENTOS).length > 0 ? "avulsos" : "ciclicos"));
  const lista = aba === "ciclicos" ? doGrupo(GRUPO_DA_FATURA) : doGrupo(GRUPO_DOS_EQUIPAMENTOS);
  return (
    <section className="revisao" aria-label="Itens">
      <AbasDePasta
        opcoes={[
          { valor: "avulsos", rotulo: "Avulsos" },
          { valor: "ciclicos", rotulo: "Cíclicos" },
        ]}
        valor={aba}
        aoMudar={setAba}
        rotulo="Tipo de item"
      >
        {lista.length === 0 ? (
          <p className="vazio-suave vazio-suave--na-pasta">{aba === "ciclicos" ? "Nenhum item cíclico cadastrado." : "Nenhum item avulso cadastrado."}</p>
        ) : (
          <div className="cartao-lista">
            {lista.map((i) => {
              const registros = registrosDe(i).length;
              return (
                <LinhaDeMenu
                  key={i.id}
                  icone="registro"
                  titulo={i.nome?.trim() || "Item"}
                  subtitulo={[COMO_MEDE[i.especie] ?? i.especie, registros ? `${registros} ${registros === 1 ? "registro" : "registros"}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                  aoClicar={ir ? () => ir("editarItem", { id: i.id }) : undefined}
                />
              );
            })}
          </div>
        )}
      </AbasDePasta>
    </section>
  );
}

/** Despesas: as do período, na pasta Cíclicas | Avulsas | Registradas. */
export function RevisaoDespesas({ estado, resultado, modo, acoes }) {
  const comFaturas = modo?.faturas !== false;
  const [aba, setAba] = useState(comFaturas ? "ciclica" : "avulsa");
  const todas = todasAsDespesas(estado, resultado).filter((d) => d.naConta !== false);
  const lista = todas.filter((d) => d.tipo === aba);
  const faltas = comFaturas ? faltasDoFechamento(estado.ciclos ?? []) : [];
  const vazio = { ciclica: "Nenhuma despesa cíclica no período.", avulsa: "Nenhuma despesa avulsa no período.", registrada: "Nenhum uso registrado no período." };
  return (
    <section className="revisao" aria-label="Despesas">
      {faltas.length > 0 && (
        <Alerta nivel="erro">
          <p>Falta resolver o período das faturas:</p>
          <ul>
            {faltas.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Alerta>
      )}
      {/* As despesas em aberto de antes do período: entram na conta deste fechamento ou não. */}
      {acoes && <AntesDoPeriodo estado={estado} acoes={acoes} hoje={hojeISO()} />}
      <AbasDePasta
        opcoes={[
          ...(comFaturas ? [{ valor: "ciclica", rotulo: "Cíclicas" }] : []),
          { valor: "avulsa", rotulo: "Avulsas" },
          ...(comFaturas ? [{ valor: "registrada", rotulo: "Registradas" }] : []),
        ]}
        valor={aba}
        aoMudar={setAba}
        rotulo="Tipo de despesa"
      >
        {lista.length === 0 ? (
          <p className="vazio-suave vazio-suave--na-pasta">{vazio[aba]}</p>
        ) : (
          <div className="cartao-lista">
            {lista.map((d) => (
              <LinhaDaDespesa key={`${d.tipo}-${d.id}`} d={d} />
            ))}
          </div>
        )}
      </AbasDePasta>
    </section>
  );
}

/**
 * Agenda: a do conjunto, com o mês e o dia tocado, num modal. É a chance de lançar
 * o que falta: os botões do dia abrem o modal de lançar, sem sair do acerto.
 */
export function RevisaoAgenda({ app }) {
  const { estado, acoes, modo } = app;
  const [dia, setDia] = useState(null);
  return (
    <section className="revisao embutido--agenda" aria-label="Agenda">
      <PassoAgenda
        estado={estado}
        acoes={acoes}
        modo={modo}
        secao="mes"
        diaAberto={dia}
        diaInicial={hojeISO()}
        aoAbrirDia={setDia}
        solto
        aoAbrirLancamento={(ref) => app.ir("lancamento", ref)}
        aoLancarNoDia={(oque, data) => app.lancarNaFolha(oque, { data, ...(oque === "despesa" ? { tipo: "avulsa" } : oque === "lembrete" ? { tipo: "nota" } : {}) })}
        lancando={app.lancando}
      />
    </section>
  );
}
