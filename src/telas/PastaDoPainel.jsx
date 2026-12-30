import Icone from "../componentes/Icone.jsx";
import LinhaDoSaldo, { letraDoTotal } from "../componentes/LinhaDoSaldo.jsx";
import FiguraDoTotal from "../componentes/FiguraDoTotal.jsx";
import { AbasDePasta, Anel, centavosEmDinheiro, dinheiro, tomDoSaldo } from "../componentes/Interface.jsx";
import { balancoDasDespesas, historicoDosCiclos, hojeISO, todasAsDespesas } from "../nucleo/resumo.js";
import { ATE_VER_MAIS } from "../nucleo/limites.js";
import { CORES_DO_CICLO, GraficoDosCiclos } from "./graficos.jsx";
import { LinhaDoRelatorio, relatoriosDe } from "./Relatorios.jsx";
import SecaoAcertar from "./Acertos.jsx";
import { destinoDaDespesa, LinhaDaDespesa } from "./linhasDeDespesa.jsx";

const VISTAS = [
  { valor: "pessoa", icone: "pessoa", rotulo: "Minha parte" },
  { valor: "conjunto", icone: "circulo", rotulo: "Nosso total" },
];

function Saldos({ app, rota }) {
  const { estado, resultado, resumo, eu, modo } = app;
  const minhaParte = eu ? centavosEmDinheiro(resumo.aberto, { sinal: true }) : "";
  const vista = rota?.saldo ?? "conjunto";
  const aberto = (resumo?.aberto ?? 0) / 100;
  const aPagar = (resumo?.aPagar ?? 0) / 100;
  const aReceber = (resumo?.aReceber ?? 0) / 100;

  // Em aberto, amarelo; pago, verde-água. Tudo pago e o acerto entre vocês terminado,
  // preto.
  const balanco = balancoDasDespesas(estado, resultado, hojeISO());
  const total = balanco.pago + balanco.aberto;
  const acertoFeito = !resumo?.acerto?.precisaCeder && (resumo?.transferencias ?? []).every((t) => t.confirmada);
  const quitado = balanco.aberto < 0.005 && balanco.pago > 0 && acertoFeito;
  const partesDoTotal = quitado
    ? [{ valor: 1, cor: "var(--tinta)" }]
    : [
        { valor: balanco.pago, cor: "var(--agua)" },
        { valor: balanco.aberto, cor: "var(--ouro)" },
      ];

  const titulo = <h3 className="rotulo quadro-do-saldo__titulo">{VISTAS.find((v) => v.valor === vista).rotulo}</h3>;
  const toggle = (
    <div className="toggle-redondo" role="group" aria-label="De quem são os saldos">
      {VISTAS.map((v) => (
        <button key={v.valor} type="button" aria-label={v.rotulo} aria-pressed={v.valor === vista} onClick={() => app.lembrar({ saldo: v.valor })}>
          <Icone nome={v.icone} tamanho={16} />
        </button>
      ))}
    </div>
  );

  return (
    <>
      <section className="quadro-do-saldo" aria-label={VISTAS.find((v) => v.valor === vista).rotulo}>
        {vista === "conjunto" ? (
          <FiguraDoTotal tamanho={148} pessoas={estado.moradores.length} partes={partesDoTotal}>
            {titulo}
          </FiguraDoTotal>
        ) : (
          <Anel
            tamanho={148}
            partes={
              eu
                ? [
                    { valor: aPagar, cor: "var(--vermelho)" },
                    { valor: aReceber, cor: "var(--verde)" },
                  ]
                : [{ valor: 1, cor: "var(--tinta)" }]
            }
          >
            {titulo}
          </Anel>
        )}
        <div className="quadro-do-saldo__dados">
          {vista === "conjunto" ? (
            <>
              <div className="quadro-do-saldo__total">
                {toggle}
                <strong className="valor-anel" style={{ fontSize: letraDoTotal(dinheiro(total)) }}>{dinheiro(total)}</strong>
              </div>
              <ul className="quadro-do-saldo__partes">
                <LinhaDoSaldo titulo="Pago" valor={balanco.pago} cor={quitado ? "var(--tinta)" : "var(--agua)"} />
                <LinhaDoSaldo titulo="Pendente" valor={balanco.aberto} cor="var(--ouro)" />
              </ul>
            </>
          ) : eu ? (
            <>
              <div className="quadro-do-saldo__total">
                {toggle}
                <strong className={`valor-anel valor--${tomDoSaldo(aberto)}`} style={{ fontSize: letraDoTotal(minhaParte) }}>
                  {minhaParte}
                </strong>
              </div>
              <ul className="quadro-do-saldo__partes">
                <LinhaDoSaldo titulo="Pagar" valor={aPagar} cor="var(--vermelho)" />
                <LinhaDoSaldo titulo="Receber" valor={aReceber} cor="var(--verde)" />
              </ul>
            </>
          ) : (
            <>
              {toggle}
              <button type="button" className="quadro-do-saldo__quem link-sublinhado" onClick={() => app.irParaSecao("pessoas")}>
                Quem é você aqui?
              </button>
            </>
          )}
        </div>
      </section>
      {modo.faturas !== false && <GraficoDosCiclos estado={estado} historico={historicoDosCiclos(estado)} cores={CORES_DO_CICLO} />}
    </>
  );
}

