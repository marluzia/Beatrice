import { CabecalhoDaSecao, mesEAno } from "../componentes/CabecalhoDoConjunto.jsx";
import { somarDias } from "../nucleo/agenda/datas.js";
import { temPeriodo } from "../nucleo/modos.js";
import { periodoAberto, periodosFechados } from "../nucleo/periodos.js";
import { tituloDoRelatorio } from "../nucleo/relatorio.js";
import { curta, hojeISO } from "../nucleo/resumo.js";
import { mesDoRelatorio, vigenteJaFechou } from "../nucleo/retrato.js";

/**
 * Um relatório por período: as casas têm vários. O evento e a temporada têm um
 * só (a não ser que uma temporada antiga já tenha período fechado guardado).
 */
export const temVariosRelatorios = (estado, modo) => modo.faturas !== false || periodosFechados(estado).length > 0;

/**
 * Relatórios: uma linha por relatório, do mais recente ao mais antigo, com o
 * Mês/Ano e o nome do conjunto, as datas e o status. Nas casas há um por
 * período; o evento e a temporada têm um só, na mesma linha. Fechado: o admin
 * acertou o conjunto (nas casas, também quando passou da data final). Vigente:
 * o de agora. Tocar abre o relatório.
 * `secao` é de onde se chegou, para o cabeçalho dele.
 */
export function Relatorios({ app, secao = "Financeiro" }) {
  const { estado, modo, ir, nomeDoConjunto } = app;
  const aberto = periodoAberto(estado);
  const fechados = [...periodosFechados(estado)].reverse();
  const linhas = [
    {
      chave: "aberto",
      titulo: mesEAno(mesDoRelatorio(estado)) || "Período",
      detalhe: temPeriodo(modo)
        ? `de ${curta(aberto.de)} a ${curta(aberto.ultimoDia)}`
        : estado.encerrado?.em
          ? `acertado em ${curta(hojeISO(new Date(estado.encerrado.em)))}`
          : "ainda não acertado",
      fechado: vigenteJaFechou(estado, aberto.ultimoDia, hojeISO()),
    },
    ...fechados.map((p) => ({
      chave: p.id,
      titulo: mesEAno(p) || "Período",
      detalhe: `de ${curta(p.de)} a ${curta(somarDias(p.ate, -1))}`,
      fechado: true,
    })),
  ];
  return (
    <section className="periodos-do-conjunto" aria-label="Relatórios">
      <div className="cartao-lista">
        {linhas.map((l) => (
          <button key={l.chave} type="button" className="linha-despesa" onClick={() => ir("periodoDoConjunto", { periodo: l.chave, secao })}>
            <span>
              <strong>{tituloDoRelatorio(l.titulo, nomeDoConjunto)}</strong>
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

/** Consultar › Relatórios: a mesma lista do Financeiro, numa tela que volta ao modal Consultar. */
export default function TelaDosRelatorios({ app }) {
  return (
    <div className="tela">
      <CabecalhoDaSecao app={app} secao="Consultar" subsecao={temVariosRelatorios(app.estado, app.modo) ? "Relatórios" : "Relatório"} />
      <Relatorios app={app} secao="Consultar" />
    </div>
  );
}
