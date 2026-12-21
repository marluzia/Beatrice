import DiaDaAgenda from "./DiaDaAgenda.jsx";
import { dataAgendada } from "../nucleo/lembretes.js";
import { useState } from "react";
import { Ficha, Segmentado, SimboloDoCiclo, Titulo } from "../componentes/index.js";
import { ciclosLigados, naOrdemDaTela } from "../nucleo/ciclos.js";
import {
  cicloValido,
  NOMES_CURTOS_DOS_DIAS,
  chaveDoMes,
  dentroDaJanela,
  janelaDoFechamento,
  janelaTotal,
  mesAnterior,
  mesDoDia,
  mesSeguinte,
  partesDoDia,
  semanasDoMes,
  ultimoDiaDaJanela,
} from "../nucleo/calendario.js";
import { MESES } from "../nucleo/formato.js";
import { agendaPorDia, ROTULO_DA_NATUREZA } from "../nucleo/agenda.js";
import { hojeISO } from "../nucleo/resumo.js";
import { mostra } from "./secoes.js";

const diaLongo = (iso) => {
  const p = partesDoDia(iso);
  return p ? `${p.dia} de ${MESES[p.mes - 1]}` : iso;
};

const CORES = {
  presenca: "var(--laranja)",
  uso: "var(--verde)",
  despesa: "var(--ouro)",
};

/** O que a legenda chama cada natureza. */
const NOME_NA_LEGENDA = { uso: "Registro", despesa: "Despesa" };

/** Tarefa não existe mais: a agenda só lança despesa, registro e lembrete. */
const semTarefa = (lista) => lista.filter((e) => e.natureza !== "tarefa");

/**
 * A agenda do conjunto: um mês, e o que aconteceu em cada dia.
 *
 * É o passo onde tudo que tem data é lançado   quem esteve (ou não esteve),
 * que aparelho rodou, que despesa caiu e que tarefa foi feita. O que a
 * agenda escreve são os mesmos campos que o motor já lia antes; ela é uma
 * porta de entrada, não um cálculo novo.
 *
 * Tocar num dia abre o modal dele (DiaDaAgenda). A lista embaixo é o
 * histórico: o mês em ordem, para a casa conferir o que foi lançado e enxergar
 * o que ficou sem marcação.
 */
