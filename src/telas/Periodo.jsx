import { CampoPeriodo, Segmentado } from "../componentes/index.js";
import { dinheiro } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import LinhaDoTempo from "../passos/LinhaDoTempo.jsx";
import {
  corteValido,
  diaISO,
  janelaDoFechamento,
  limitesDaTemporada,
  limitesDeHoje,
  limitesDoCorte,
  mesAnterior,
  partesDoDia,
  somarDias,
  ultimoDiaDaJanela,
} from "../nucleo/calendario.js";
import { quemPagouAFatura } from "../nucleo/ciclos.js";
import { temPeriodo } from "../nucleo/modos.js";
import { totalDaFatura } from "../nucleo/traducao/fatura.js";
import { antesDoPeriodo } from "../nucleo/naConta.js";
import { curta, hojeISO, nomeDe, periodoDe, STATUS_DA_DESPESA, statusDaDespesa, valorDeclarado } from "../nucleo/resumo.js";
import { DIAS_DA_TEMPORADA, DIAS_MAXIMOS, DIAS_MINIMOS, DIAS_MINIMOS_DA_TEMPORADA, inicioTravado } from "../nucleo/periodos.js";
import { useState } from "react";
import { createPortal } from "react-dom";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";

/**
 * O período de agora e o que se pode escolher nele, pronto para o calendário:
 * de 25 a 40 dias, perto das contas e de hoje. A temporada tem de 2 a 90, do
 * dia 1 do mês passado até um ano depois de hoje. Ao criar o conjunto (`criando`), o início vai até o dia 1 do mês
 * anterior.
 */
export function escolhaDoPeriodo({ estado, modo, acoes }, { criando = false } = {}) {
  const hoje = hojeISO();
  const temporada = modo.chave === "temporada";
  const janela = janelaDoFechamento(estado.ciclos, estado.periodo, estado.corte);
  const deHoje = limitesDeHoje(hoje);
  const travado = inicioTravado(estado);
  const datas = { de: janela.de, ate: ultimoDiaDaJanela(janela), travado: Boolean(travado) };
  if (temporada) {
    return {
      ...datas,
      ...limitesDaTemporada(hoje),
      minimoDeDias: DIAS_MINIMOS_DA_TEMPORADA,
      maximoDeDias: DIAS_DA_TEMPORADA,
      aoMudar: acoes.definirPeriodoDaTemporada,
    };
  }
  const mesDeHoje = partesDoDia(hoje);
  const corte = limitesDoCorte(estado.ciclos, criando ? mesDeHoje : estado.periodo);
  const { mes, ano } = mesAnterior(mesDeHoje);
  const minimo = criando ? diaISO(ano, mes, 1) : null;
  return {
    ...datas,
    min: minimo ?? [deHoje.min, corte.de].sort()[1],
    max: [deHoje.max, somarDias(corte.ate, -1)].sort()[0],
    minimoDeDias: DIAS_MINIMOS,
    maximoDeDias: DIAS_MAXIMOS,
    aoMudar: (de, ate) => acoes.definirJanelaDeCorte({ de, ate: somarDias(ate, 1) }, { minimo }),
  };
}

/** O resumo "25/09 a 24/10 · 30 dias", no alto da aba. */
function Cabecalho({ estado, titulo }) {
  return (
    <div className="periodo-cabecalho">
      <span className="rotulo">{titulo}</span>
      <strong>{periodoDe(estado).texto}</strong>
    </div>
  );
}

