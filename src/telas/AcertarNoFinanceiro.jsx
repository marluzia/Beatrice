import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Icone from "../componentes/Icone.jsx";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import { CaixaRiscada, MarcaComLapis } from "../componentes/EscolhaComLapis.jsx";
import { Avatar, dinheiro, mostrarAviso } from "../componentes/Interface.jsx";
import { curta, hojeISO, listaEmFrase, nomeDe, STATUS_DA_DESPESA } from "../nucleo/resumo.js";
import { despesasEmAberto } from "../nucleo/acertoRapido.js";
import { encerra } from "../nucleo/modos.js";
import { acertaDesde } from "../nucleo/periodos.js";
import AvisoDeAcertar from "./AvisoDeAcertar.jsx";

const TIPO_EM_TEXTO = { avulsa: "avulsa", ciclica: "cíclica" };

/** Uma linha marcável: o conteúdo à esquerda e o quadradinho riscado à direita, dentro dela. */
export function LinhaMarcavel({ marcada, aoMudar, rotulo, children, desabilitada = false }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      aria-label={rotulo}
      disabled={desabilitada}
      className={`linha-despesa linha-marcavel ${marcada ? "linha-marcavel--marcada" : ""}`}
      onClick={() => aoMudar(!marcada)}
    >
      {children}
      {!desabilitada && <CaixaRiscada marcada={marcada} />}
    </button>
  );
}

/** A seleção de uma lista: o conjunto das chaves marcadas, e o "Selecionar todas". */
export function useSelecao(chaves) {
  const [marcadas, setMarcadas] = useState(() => new Set());
  const validas = new Set(chaves);
  const ativas = [...marcadas].filter((c) => validas.has(c));
  const todas = chaves.length > 0 && ativas.length === chaves.length;
  return {
    marcadas: ativas,
    tem: (c) => marcadas.has(c) && validas.has(c),
    alternar: (c, sim) =>
      setMarcadas((m) => {
        const n = new Set(m);
        if (sim) n.add(c);
        else n.delete(c);
        return n;
      }),
    todas,
    marcarTodas: (sim) => setMarcadas(sim ? new Set(chaves) : new Set()),
    limpar: () => setMarcadas(new Set()),
  };
}

/** O rodapé dos modais de acertar: dois botões lado a lado. */
export function Rodape({ esquerda, direita, fixo = false }) {
  // Numa tela (o acerto rápido), os botões ficam presos na base da tela, fora da lista.
  if (fixo) {
    return createPortal(
      <div className="rodape-fixo rodape-fixo--dois">
        <button type="button" className="botao botao--fantasma" onClick={esquerda.aoClicar} disabled={esquerda.desabilitado}>
          {esquerda.rotulo}
        </button>
        <button type="button" className="botao" onClick={direita.aoClicar} disabled={direita.desabilitado}>
          {direita.rotulo}
        </button>
      </div>,
      document.body,
    );
  }
  return (
    <div className="acertar-modal__rodape">
      <button type="button" className="botao botao--fantasma" onClick={esquerda.aoClicar} disabled={esquerda.desabilitado}>
        {esquerda.rotulo}
      </button>
      <button type="button" className="botao" onClick={direita.aoClicar} disabled={direita.desabilitado}>
        {direita.rotulo}
      </button>
    </div>
  );
}

/**
 * Despesas em aberto: as que estão na conta e ninguém pagou. No topo,
 * "Selecionar todas"; em cada despesa, a marca à direita; embaixo, Cancelar e
 * Pago (marca as escolhidas como pagas por você).
 */
export function AcertarDespesas({ app, aoFechar }) {
  const { estado, resultado, acoes, eu } = app;
  // Primeiro as mais atrasadas (do vencimento ou do dia agendado); depois, as lançadas antes.
  const abertas = despesasEmAberto(estado, resultado);
  const chave = (d) => `${d.tipo}:${d.id}`;
  const selecao = useSelecao(abertas.map(chave));

  const pagar = () => {
    if (!eu) return mostrarAviso("Para marcar como paga, diga quem é você: em Pessoas, “Sou eu”.");
    const escolhidas = abertas.filter((d) => selecao.tem(chave(d)));
    for (const d of escolhidas) acoes.definirPagador(d.tipo === "ciclica" ? "fatura" : "item", d.id, eu);
    mostrarAviso(escolhidas.length === 1 ? "1 despesa marcada como paga por você." : `${escolhidas.length} despesas marcadas como pagas por você.`);
    selecao.limpar();
    aoFechar();
  };

  return (
    <div className="acertar-modal">
      {abertas.length === 0 ? (
        <p className="vazio-suave">Nenhuma despesa pendente.</p>
      ) : (
        <>
          <MarcaComLapis marcada={selecao.todas} aoMudar={selecao.marcarTodas}>
            Selecionar todas
          </MarcaComLapis>
          <div className="cartao-lista acertar-modal__lista">
            {abertas.map((d) => {
              const s = STATUS_DA_DESPESA[d.status];
              return (
                <LinhaMarcavel key={chave(d)} marcada={selecao.tem(chave(d))} aoMudar={(sim) => selecao.alternar(chave(d), sim)} rotulo={d.nome}>
                  <span>
                    <strong>{d.nome}</strong>
                    <span>
                      <span className={`tipo-despesa tipo-despesa--${d.tipo}`}>{TIPO_EM_TEXTO[d.tipo]}</span> {d.detalhe}
                    </span>
                  </span>
                  <span className="linha-despesa__fim">
                    <strong className="linha-despesa__valor">{d.valor > 0 ? dinheiro(d.valor, { simbolo: false }) : "—"}</strong>
                    {s && <span className={`status-despesa status-despesa--${s.tom}`}>{s.rotulo}</span>}
                  </span>
                </LinhaMarcavel>
              );
            })}
          </div>
        </>
      )}
      <Rodape
        esquerda={{ rotulo: "Cancelar", aoClicar: aoFechar }}
        direita={{ rotulo: "Pago", aoClicar: pagar, desabilitado: selecao.marcadas.length === 0 }}
      />
    </div>
  );
}

