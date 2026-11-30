import { dataAgendada } from "../nucleo/lembretes.js";
import { dinheiro } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { atividadeDe, curta, hojeISO, nomeDe, quandoFoi, todasAsDespesas } from "../nucleo/resumo.js";
import { naJanela } from "../nucleo/meses.js";
import { BarraDeMeses, useMesesDoConjunto } from "./Ver.jsx";

/**
 * O histórico do conjunto: despesas (com o status de cada uma), lembretes,
 * registros e os Pix do acerto, do mais recente para o mais antigo.
 */
export function historicoDoConjunto(estado, resultado, hoje = hojeISO()) {
  const despesas = todasAsDespesas(estado, resultado, hoje);
  const lista = despesas.map((d) => ({
    ...d,
    grupo: d.tipo === "registrada" ? "registro" : "despesa",
    titulo: d.nome,
  }));

  for (const l of estado.lembretes ?? []) {
    const titulo = l.titulo || l.texto || (l.tipo === "lista" ? "Lista" : "Nota");
    const feitos = (l.itens ?? []).filter((x) => x.feito).length;
    lista.push({
      grupo: "lembrete",
      tipo: "lembrete",
      id: l.id,
      titulo,
      detalhe:
        l.tipo === "lista"
          ? `lista · ${feitos} de ${(l.itens ?? []).length} feitos`
          : dataAgendada(l)
            ? `nota para ${curta(dataAgendada(l))}`
            : "nota",
      quando: l.criadoEm ?? l.data ?? "",
      valor: 0,
    });
  }

  // Os Pix do acerto e as contas marcadas como pagas aparecem em "Tudo".
  for (const a of atividadeDe(estado, { resultado })) {
    if (a.tipo !== "pix") continue;
    lista.push({ grupo: "pix", tipo: "pix", id: `pix-${a.quando}`, titulo: a.texto, detalhe: "acerto", quando: a.quando, valor: a.valor });
  }

  // Editar também é lançar: cada edição entra com quem editou e o que mudou.
  for (const ed of estado.edicoes ?? []) {
    lista.push({
      grupo: "edicao",
      tipo: "edicao",
      id: ed.id,
      titulo: `Edição de ${ed.nome?.trim() || "um lançamento"}`,
      detalhe: [ed.lancadoPor ? nomeDe(estado, ed.lancadoPor) : null, (ed.mudancas ?? []).map((m) => m.campo.toLowerCase()).join(", ")]
        .filter(Boolean)
        .join(" · "),
      quando: ed.lancadoEm ?? "",
      valor: 0,
    });
  }

  const ordem = { despesa: 0, registro: 1, lembrete: 2, edicao: 3, pix: 4 };
  return lista.sort((a, b) => String(b.quando).localeCompare(String(a.quando)) || ordem[a.grupo] - ordem[b.grupo]);
}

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
