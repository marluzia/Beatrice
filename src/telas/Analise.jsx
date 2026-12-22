import { useCallback, useEffect, useState } from "react";
import { AbasDePasta, centavosEmDinheiro, dinheiro } from "../componentes/Interface.jsx";
import { ApresentacaoDa } from "../componentes/Apresentacao.jsx";
import { souAdmin, TituloDoPeriodo, TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import Segmentado from "../componentes/Segmentado.jsx";
import { Relatorios, temVariosRelatorios } from "./Relatorios.jsx";
import SecaoAcertar from "./AcertarNoFinanceiro.jsx";
import { temPeriodo } from "../nucleo/modos.js";
import { ModalDoPeriodo } from "./Periodo.jsx";
import { balancoDasDespesas, historicoDosCiclos, hojeISO } from "../nucleo/resumo.js";
import { CORES_DO_CICLO, GraficoDosCiclos } from "./graficos.jsx";
import { mesDoRelatorio } from "../nucleo/retrato.js";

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
function Saldos({ app }) {
  const { estado, resultado, resumo, eu } = app;
  const [lado, setLado] = useState("eu");
  const balanco = balancoDasDespesas(estado, resultado, hojeISO());
  const doConjunto = balanco.pago + balanco.aberto;
  const aPagar = (resumo?.aPagar ?? 0) / 100;
  const aReceber = (resumo?.aReceber ?? 0) / 100;

  return (
    <section className="saldos-do-financeiro" aria-label="Saldos">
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
            <LinhaDoSaldo titulo="Pendente" valor={balanco.aberto} total={doConjunto} cor="var(--ouro)" />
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
 * Financeiro: o Mês/Ano (o lápis abre Configurar período) e o toggle Saldos |
 * Acertar | Relatório (Relatórios, onde há um por período). A escolha mora na
 * rota: voltar de um relatório cai de novo em Relatórios.
 */
export default function Analise({ app, rota }) {
  const { estado, modo } = app;
  const semFaturas = modo.faturas === false;
  const varios = temVariosRelatorios(estado, modo);
  const aba = rota?.aba ?? (rota?.acertar ? "acertar" : "saldos");
  // O lápis ao lado do mês abre Configurar período, num modal.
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
          periodo={mesDoRelatorio(estado)}
          aoConfigurar={() => setConfigurando(true)}
          rotuloDoBotao="Configurar período"
          podeEditar={souAdmin(app)}
        />
      )}
      {configurando && <ModalDoPeriodo app={app} aoFechar={fecharConfiguracao} />}

      <div className="toggle-do-financeiro">
        <Segmentado
          rotuloDoGrupo="O que ver no Financeiro"
          opcoes={[
            { valor: "saldos", texto: "Saldos" },
            { valor: "acertar", texto: "Acertar" },
            { valor: "relatorios", texto: varios ? "Relatórios" : "Relatório" },
          ]}
          valor={aba}
          aoMudar={(v) => app.trocar("analise", { aba: v })}
        />
      </div>

      {aba === "saldos" && (
        <>
          <Saldos app={app} />
          {!semFaturas && <GraficoDosCiclos estado={estado} historico={historicoDosCiclos(estado)} cores={CORES_DO_CICLO} />}
        </>
      )}
      {aba === "acertar" && <SecaoAcertar key={String(rota?.acertar ?? "")} app={app} rota={rota} />}
      {aba === "relatorios" && <Relatorios app={app} />}

      <ApresentacaoDa secao="analise" />
    </div>
  );
}
