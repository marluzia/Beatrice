import { useCallback, useEffect, useRef, useState } from "react";
import { AbasDePasta, centavosEmDinheiro, dinheiro, TituloDeSecao } from "../componentes/Interface.jsx";
import { ApresentacaoDa } from "../componentes/Apresentacao.jsx";
import { mesEAno, souAdmin, TituloDoPeriodo, TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import SecaoAcertar from "./AcertarNoFinanceiro.jsx";
import { ModalDoPeriodo, temPeriodo } from "./Periodo.jsx";
import { balancoDasDespesas, curta, historicoDosCiclos, hojeISO } from "../nucleo/resumo.js";
import { CORES_DO_CICLO, GraficoDosCiclos } from "./graficos.jsx";
import { periodoAberto, periodosFechados } from "../nucleo/periodos.js";
import { somarDias } from "../nucleo/calendario.js";

/** Uma linha da seção Saldos: o título e o valor em cima, e a barrinha (em relação ao total) embaixo. */
function LinhaDoSaldo({ titulo, valor, total, cor, texto }) {
  const largura = total > 0 ? Math.max(valor > 0 ? 2 : 0, Math.min(100, (valor / total) * 100)) : 0;
  return (
    <div className="linha-do-saldo">
      <span className="linha-do-saldo__topo">
        <span>{titulo}</span>
        <strong>{texto ?? dinheiro(valor)}</strong>
      </span>
      <span className="linha-do-saldo__trilho" aria-hidden="true">
        <span style={{ width: `${largura}%`, background: cor }} />
      </span>
    </div>
  );
}

/**
 * Saldos: a pasta Eu | Conjunto (abre no Eu). O total e, embaixo, cada parte com o
 * valor em cima da barrinha, que mostra quanto ela é do total.
 */
function Saldos({ app, rolar }) {
  const { estado, resultado, resumo, eu } = app;
  const [lado, setLado] = useState("eu");
  const caixa = useRef(null);
  useEffect(() => {
    if (rolar) caixa.current?.scrollIntoView?.({ block: "start" });
  }, [rolar]);
  const balanco = balancoDasDespesas(estado, resultado, hojeISO());
  const doConjunto = balanco.pago + balanco.aberto;
  const aPagar = (resumo?.aPagar ?? 0) / 100;
  const aReceber = (resumo?.aReceber ?? 0) / 100;

  return (
    <section className="saldos-do-financeiro" aria-label="Saldos" ref={caixa}>
      <TituloDeSecao>Saldos</TituloDeSecao>
      <AbasDePasta
        opcoes={[
          { valor: "eu", rotulo: "Eu" },
          { valor: "conjunto", rotulo: "Conjunto" },
        ]}
        valor={lado}
        aoMudar={setLado}
        rotulo="Saldo meu ou do conjunto"
      >
      <div className="saldos-do-financeiro__cartao">
        {lado === "conjunto" ? (
          <>
            <div className="saldos-do-financeiro__total">
              <span>Total</span>
              <strong>{dinheiro(doConjunto)}</strong>
            </div>
            <LinhaDoSaldo titulo="Pago" valor={balanco.pago} total={doConjunto} cor="var(--agua)" />
            <LinhaDoSaldo titulo="Aberto" valor={balanco.aberto} total={doConjunto} cor="var(--ouro)" />
          </>
        ) : !eu ? (
          <p className="vazio-suave">Para ver o seu saldo, diga quem é você: em Pessoas, “Sou eu”.</p>
        ) : (
          <>
            <div className="saldos-do-financeiro__total">
              <span>Total</span>
              <strong>{centavosEmDinheiro(resumo?.aberto ?? 0, { sinal: true })}</strong>
            </div>
            <LinhaDoSaldo titulo="Pagar" valor={aPagar} total={aPagar + aReceber} cor="var(--vermelho)" />
            <LinhaDoSaldo titulo="Receber" valor={aReceber} total={aPagar + aReceber} cor="var(--verde)" />
          </>
        )}
      </div>
      </AbasDePasta>
    </section>
  );
}

/**
 * Períodos: cada um, do mais recente ao mais antigo, com o Mês/Ano, as datas e
 * o status. Fechado: o admin acertou o conjunto, ou já passou da data final.
 * Vigente: o período de agora. Tocar num abre o período: Dados, Divisão e
 * Transferências.
 */
function Periodos({ estado, ir }) {
  const hoje = hojeISO();
  const aberto = periodoAberto(estado);
  const fechados = [...periodosFechados(estado)].reverse();
  const linhas = [
    {
      chave: "aberto",
      titulo: mesEAno(estado.periodo ?? {}) || "Período",
      detalhe: `de ${curta(aberto.de)} a ${curta(aberto.ultimoDia)}`,
      fechado: aberto.ultimoDia < hoje,
    },
    ...fechados.map((p) => ({
      chave: p.id,
      titulo: mesEAno(p) || "Período",
      detalhe: `de ${curta(p.de)} a ${curta(somarDias(p.ate, -1))}`,
      fechado: true,
    })),
  ];
  return (
    <section className="periodos-do-conjunto" aria-label="Períodos">
      <TituloDeSecao>Períodos</TituloDeSecao>
      <div className="cartao-lista">
        {linhas.map((l) => (
          <button key={l.chave} type="button" className="linha-despesa" onClick={() => ir("periodoDoConjunto", { periodo: l.chave })}>
            <span>
              <strong>{l.titulo}</strong>
              <span>{l.detalhe}</span>
            </span>
            <span className="linha-despesa__fim">
              <span className={`status-despesa status-despesa--${l.fechado ? "agua" : "ouro"}`}>{l.fechado ? "fechado" : "vigente"}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * Financeiro: o Mês/Ano (a engrenagem abre Configurar período), os Saldos
 * (Conjunto | Eu), o Acertar e os Períodos.
 */
export default function Analise({ app, rota }) {
  const { estado, modo } = app;
  const semFaturas = modo.faturas === false;
  // A engrenagem ao lado do mês abre Configurar período, num modal.
  const [configurando, setConfigurando] = useState(false);
  const fecharConfiguracao = useCallback(() => setConfigurando(false), []);
  const { esconderBarra } = app;
  useEffect(() => {
    if (!configurando) return undefined;
    esconderBarra?.(true);
    return () => esconderBarra?.(false);
  }, [configurando, esconderBarra]);

  return (
    <div className="tela">
      <TopoDoConjunto app={app} atual="analise" />

      {temPeriodo(modo) && (
        <TituloDoPeriodo
          periodo={estado.periodo}
          aoConfigurar={() => setConfigurando(true)}
          rotuloDoBotao="Configurar período"
          podeEditar={souAdmin(app)}
        />
      )}
      {configurando && <ModalDoPeriodo app={app} aoFechar={fecharConfiguracao} />}

      <Saldos app={app} rolar={Boolean(rota?.saldos)} />

      <SecaoAcertar key={String(rota?.acertar ?? "")} app={app} rota={rota} />

      {temPeriodo(modo) && <Periodos estado={estado} ir={app.ir} />}

      {!semFaturas && <GraficoDosCiclos estado={estado} historico={historicoDosCiclos(estado)} cores={CORES_DO_CICLO} />}

      <ApresentacaoDa secao="analise" />
    </div>
  );
}
