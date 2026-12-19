import { dinheiro } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { atividadeDe, hojeISO, quandoFoi } from "../nucleo/resumo.js";
import { naJanela } from "../nucleo/meses.js";
import { BarraDeMeses, useMesesDoConjunto } from "./Ver.jsx";

/**
 * Histórico do conjunto: as ações, do mais recente ao mais antigo, com só o
 * filtro de meses de Arquivos.
 */
export default function Historico({ app }) {
  const { estado, resultado, ir } = app;
  const hoje = hojeISO();
  const { meses, escolhido, janela, setMes } = useMesesDoConjunto(app);
  const todas = atividadeDe(estado, { resultado });
  const lista = todas.filter((a) => naJanela(a.quando, janela)).sort((a, b) => String(b.quando).localeCompare(String(a.quando)));

  return (
    <div className="tela">
      <CabecalhoDaSecao app={app} secao="Histórico" />
      <BarraDeMeses meses={meses} valor={escolhido?.chave} aoMudar={setMes} />
      {lista.length === 0 ? (
        <p className="vazio-suave">{todas.length === 0 ? "Nada aconteceu ainda neste conjunto." : "Nada aconteceu neste mês."}</p>
      ) : (
        <section className="recente historico-do-conjunto" aria-label="Ações">
          {lista.map((r, i) => (
            <button
              key={`${r.quando}-${i}`}
              type="button"
              className="faixa-aviso"
              onClick={() => (r.ref ? ir("lancamento", r.ref) : undefined)}
            >
              <span className={`ponto-atividade ponto-atividade--${r.tipo}`} aria-hidden="true" />
              <span className="faixa-aviso__duas">
                <strong>{r.texto}</strong>
                <span>{quandoFoi(r.quando, hoje)}</span>
              </span>
              {r.valor > 0 && <strong className="faixa-aviso__valor">{dinheiro(r.valor)}</strong>}
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
