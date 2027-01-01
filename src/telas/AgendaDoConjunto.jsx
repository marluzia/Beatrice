import { useState } from "react";
import { TopoDoConjunto } from "../componentes/CabecalhoDoConjunto.jsx";
import { ApresentacaoDa } from "../componentes/Apresentacao.jsx";
import PassoAgenda from "../passos/PassoAgenda.jsx";
import { hojeISO } from "../nucleo/resumo.js";
import { dentroDaJanela, janelaDoFechamento } from "../nucleo/agenda/datas.js";

export default function AgendaDoConjunto({ app }) {
  const { estado, acoes, modo, ir } = app;
  const [inicial] = useState(() => {
    const hoje = hojeISO();
    if (modo.chave !== "temporada") return hoje;
    const periodo = janelaDoFechamento(estado.ciclos, estado.periodo, estado.corte);
    return dentroDaJanela(hoje, periodo) ? hoje : periodo.de;
  });
  const [dia, setDia] = useState(null);
  const [folhaAberta, setFolhaAberta] = useState(false);
  return (
    <div className={`tela ${dia ? "tela--dia-escolhido" : ""}`}>
      <TopoDoConjunto
        app={app}
        atual="agenda"
        acoes={[
          {
            icone: "editar",
            rotulo: "Lançar no dia",
            aoClicar: () => {
              setDia((d) => d ?? inicial);
              setFolhaAberta(true);
            },
          },
        ]}
      />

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
          aoLancarNoDia={(oque, data) => {
            setFolhaAberta(false);
            app.lancarNaFolha(oque, { data, ...(oque === "despesa" ? { tipo: "avulsa" } : oque === "lembrete" ? { tipo: "nota" } : {}) });
          }}
          lancando={app.lancando}
          folhaAberta={folhaAberta}
          aoAbrirFolha={setFolhaAberta}
        />
      </div>

      <ApresentacaoDa secao="agenda" />
    </div>
  );
}