/** O período das casas: com ou sem corte, a barra de arrastar e as duas datas. */
function PeriodoDasFaturas({ estado, acoes, limites, escolha }) {
  const comCorte = corteValido(estado.corte);
  // Depois de um fechamento, o período começa no fim do anterior: só o fim se escolhe.
  const travado = inicioTravado(estado);

  return (
    <section className="cartao cartao--periodo">
      <Cabecalho estado={estado} titulo="Período do fechamento" />
      {travado && <p className="ajuda-campo">O período começa onde o anterior terminou ({curta(travado)}): só o fim se escolhe.</p>}
      {!travado && <Segmentado
        rotuloDoGrupo="Usar período de corte"
        opcoes={[
          { valor: "nao", texto: "Sem corte" },
          { valor: "sim", texto: "Com período de corte" },
        ]}
        valor={comCorte ? "sim" : "nao"}
        aoMudar={(v) => acoes.alternarCorte(v === "sim")}
      />}
      <LinhaDoTempo estado={estado} comCorte={comCorte} aoMudarCorte={acoes.definirJanelaDeCorte} />
      <div className="linha-campos linha-campos--duas">
        <CampoPeriodo {...escolha} etiquetas={["Primeiro dia do período", "Último dia do período"]} />
      </div>
      <p className="ajuda-campo">
        {comCorte
          ? "Com corte, o período é o trecho que vocês escolheram (até 30 dias antes e depois dos ciclos). Cada conta entra no período em que cai a sua leitura final."
          : "Sem corte, o período vai do começo do ciclo que começa primeiro ao fim do que termina por último. Arrastar as bolinhas liga o período de corte (até 30 dias antes e depois dos ciclos)."}{" "}
        O início não vai antes de {curta(limites.min)} (40 dias atrás).
      </p>
    </section>
  );
}

/** O período da temporada: início e fim, sem barra de ciclos. */
function PeriodoDaTemporada({ estado, escolha }) {
  const travado = inicioTravado(estado);
  return (
    <section className="cartao cartao--periodo">
      <Cabecalho estado={estado} titulo="Período da temporada" />
      {travado && <p className="ajuda-campo">O período começa onde o anterior terminou ({curta(travado)}): só o fim se escolhe.</p>}
      <div className="linha-campos linha-campos--duas">
        <CampoPeriodo {...escolha} etiquetas={["Início da temporada", "Fim da temporada"]} />
      </div>
      <p className="ajuda-campo">
        As estadias marcadas na agenda dentro deste período dão o peso de cada um nas divisões por dias e por
        presença. O início vai até 40 dias para trás; o fim, até 2 anos para a frente.
      </p>
    </section>
  );
}

/**
 * As despesas de antes do período. As que estão em aberto (ou que o grupo já
 * tirou) ganham a escolha: entram na conta deste fechamento ou ficam de fora.
 */