export default function PassoAgenda({
  estado,
  acoes,
  modo,
  secao,
  irParaSecao,
  diaAberto,
  diaInicial = null,
  aoAbrirDia,
  solto = false,
  aoAbrirLancamento = null,
  aoLancarNoDia = null,
  lancando = false,
}) {
  // Com faturas, a agenda vai dos ciclos; na temporada, do período dela
  // (as estadias fora dele não contam); no evento, não há limite.
  const temporada = modo.chave === "temporada";
  const limite = modo.faturas
    ? janelaTotal(estado.ciclos, estado.periodo, estado.corte)
    : temporada
      ? janelaDoFechamento(estado.ciclos, estado.periodo, estado.corte)
      : null;
  const [comLegenda, setComLegenda] = useState(false);

  // Solto (a tela Agenda), abre no mês do dia aberto   hoje   e anda livre
  // pelos meses; dentro do Fechar contas, fica nos meses que as faturas cobrem.
  const inicio = solto && (diaAberto ?? diaInicial) ? partesDoDia(diaAberto ?? diaInicial) : limite?.de ? partesDoDia(limite.de) : null;
  const [visivel, setVisivel] = useState(
    inicio ? { mes: inicio.mes, ano: inicio.ano } : { mes: estado.periodo.mes, ano: estado.periodo.ano },
  );
  // O dia aberto pode vir de fora; sem isso, fica aqui dentro. Ele abre num
  // modal, que dá lugar ao de lançar (`lancando`) e volta quando este fecha.
  const [abertoAqui, setAbertoAqui] = useState(null);
  const aberto = aoAbrirDia ? diaAberto ?? null : abertoAqui;
  const setAberto = aoAbrirDia ?? setAbertoAqui;
  const hoje = hojeISO();
  const lembretesDoDia = (dia) => (estado.lembretes ?? []).filter((l) => dataAgendada(l) === dia);
  // As contas que vencem no dia: entram como despesa na marquinha e na lista do dia.
  const vencimentosDoDia = (dia) => ciclosLigados(estado).filter((c) => c.vencimento === dia);

  const porDia = agendaPorDia(estado);
  const semanas = semanasDoMes(visivel.mes, visivel.ano);

  const mesAtual = chaveDoMes(visivel);
  const podeVoltar = solto || !limite || mesAtual > mesDoDia(limite.de);
  const podeAvancar = solto || !limite || mesAtual < mesDoDia(ultimoDiaDaJanela(limite));

  const polaridade = modo.presenca;
  const ligados = naOrdemDaTela(ciclosLigados(estado)).filter((c) => cicloValido(c.janela));
  const rotuloPresenca = ROTULO_DA_NATUREZA.presenca[polaridade];

  // Um dia tocado no histórico abre na agenda, no mês dele.
  const abrirDoHistorico = (dia) => {
    const p = partesDoDia(dia);
    if (p) setVisivel({ mes: p.mes, ano: p.ano });
    setAberto(dia);
    irParaSecao?.("mes");
  };

  return (
    <div className={`coluna ${solto ? "agenda-solta" : ""}`}>
      {mostra(secao, "mes") && (
      <>
      <Ficha>
        {!solto && (
          <Titulo
            nota={
              polaridade === "nenhuma"
                ? "Lance aqui o que aconteceu em cada dia do evento."
                : `Toque num dia para lançar ${rotuloPresenca.toLowerCase()}, uso de aparelho, despesa ou tarefa.`
            }
          >
            O mês do conjunto
          </Titulo>
        )}

        {/* Na Multi o conjunto escolhe o que marcar: a estadia ou a falta. Trocar não converte as marcas. */}
        {modo.marcacaoEscolhida && acoes.definirMarcacao && (
          <div className="marcacao-da-agenda">
            <span className="rotulo">Marcar na agenda</span>
            <Segmentado
              rotuloDoGrupo="O que a agenda marca"
              opcoes={[
                { valor: "presenca", texto: "Estadia" },
                { valor: "ausencia", texto: "Falta" },
              ]}
              valor={polaridade}
              aoMudar={(v) => acoes.definirMarcacao(v)}
            />
          </div>
        )}

        <div className="calendario-topo">
          <button
            type="button"
            className="calendario-seta"
            aria-label="Mês anterior"
            disabled={!podeVoltar}
            onClick={() => {
              setVisivel(mesAnterior(visivel));
              setAberto(null);
            }}
          >
            ‹
          </button>
          <span className="calendario-titulo">
            {MESES[visivel.mes - 1]} <em>{visivel.ano}</em>
          </span>
          <button
            type="button"
            className="calendario-seta"
            aria-label="Próximo mês"
            disabled={!podeAvancar}
            onClick={() => {
              setVisivel(mesSeguinte(visivel));
              setAberto(null);
            }}
          >
            ›
          </button>
        </div>

        <div className="calendario-grade calendario-grade--agenda">
          {NOMES_CURTOS_DOS_DIAS.map((letra, i) => (
            <span key={`c${i}`} className="calendario-cabeca" aria-hidden="true">
              {letra}
            </span>
          ))}

          {semanas.flat().map((dia, i) => {
            if (!dia) return <span key={`v${i}`} className="calendario-vazio" />;

            const doDia = semTarefa(porDia[dia] ?? []);
            const cobre = (solto && !temporada) || !limite || dentroDaJanela(dia, limite);
            const numero = partesDoDia(dia).dia;
            const naturezas = [...new Set([...doDia.map((e) => e.natureza), ...(vencimentosDoDia(dia).length ? ["despesa"] : [])])];
            // Os ciclos ligados que cobrem este dia: gota, raio ou círculo no topo.
            const doCiclo = ligados.filter((c) => dentroDaJanela(dia, c.janela));

            const classes = [
              "calendario-dia",
              "calendario-dia--agenda",
              aberto === dia ? "calendario-dia--aberto" : "",
              dia === hoje ? "calendario-dia--hoje" : "",
              lembretesDoDia(dia).length > 0 ? "calendario-dia--lembrete" : "",
              cobre ? "" : "calendario-dia--fora",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                key={dia}
                type="button"
                className={classes}
                aria-pressed={aberto === dia}
                aria-label={
                  `${numero} de ${MESES[visivel.mes - 1]}` +
                  (doDia.length === 0
                    ? ", sem lançamentos"
                    : `, ${doDia.length} ${doDia.length === 1 ? "lançamento" : "lançamentos"}`) +
                  (cobre ? "" : temporada ? ", fora do período da temporada" : ", fora dos ciclos das faturas")
                }
                onClick={() => setAberto(aberto === dia ? null : dia)}
              >
                <span className="calendario-ciclos" aria-hidden="true">
                  {doCiclo.map((c) => (
                    <SimboloDoCiclo key={c.id} ciclo={c} tamanho={8} />
                  ))}
                </span>
                {numero}
                {naturezas.length > 0 && (
                  <span className="marcas" aria-hidden="true">
                    {naturezas.map((n) => (
                      <i key={n} className="marca marca--losango" style={{ background: CORES[n] }} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button type="button" className="legenda-alternar" aria-expanded={comLegenda} onClick={() => setComLegenda((v) => !v)}>
          {comLegenda ? "Ocultar legenda" : "Mostrar legenda"}
        </button>

        {comLegenda && (
          <div className={`legenda-agenda ${ligados.length === 0 ? "legenda-agenda--so-acoes" : ""}`}>
            {ligados.length > 0 && (
              <div className="legenda-agenda__coluna">
                <span className="rotulo">Ciclos</span>
                {ligados.map((c) => (
                  <span key={c.id} className="legenda-agenda__ciclo">
                    {/* Só o ícone e o nome (gota água, raio luz). */}
                    <SimboloDoCiclo ciclo={c} tamanho={14} />
                    <span>{c.nome || "Conta"}</span>
                  </span>
                ))}
              </div>
            )}
            <div className="legenda-agenda__coluna">
              <span className="rotulo">Ações</span>
              <div className="legenda-agenda__acoes">
                <span>
                  <i className="marca marca--losango" style={{ background: CORES.despesa }} /> {NOME_NA_LEGENDA.despesa}
                </span>
                {polaridade !== "nenhuma" && (
                  <span>
                    <i className="marca marca--losango" style={{ background: CORES.presenca }} /> {rotuloPresenca}
                  </span>
                )}
                {/* Registro de uso só existe onde há faturas ou equipamentos: no evento, não. */}
                {(modo.faturas !== false || modo.equipamentos) && (
                  <span>
                    <i className="marca marca--losango" style={{ background: CORES.uso }} /> {NOME_NA_LEGENDA.uso}
                  </span>
                )}
                <span>
                  <i className="marca marca--canto" /> Lembrete
                </span>
              </div>
            </div>
          </div>
        )}
      </Ficha>

      {aberto && !lancando && (
        <DiaDaAgenda
          key={aberto}
          dia={aberto}
          estado={estado}
          acoes={acoes}
          modo={modo}
          marcacoes={(porDia[aberto] ?? []).filter((e) => e.natureza === "despesa" || e.natureza === "uso")}
          vencimentos={vencimentosDoDia(aberto)}
          limite={temporada ? limite : null}
          cores={CORES}
          aoLancar={aoLancarNoDia}
          aoAbrirLancamento={aoAbrirLancamento}
          aoFechar={() => setAberto(null)}
        />
      )}
      </>
      )}

      {mostra(secao, "historico") && (
        <Historico
          porDia={Object.fromEntries(Object.entries(porDia).map(([d, l]) => [d, semTarefa(l)]).filter(([, l]) => l.length > 0))}
          polaridade={polaridade}
          aoAbrir={abrirDoHistorico}
        />
      )}
    </div>
  );
}

/**
 * O mês em ordem. Serve para conferir o que foi lançado e, principalmente,
 * para ver o que não foi: um ciclo inteiro sem marcação nenhuma é a causa
 * mais comum de um fechamento que a casa acha errado.
 */
function Historico({ porDia, polaridade, aoAbrir }) {
  const dias = Object.keys(porDia).sort();

  return (
    <Ficha>
      <Titulo nota="Tudo o que foi lançado neste conjunto, em ordem. É por aqui que se encontra o dia que ficou em branco.">
        Histórico
      </Titulo>

      {dias.length === 0 ? (
        <p className="vazio">
          Nenhum lançamento ainda. Toque num dia da agenda para começar.
        </p>
      ) : (
        <ol className="historico">
          {dias.map((dia) => (
            <li className="historico__dia" key={dia}>
              <button
                type="button"
                className="historico__data"
                onClick={() => aoAbrir(dia)}
              >
                {diaLongo(dia)}
              </button>
              <ul>
                {porDia[dia].map((e) => (
                  <li key={e.id}>
                    <i className="marca" style={{ background: CORES[e.natureza] }} />
                    <span className="historico__rotulo">
                      {e.natureza === "presenca"
                        ? ROTULO_DA_NATUREZA.presenca[polaridade]
                        : ROTULO_DA_NATUREZA[e.natureza]}
                    </span>
                    <strong>{e.titulo}</strong>   {e.detalhe}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </Ficha>
  );
}