function VerMais({ aoClicar }) {
  return (
    <button type="button" className="linha-despesa linha-despesa--mais" onClick={aoClicar}>
      <strong>Ver mais</strong>
      <Icone nome="seta" tamanho={18} />
    </button>
  );
}

function Despesas({ app }) {
  const ultimas = todasAsDespesas(app.estado, app.resultado).slice(0, ATE_VER_MAIS);
  return (
    <section className="ultimas-da-pasta" aria-label="Últimas despesas">
      <div className="cartao-lista">
        {ultimas.length === 0 && <p className="vazio-suave">Nada lançado ainda.</p>}
        {ultimas.map((d) => (
          <LinhaDaDespesa key={`${d.tipo}-${d.id}`} d={d} aoClicar={() => app.ir(...destinoDaDespesa(d))} />
        ))}
        <VerMais aoClicar={() => app.ir("ver", { simbolo: "despesas" })} />
      </div>
    </section>
  );
}

function Relatorios({ app }) {
  return (
    <section className="ultimas-da-pasta" aria-label="Relatórios">
      <div className="cartao-lista">
        {relatoriosDe(app)
          .slice(0, ATE_VER_MAIS)
          .map((r) => (
            <LinhaDoRelatorio key={r.chave} app={app} relatorio={r} />
          ))}
        <VerMais aoClicar={() => app.ir("relatorios")} />
      </div>
    </section>
  );
}

const ABAS = [
  { valor: "saldos", rotulo: "Saldos" },
  { valor: "despesas", rotulo: "Despesas" },
  { valor: "acertos", rotulo: "Acertos" },
  { valor: "relatorios", rotulo: "Relatórios" },
];

/** A aba mora na rota: voltar de uma despesa ou de um relatório cai de novo nela. */
export default function PastaDoPainel({ app, rota }) {
  const aba = rota?.aba ?? "saldos";
  return (
    <div className={`pasta-do-painel ${aba === "saldos" ? "pasta-do-painel--saldos" : ""}`}>
      <AbasDePasta
        opcoes={ABAS}
        valor={aba}
        aoMudar={(v) => app.lembrar({ aba: v, acertar: undefined })}
        rotulo="O dinheiro do conjunto"
      >
        {aba === "saldos" && <Saldos app={app} rota={rota} />}
        {aba === "despesas" && <Despesas app={app} />}
        {aba === "acertos" && <SecaoAcertar key={String(rota?.acertar ?? "")} app={app} rota={rota} />}
        {aba === "relatorios" && <Relatorios app={app} />}
      </AbasDePasta>
    </div>
  );
}