export function AntesDoPeriodo({ estado, acoes, hoje }) {
  const { janela, itens, ciclos } = antesDoPeriodo(estado);
  const linhas = [
    ...itens.map((i) => ({
      tipo: "avulsa",
      id: i.id,
      nome: i.nome?.trim() || "Despesa sem nome",
      quando: curta(i.ate && i.ate > i.data ? i.ate : i.data),
      valor: valorDeclarado(i),
      status: statusDaDespesa(i, hoje),
      naConta: i.naConta !== false,
      pagoPor: i.pagoPor,
    })),
    ...ciclos.map((c) => ({
      tipo: "ciclica",
      id: c.id,
      nome: c.nome || "Conta",
      quando: `termina ${curta(ultimoDiaDaJanela(c.janela))}`,
      valor: totalDaFatura(c),
      status: statusDaDespesa({ ...c, pagoPor: quemPagouAFatura(c) }, hoje),
      naConta: c.naConta !== false,
      pagoPor: quemPagouAFatura(c),
    })),
  ].filter((d) => d.status !== "paga" || !d.naConta);

  if (linhas.length === 0) return null;

  return (
    <section className="antes-do-periodo">
      <h3 className="titulo-secao__texto titulo-secao__texto--solto">
        Antes do <em>período</em>
      </h3>
      <p className="ajuda-campo">
        Estas despesas são de antes de {curta(janela.de)} e estão pendentes. Escolham se entram na conta deste
        fechamento.
      </p>
      <div className="cartao-lista">
        {linhas.map((d) => {
          const s = STATUS_DA_DESPESA[d.status];
          return (
            <div key={`${d.tipo}-${d.id}`} className={`linha-antes ${d.naConta ? "" : "linha-antes--fora"}`}>
              <span className="linha-antes__textos">
                <strong>{d.nome}</strong>
                <span>
                  <span className={`status-despesa status-despesa--${s.tom}`}>{s.rotulo}</span> {d.quando}
                  {d.valor > 0 ? ` · ${dinheiro(d.valor)}` : ""}
                  {d.pagoPor ? ` · ${nomeDe(estado, d.pagoPor)} pagou` : ""}
                </span>
              </span>
              <select
                className="caixa caixa--texto linha-antes__escolha"
                aria-label={`${d.nome} entra na conta?`}
                value={d.naConta ? "sim" : "nao"}
                onChange={(e) => acoes.definirNaConta(d.tipo, d.id, e.target.value === "sim")}
              >
                <option value="sim">Entra na conta</option>
                <option value="nao">Fica de fora</option>
              </select>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** A aba Período do painel. */
export default function PainelDoPeriodo({ app }) {
  const { estado, modo, acoes } = app;
  const hoje = hojeISO();
  const limites = limitesDeHoje(hoje);
  return (
    <div className="painel-do-periodo">
      {modo.chave === "temporada" ? (
        <PeriodoDaTemporada estado={estado} escolha={escolhaDoPeriodo(app)} />
      ) : (
        <PeriodoDasFaturas estado={estado} acoes={acoes} limites={limites} escolha={escolhaDoPeriodo(app)} />
      )}
      <AntesDoPeriodo estado={estado} acoes={acoes} hoje={hoje} />
    </div>
  );
}

export { temPeriodo };

/** O período como tela própria: Acertar › Período, na calculadora do painel. */
export function TelaDoPeriodo({ app }) {
  return (
    <div className="tela">
      <CabecalhoDaSecao app={app} secao="Acertar" subsecao="Período" />
      <PainelDoPeriodo app={app} />
    </div>
  );
}

/**
 * Configurar período, no modal: "01/11 a 30/11 · 30 dias", Início e Fim, os
 * intervalos (os ciclos e o período), o corte e Cancelar | Confirmar. Mudar
 * já mostra o resultado; Cancelar (ou fechar) volta como estava.
 * O período tem de 25 a 40 dias (a temporada, de 2 a 90).
 */
export function ModalDoPeriodo({ app, aoFechar }) {
  const { estado, acoes, modo } = app;
  const [antes] = useState(() => ({ corte: estado.corte, periodo: estado.periodo, ciclos: estado.ciclos }));
  const temporada = modo.chave === "temporada";
  const comCorte = corteValido(estado.corte);
  const travado = inicioTravado(estado);
  const cancelar = () => {
    acoes.restaurarPeriodo(antes);
    aoFechar();
  };

  return createPortal(
    <FolhaDeLancamento titulo="Configurar período" aoFechar={cancelar}>
      <div className="modal-do-periodo">
        <strong className="modal-do-periodo__resumo">{periodoDe(estado).texto}</strong>
        <div className="linha-campos linha-campos--duas">
          <CampoPeriodo {...escolhaDoPeriodo(app)} etiquetas={["Primeiro dia do período", "Último dia do período"]} />
        </div>
        {!temporada && <LinhaDoTempo estado={estado} comCorte={comCorte} aoMudarCorte={acoes.definirJanelaDeCorte} semDica />}
        {!temporada && !travado && (
          <Segmentado
            rotuloDoGrupo="Usar período de corte"
            opcoes={[
              { valor: "nao", texto: "Sem corte" },
              { valor: "sim", texto: "Com corte" },
            ]}
            valor={comCorte ? "sim" : "nao"}
            aoMudar={(v) => acoes.alternarCorte(v === "sim")}
          />
        )}
      </div>
      <div className="acertar-modal__rodape modal-do-periodo__rodape">
        <button type="button" className="botao botao--fantasma" onClick={cancelar}>
          Cancelar
        </button>
        <button type="button" className="botao" onClick={aoFechar}>
          Confirmar
        </button>
      </div>
    </FolhaDeLancamento>,
    document.body,
  );
}
