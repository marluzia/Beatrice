import { useState } from "react";
import { TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import { ApresentacaoDa } from "../componentes/Apresentacao.jsx";
import PassoAgenda from "../passos/PassoAgenda.jsx";
import { hojeISO } from "../nucleo/resumo.js";
import { dentroDaJanela, janelaDoFechamento } from "../nucleo/agenda/datas.js";

/** A agenda do conjunto, fora do Fechar contas: o mês e o dia tocado, que abre num modal (o lápis abre o de hoje). */
export default function AgendaDoConjunto({ app }) {
  const { estado, acoes, modo, ir } = app;
  // Abre no mês de hoje, sem dia escolhido. Na temporada, no período dela
  // quando hoje está fora.
  const [inicial] = useState(() => {
    const hoje = hojeISO();
    if (modo.chave !== "temporada") return hoje;
    const periodo = janelaDoFechamento(estado.ciclos, estado.periodo, estado.corte);
    return dentroDaJanela(hoje, periodo) ? hoje : periodo.de;
  });
  const [dia, setDia] = useState(null);
  return (
    <div className="tela">
      <TopoDoConjunto app={app} atual="agenda" acoes={[{ icone: "editar", rotulo: "Lançar no dia", aoClicar: () => setDia(inicial) }]} />

      <div className="embutido embutido--agenda">
        <PassoAgenda
          estado={estado}
          acoes={acoes}
          modo={modo}
          secao="mes"
          diaAberto={dia}
          diaInicial={inicial}
          aoAbrirDia={setDia}
          solto
          aoAbrirLancamento={(ref) => ir("lancamento", ref)}
          aoLancarNoDia={(oque, data) => app.lancarNaFolha(oque, { data, ...(oque === "despesa" ? { tipo: "avulsa" } : oque === "lembrete" ? { tipo: "nota" } : {}) })}
          lancando={app.lancando}
        />
      </div>

      <ApresentacaoDa secao="agenda" />
    </div>
  );
}
