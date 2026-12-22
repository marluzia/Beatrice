import Icone from "../componentes/Icone.jsx";
import { dinheiro } from "../componentes/Interface.jsx";
import { CabecalhoDaAba, CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { AVISOS } from "../nucleo/perfil.js";
import { dataAgendada, lembreteParaMim } from "../nucleo/lembretes.js";
import { curta, hojeISO, nomeDe } from "../nucleo/resumo.js";
import PerguntaDeCeder from "../componentes/PerguntaDeCeder.jsx";
import { periodosFechados } from "../nucleo/periodos.js";
import { cessoesEmAberto, perguntasPara } from "../nucleo/votacao.js";
import { avisosDasDespesas } from "../nucleo/divisaoDaDespesa.js";

/** As notificações de hoje, montadas do que está nos conjuntos. */
function avisosDeHoje(panorama, perfil, hoje) {
  const lista = [];
  for (const p of panorama) {
    const e = p.estado;
    const r = p.resumo;

    // Despesas: atrasos, vencimentos, o dia agendado, e o que você paga ou recebe no acerto.
    if (r) {
      for (const n of avisosDasDespesas({ estado: e, resultado: r.resultado, resumo: r, eu: r.eu, hoje, avisos: perfil.avisos })) {
        const valor = n.centavos !== undefined ? n.centavos / 100 : n.valor;
        lista.push({
          ...n,
          id: `${p.ficha.id}-${n.id}`,
          conjunto: p.ficha.id,
          texto: [valor > 0 ? dinheiro(valor, { moeda: e.moeda }) : null, n.texto, p.ficha.nome].filter(Boolean).join(" · "),
        });
      }
    }

    // Decidido hoje quem cedeu num período que fechou sozinho.
    for (const f of periodosFechados(e)) {
      const { quem, em, porUltimo } = f.cessao ?? {};
      if (!quem || !String(em).startsWith(hoje)) continue;
      const nome = quem === r?.eu ? "Você" : nomeDe(e, quem) || "Alguém";
      lista.push({
        id: `cedeu-${p.ficha.id}-${f.id}`,
        tipo: "ok",
        conjunto: p.ficha.id,
        titulo: porUltimo ? `${nome} cede: todos os outros disseram não` : `${nome} cedeu`,
        texto: `${p.ficha.nome} · as transferências do período já saíram`,
        destino: { tela: "analise", aba: "relatorios" },
      });
    }
    // Alguém precisa ceder, mas não se sabe quem é você neste conjunto.
    if (!r?.eu && cessoesEmAberto(e).length > 0) {
      lista.push({
        id: `ceder-${p.ficha.id}`,
        tipo: "vencimento",
        conjunto: p.ficha.id,
        titulo: `O período do conjunto ${p.ficha.nome} fechou, e alguém precisa ceder`,
        texto: "Para responder, diga quem é você: em Pessoas, “Sou eu”.",
        destino: { tela: "pessoas" },
      });
    }

    // Lembretes agendados para hoje (sem data agendada, o dia do lançamento),
    // para quem foi marcado neles; sem ninguém marcado, para o grupo todo.
    if (perfil.avisos.lembrete !== false) {
      for (const l of e.lembretes ?? []) {
        if (dataAgendada(l) === hoje && lembreteParaMim(l, r?.eu ?? null)) {
          lista.push({ id: `l-${l.id}`, tipo: "lembrete", conjunto: p.ficha.id, titulo: l.texto || l.titulo || "Lembrete", texto: p.ficha.nome });
        }
      }
    }

    // O que foi lançado hoje.
    for (const a of p.atividade ?? []) {
      if (!String(a.quando).startsWith(hoje) || a.tipo !== "despesa") continue;
      lista.push({
        id: `a-${p.ficha.id}-${a.quando}`,
        tipo: "lancamento",
        conjunto: p.ficha.id,
        titulo: `${a.texto}, ${dinheiro(a.valor ?? 0, { moeda: e.moeda })}`,
        texto: p.ficha.nome,
      });
    }
  }
  return lista;
}

/** Notificações: o que pede atenção hoje, o que aconteceu antes e quando avisar. */
export default function Notificacoes({ app, rota, aoVoltar }) {
  const { panorama, perfil, acoes, abrir, voltar, idDoConjunto } = app;
  const hoje = hojeISO();
  const fonte = rota?.soEste ? panorama.filter((p) => p.ficha.id === idDoConjunto) : panorama;
  const deHoje = avisosDeHoje(fonte, perfil, hoje);
  // As perguntas de quem cede ficam até a pessoa responder.
  const perguntas = fonte.filter((p) => perguntasPara(p.estado, p.resumo?.eu).length > 0);

  const antes = fonte
    .flatMap((p) => (p.atividade ?? []).map((a) => ({ ...a, conjunto: p.ficha.id, nomeDoConjunto: p.ficha.nome, moeda: p.estado.moeda })))
    .filter((a) => !String(a.quando).startsWith(hoje))
    .sort((a, b) => String(b.quando).localeCompare(String(a.quando)))
    .slice(0, 12);

  // Cada aviso abre o lançamento dele, sozinho; pagar e receber vão para o acerto.
  const destino = (n) =>
    n.destino ?? (n.tipo === "pagar" || n.tipo === "receber"
      ? { tela: "analise", acertar: n.tipo === "receber" ? "receber" : "pagar" }
      : n.ref
          ? { tela: "lancamento", ...n.ref }
          : n.tipo === "lembrete"
            ? { tela: "ver", simbolo: "lembretes" }
            : { tela: "ver", simbolo: "despesas" });

  return (
    <div className="tela">
      {app.estado && !aoVoltar ? (
        <CabecalhoDaSecao app={app} secao={rota?.soEste ? "Histórico" : "Notificações"} />
      ) : (
        <CabecalhoDaAba titulo={rota?.soEste ? "Histórico" : "Notificações"} aoVoltar={aoVoltar ?? voltar} />
      )}
      <p className="texto-apoio">Das despesas, os avisos são: atrasos, o dia do vencimento ou o agendado, e o que você paga ou recebe.</p>

      <p className="rotulo-secao">Hoje</p>
      {perguntas.length > 0 && (
        <div className="pilha">
          {perguntas.map((p) => (
            <PerguntaDeCeder key={p.ficha.id} estado={p.estado} eu={p.resumo.eu} id={p.ficha.id} nome={p.ficha.nome} acoes={acoes} />
          ))}
        </div>
      )}
      {deHoje.length === 0 && perguntas.length > 0 ? null : deHoje.length === 0 ? (
        <p className="vazio-suave">Nada pedindo atenção hoje.</p>
      ) : (
        <div className="pilha">
          {deHoje.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`aviso ${n.tipo === "pagar" ? "aviso--escuro" : ""}`}
              onClick={() => abrir(n.conjunto, destino(n))}
            >
              <span className={`aviso__marca aviso__marca--${n.tipo}`} aria-hidden="true">
                {n.tipo === "ok" ? <Icone nome="check" tamanho={20} espessura={2.4} /> : null}
              </span>
              <span className="aviso__textos">
                <strong>{n.titulo}</strong>
                <span>{n.texto}</span>
                {(n.tipo === "pagar" || n.tipo === "receber") && <span className="aviso__link">Abrir no Financeiro</span>}
              </span>
            </button>
          ))}
        </div>
      )}

      {antes.length > 0 && (
        <>
          <p className="rotulo-secao">Antes</p>
          <div className="cartao-lista">
            {antes.map((a, i) => (
              <div className="linha-historico" key={`${a.conjunto}-${a.quando}-${i}`}>
                <span className="linha-historico__data">{curta(String(a.quando).slice(0, 10))}</span>
                <span>
                  {a.texto}
                  {a.valor ? ` · ${dinheiro(a.valor, { moeda: a.moeda })}` : ""}
                  {!rota?.soEste && <small> · {a.nomeDoConjunto}</small>}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="titulo-secao__texto titulo-secao__texto--solto">
        Avisar <em>quando</em>
      </h2>
      <div className="cartao-lista">
        {AVISOS.map((a) => {
          const ligado = perfil.avisos[a.chave] !== false;
          return (
            <label className="linha-alternar" key={a.chave}>
              <span>{a.texto}</span>
              <input type="checkbox" checked={ligado} onChange={(e) => acoes.definirAviso(a.chave, e.target.checked)} />
              <span className="caixinha" aria-hidden="true">
                {ligado && <Icone nome="check" tamanho={16} espessura={2.6} />}
              </span>
            </label>
          );
        })}
      </div>
      <p className="ajuda-campo">Os avisos aparecem aqui e no sino. Notificação no celular: em breve.</p>
    </div>
  );
}