/**
 * Transferências: Pagar (vermelho) | Receber (verde), as que envolvem você,
 * no mesmo jeito das despesas: "Selecionar todas", a marca em cada uma e,
 * embaixo, Notificar e Pago.
 */
export function AcertarTransferencias({ app, inicial = "pagar" }) {
  const { estado, resumo, acoes, eu, indicePorId = {} } = app;
  const [lado, setLado] = useState(inicial === "receber" ? "receber" : "pagar");

  const todas = resumo?.transferencias ?? [];
  const pagar = todas.filter((t) => t.de === eu);
  const receber = todas.filter((t) => t.para === eu);
  const lista = lado === "pagar" ? pagar : receber;
  const pendentes = lista.filter((t) => !t.confirmada);
  const feitas = lista.filter((t) => t.confirmada);
  const selecao = useSelecao(pendentes.map((t) => t.chave));
  const somaPendente = (l) => l.filter((t) => !t.confirmada).reduce((s, t) => s + t.centavos, 0) / 100;
  const outro = (t) => (lado === "pagar" ? t.para : t.de);
  const frase = (t) => (lado === "pagar" ? `Pagar ${nomeDe(estado, outro(t))}` : `Receber de ${nomeDe(estado, outro(t))}`);

  const escolhidas = () => pendentes.filter((t) => selecao.tem(t.chave));
  const confirmar = () => {
    const l = escolhidas();
    for (const t of l) acoes.confirmarPagamento(t.chave, true);
    mostrarAviso(lado === "pagar" ? `${l.length === 1 ? "Transferência confirmada" : `${l.length} transferências confirmadas`}: pago.` : `${l.length === 1 ? "Recebimento confirmado" : `${l.length} recebimentos confirmados`}.`);
    selecao.limpar();
  };
  const notificar = () => {
    const nomes = [...new Set(escolhidas().map((t) => nomeDe(estado, outro(t))))];
    mostrarAviso(`Notificação enviada para ${listaEmFrase(nomes)}.`);
    selecao.limpar();
  };

  if (!eu) return <p className="vazio-suave">Para ver o que você paga ou recebe, diga quem é você: em Pessoas, “Sou eu”.</p>;
  if (resumo?.acerto?.precisaCeder) {
    const desde = encerra(app.modo) ? null : acertaDesde(estado, hojeISO());
    return (
      <p className="vazio-suave">
        Falta decidir quem cede o centavo que não fecha: em Acertar › Conjunto, na seção Quem cede{desde ? `, a partir de ${curta(desde)}` : ""}.
      </p>
    );
  }

  return (
    <div className="acertar-modal">
      <div className="toggle-acerto" role="group" aria-label="Pagar ou receber">
        <button type="button" className="toggle-acerto__opcao toggle-acerto__opcao--pagar" aria-pressed={lado === "pagar"} onClick={() => setLado("pagar")}>
          Pagar <strong>{dinheiro(somaPendente(pagar))}</strong>
        </button>
        <button type="button" className="toggle-acerto__opcao toggle-acerto__opcao--receber" aria-pressed={lado === "receber"} onClick={() => setLado("receber")}>
          Receber <strong>{dinheiro(somaPendente(receber))}</strong>
        </button>
      </div>

      {lista.length === 0 ? (
        <p className="vazio-suave">{lado === "pagar" ? "Você não tem nada a pagar." : "Você não tem nada a receber."}</p>
      ) : (
        <>
          {pendentes.length > 0 && (
            <MarcaComLapis marcada={selecao.todas} aoMudar={selecao.marcarTodas}>
              Selecionar todas
            </MarcaComLapis>
          )}
          <div className="cartao-lista acertar-modal__lista">
            {pendentes.map((t) => (
              <LinhaMarcavel key={t.chave} marcada={selecao.tem(t.chave)} aoMudar={(sim) => selecao.alternar(t.chave, sim)} rotulo={frase(t)}>
                <span className="linha-marcavel__pessoa">
                  <Avatar nome={nomeDe(estado, outro(t))} indice={indicePorId[outro(t)] ?? 0} tamanho={32} />
                  <span>
                    <strong>{frase(t)}</strong>
                    <span>pendente</span>
                  </span>
                </span>
                <span className="linha-despesa__fim">
                  <strong className="linha-despesa__valor">{dinheiro(t.centavos / 100, { simbolo: false })}</strong>
                </span>
              </LinhaMarcavel>
            ))}
            {feitas.map((t) => (
              <div key={t.chave} className="linha-despesa linha-marcavel linha-marcavel--feita">
                <span className="linha-marcavel__pessoa">
                  <Avatar nome={nomeDe(estado, outro(t))} indice={indicePorId[outro(t)] ?? 0} tamanho={32} />
                  <span>
                    <strong>{frase(t)}</strong>
                    <span>✓ confirmado{t.confirmadaEm ? ` em ${curta(t.confirmadaEm.slice(0, 10))}` : ""}</span>
                  </span>
                </span>
                <span className="linha-despesa__fim">
                  <strong className="linha-despesa__valor">{dinheiro(t.centavos / 100, { simbolo: false })}</strong>
                  <button type="button" className="link-sublinhado" onClick={() => acoes.confirmarPagamento(t.chave, false)}>
                    desfazer
                  </button>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      {pendentes.length > 0 && (
        <Rodape
          esquerda={{ rotulo: "Notificar", aoClicar: notificar, desabilitado: selecao.marcadas.length === 0 }}
          direita={{ rotulo: "Pago", aoClicar: confirmar, desabilitado: selecao.marcadas.length === 0 }}
        />
      )}
    </div>
  );
}

/**
 * Acertar, no Financeiro: três caminhos, um por linha. Despesas e
 * Transferências abrem um modal; Conjunto avisa o que muda e leva ao fechamento.
 */
export default function SecaoAcertar({ app, rota }) {
  const { ir, esconderBarra } = app;
  const pedido = rota?.acertar === "pagar" || rota?.acertar === "receber" ? rota.acertar : null;
  const [aberto, setAberto] = useState(pedido ? "transferencias" : null);
  const fechar = useCallback(() => setAberto(null), []);
  // Com um modal aberto, a barra de baixo some.
  useEffect(() => {
    esconderBarra?.(Boolean(aberto));
  }, [aberto, esconderBarra]);
  useEffect(() => () => esconderBarra?.(false), [esconderBarra]);

  const opcoes = [
    { chave: "despesas", nome: "Despesas", icone: "despesa", subtitulo: "marcar as pendentes como pagas" },
    { chave: "transferencias", nome: "Transferências", icone: "trocar", subtitulo: "o que você paga ou recebe" },
    // Encerrado, o conjunto não fecha de novo (só se vê o que ficou).
    ...(app.estado.encerrado
      ? []
      : [
          {
            chave: "periodo",
            nome: "Conjunto",
            icone: "circulo",
            subtitulo: encerra(app.modo) ? `fechar as contas e encerrar ${app.modo.chave === "temporada" ? "a temporada" : "o evento"}` : "fechar o período de contas",
          },
        ]),
  ];
  const titulo = { despesas: "Despesas", transferencias: "Transferências" }[aberto];

  return (
    <section className="secao-acertar" aria-label="Acertar">
      <div className="cartao-lista secao-acertar__opcoes">
        {opcoes.map((o) => (
          <button
            key={o.chave}
            type="button"
            className="calculadora-do-conjunto__opcao"
            aria-label={o.nome}
            onClick={() => setAberto(o.chave)}
          >
            <span className="calculadora-do-conjunto__icone" aria-hidden="true">
              <Icone nome={o.icone} tamanho={20} />
            </span>
            <span className="calculadora-do-conjunto__textos" aria-hidden="true">
              <strong>{o.nome}</strong>
              <span>{o.subtitulo}</span>
            </span>
            <Icone nome="seta" tamanho={18} />
          </button>
        ))}
      </div>
      {aberto === "periodo" && <AvisoDeAcertar estado={app.estado} modo={app.modo} aoContinuar={() => ir("fechar")} aoFechar={fechar} />}
      {titulo &&
        createPortal(
          <FolhaDeLancamento titulo={titulo} aoFechar={fechar} classe="folha--lancamento folha--acertar">
            {aberto === "despesas" ? <AcertarDespesas app={app} aoFechar={fechar} /> : <AcertarTransferencias app={app} inicial={pedido ?? "pagar"} />}
          </FolhaDeLancamento>,
          document.body,
        )}
    </section>
  );
}
