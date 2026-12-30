import { mesEAno } from "../componentes/CabecalhoDoConjunto.jsx";
import { somarDias } from "../nucleo/agenda/datas.js";
import { temPeriodo } from "../nucleo/modos.js";
import { periodoAberto, periodosFechados } from "../nucleo/periodos.js";
import { tituloDoRelatorio } from "../nucleo/relatorio.js";
import { curta, hojeISO } from "../nucleo/resumo.js";
import { mesDoRelatorio, vigenteJaFechou } from "../nucleo/retrato.js";

/**
 * Os relatórios do conjunto, do mais recente ao mais antigo, cada um com o
 * Mês/Ano, as datas e o status. Nas casas há um por período; o evento e a
 * temporada têm um só. Fechado: o admin acertou o conjunto (nas casas, também
 * quando passou da data final). Vigente: o de agora.
 */
export function relatoriosDe({ estado, modo }) {
  const aberto = periodoAberto(estado);
  const vigente = mesDoRelatorio(estado);
  return [
    {
      chave: "aberto",
      ano: vigente?.ano ?? Number(aberto.de.slice(0, 4)),
      titulo: mesEAno(vigente) || "Período",
      detalhe: temPeriodo(modo)
        ? `de ${curta(aberto.de)} a ${curta(aberto.ultimoDia)}`
        : estado.encerrado?.em
          ? `acertado em ${curta(hojeISO(new Date(estado.encerrado.em)))}`
          : "ainda não acertado",
      fechado: vigenteJaFechou(estado, aberto.ultimoDia, hojeISO()),
    },
    ...[...periodosFechados(estado)].reverse().map((p) => ({
      chave: p.id,
      ano: p.ano ?? Number(p.de.slice(0, 4)),
      titulo: mesEAno(p) || "Período",
      detalhe: `de ${curta(p.de)} a ${curta(somarDias(p.ate, -1))}`,
      fechado: true,
    })),
  ];
}

export function LinhaDoRelatorio({ app, relatorio: r }) {
  return (
    <button type="button" className="linha-despesa" onClick={() => app.ir("periodoDoConjunto", { periodo: r.chave })}>
      <span>
        <strong>{tituloDoRelatorio(r.titulo, app.nomeDoConjunto)}</strong>
        <span>{r.detalhe}</span>
      </span>
      <span className="linha-despesa__fim">
        <span className={`status-despesa status-despesa--${r.fechado ? "agua" : "ouro"}`}>{r.fechado ? "fechado" : "vigente"}</span>
      </span>
    </button>
  );
}
