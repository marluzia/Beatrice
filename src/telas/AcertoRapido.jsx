import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import CaixaComLista from "../componentes/CaixaComLista.jsx";
import { MarcaComLapis } from "../componentes/EscolhaComLapis.jsx";
import { Segmentado } from "../componentes/index.js";
import { AbasDePasta, Avatar, dinheiro, mostrarAviso } from "../componentes/Interface.jsx";
import { acertoRapido, confirmarTransferencia, marcarComoPaga } from "../nucleo/acertoRapido.js";
import { hojeISO, listaEmFrase, nomeDe, STATUS_DA_DESPESA } from "../nucleo/resumo.js";
import { normal } from "../nucleo/meses.js";
import { LinhaMarcavel, Rodape, useSelecao } from "./AcertarNoFinanceiro.jsx";

const TODAS = "Todas";
const TIPO_EM_TEXTO = { avulsa: "avulsa", ciclica: "cíclica" };
const atrasoEmTexto = (dias) => (dias > 0 ? ` · ${dias} ${dias === 1 ? "dia" : "dias"} de atraso` : "");

/** Os conjuntos que a caixa escolhe: o de nome igual, os que contêm o texto, ou todos. */
function conjuntosEscolhidos(panorama, texto) {
  const t = normal(texto.trim());
  if (!t || t === normal(TODAS)) return [];
  const exato = panorama.filter((p) => normal(p.ficha.nome) === t);
  if (exato.length) return exato.map((p) => p.ficha.id);
  const parecidos = panorama.filter((p) => normal(p.ficha.nome).includes(t));
  return parecidos.length ? parecidos.map((p) => p.ficha.id) : [];
}

/**
 * Transferências: a pasta Pagar | Receber e, dentro dela, "Selecionar todas" e
 * a lista. Em Pagar, o botão confirma o pagamento (Pagar); em Receber, avisa
 * quem deve (Notificar).
 */
function Transferencias({ app, lista, aoFechar }) {
  const [lado, setLado] = useState("pagar");
  const pagar = lista.filter((t) => t.pago);
  const receber = lista.filter((t) => !t.pago);
  return (
    <AbasDePasta
      opcoes={[
        { valor: "pagar", rotulo: `Pagar${pagar.length ? ` (${pagar.length})` : ""}` },
        { valor: "receber", rotulo: `Receber${receber.length ? ` (${receber.length})` : ""}` },
      ]}
      valor={lado}
      aoMudar={setLado}
      rotulo="Pagar ou receber"
    >
      <ListaDeTransferencias key={lado} app={app} lado={lado} lista={lado === "pagar" ? pagar : receber} aoFechar={aoFechar} />
    </AbasDePasta>
  );
}

function ListaDeTransferencias({ app, lado, lista, aoFechar }) {
  const { acoes } = app;
  const chave = (t) => `${t.conjunto}|${t.chave}`;
  const selecao = useSelecao(lista.map(chave));
  const escolhidas = () => lista.filter((t) => selecao.tem(chave(t)));
  const outro = (t) => (t.pago ? t.para : t.de);
  const frase = (t) => (t.pago ? `Pagar ${nomeDe(t.estado, outro(t))}` : `Receber de ${nomeDe(t.estado, outro(t))}`);

  const confirmar = () => {
    const l = escolhidas();
    if (lado === "pagar") {
      for (const t of l) acoes.mexerNoConjunto(t.conjunto, (e) => confirmarTransferencia(e, t.chave, true));
      mostrarAviso(l.length === 1 ? "Pagamento confirmado." : `${l.length} pagamentos confirmados.`);
    } else {
      const nomes = [...new Set(l.map((t) => nomeDe(t.estado, outro(t))))];
      mostrarAviso(`Notificação enviada para ${listaEmFrase(nomes)}.`);
    }
    selecao.limpar();
  };

  if (lista.length === 0) {
    return <p className="vazio-suave vazio-suave--na-pasta">{lado === "pagar" ? "Nada a pagar." : "Nada a receber."}</p>;
  }
  return (
    <div className="acertar-modal">
      <MarcaComLapis marcada={selecao.todas} aoMudar={selecao.marcarTodas}>
        Selecionar todas
      </MarcaComLapis>
      <div className="cartao-lista acertar-modal__lista">
        {lista.map((t) => (
          <LinhaMarcavel key={chave(t)} marcada={selecao.tem(chave(t))} aoMudar={(sim) => selecao.alternar(chave(t), sim)} rotulo={frase(t)}>
            <span className="linha-marcavel__pessoa">
              <Avatar nome={nomeDe(t.estado, outro(t))} indice={Math.max(0, t.estado.moradores.findIndex((m) => m.id === outro(t)))} tamanho={32} />
              <span>
                <strong>{frase(t)}</strong>
                <span>
                  {t.nomeDoConjunto}
                  {atrasoEmTexto(t.atraso)}
                </span>
              </span>
            </span>
            <span className="linha-despesa__fim">
              <strong className={`linha-despesa__valor ${t.pago ? "valor--pagar" : "valor--receber"}`}>{dinheiro(t.centavos / 100, { simbolo: false })}</strong>
            </span>
          </LinhaMarcavel>
        ))}
      </div>
      <Rodape
        esquerda={{ rotulo: "Cancelar", aoClicar: aoFechar }}
        direita={{ rotulo: lado === "pagar" ? "Pagar" : "Notificar", aoClicar: confirmar, desabilitado: selecao.marcadas.length === 0 }}
      />
    </div>
  );
}

function Despesas({ app, lista, eus, aoFechar }) {
  const { acoes } = app;
  const chave = (d) => `${d.conjunto}|${d.tipo}:${d.id}`;
  const selecao = useSelecao(lista.map(chave));

  const pago = () => {
    const l = lista.filter((d) => selecao.tem(chave(d)));
    const semVoce = l.filter((d) => !eus[d.conjunto]);
    const comVoce = l.filter((d) => eus[d.conjunto]);
    for (const d of comVoce) acoes.mexerNoConjunto(d.conjunto, (e) => marcarComoPaga(e, d.tipo, d.id, eus[d.conjunto]));
    if (semVoce.length) {
      const nomes = [...new Set(semVoce.map((d) => d.nomeDoConjunto))];
      mostrarAviso(`Em ${listaEmFrase(nomes)}, diga quem é você (em Pessoas, “Sou eu”) para marcar como paga.`);
    } else {
      mostrarAviso(comVoce.length === 1 ? "1 despesa marcada como paga por você." : `${comVoce.length} despesas marcadas como pagas por você.`);
    }
    selecao.limpar();
  };

  if (lista.length === 0) return <p className="vazio-suave">Nenhuma despesa em aberto.</p>;
  return (
    <>
      <MarcaComLapis marcada={selecao.todas} aoMudar={selecao.marcarTodas}>
        Selecionar todas
      </MarcaComLapis>
      <div className="cartao-lista acertar-modal__lista">
        {lista.map((d) => {
          const s = STATUS_DA_DESPESA[d.status];
          return (
            <LinhaMarcavel key={chave(d)} marcada={selecao.tem(chave(d))} aoMudar={(sim) => selecao.alternar(chave(d), sim)} rotulo={d.nome}>
              <span>
                <strong>{d.nome}</strong>
                <span>
                  <span className={`tipo-despesa tipo-despesa--${d.tipo}`}>{TIPO_EM_TEXTO[d.tipo]}</span> {d.nomeDoConjunto}
                  {atrasoEmTexto(d.atraso)}
                </span>
              </span>
              <span className="linha-despesa__fim">
                <strong className="linha-despesa__valor">{d.valor > 0 ? dinheiro(d.valor, { simbolo: false, moeda: d.estado?.moeda }) : "—"}</strong>
                {s && <span className={`status-despesa status-despesa--${s.tom}`}>{s.rotulo}</span>}
              </span>
            </LinhaMarcavel>
          );
        })}
      </div>
      <Rodape
        esquerda={{ rotulo: "Cancelar", aoClicar: aoFechar }}
        direita={{ rotulo: "Pago", aoClicar: pago, desabilitado: selecao.marcadas.length === 0 }}
      />
    </>
  );
}

/**
 * Acerto rápido, do Início: a caixa do conjunto (com busca; sem nada
 * escolhido, Todas) e o toggle Transferências | Despesas. Primeiro o que está
 * mais atrasado; depois, o lançado antes.
 */
export default function AcertoRapido({ app, aoFechar }) {
  const { panorama, esconderBarra } = app;
  const [texto, setTexto] = useState("");
  const [vista, setVista] = useState("transferencias");
  useEffect(() => {
    esconderBarra?.(true);
    return () => esconderBarra?.(false);
  }, [esconderBarra]);

  const ids = conjuntosEscolhidos(panorama, texto);
  const { despesas, transferencias } = acertoRapido(panorama, ids, hojeISO());
  const eus = Object.fromEntries(panorama.map((p) => [p.ficha.id, p.resumo?.eu ?? null]));

  return createPortal(
    <FolhaDeLancamento titulo="Acerto rápido" aoFechar={aoFechar} classe="folha--lancamento folha--acertar">
      <div className="acertar-modal">
        <label className="campo campo--sem-margem">
          <span className="rotulo">Conjunto</span>
          <CaixaComLista
            opcoes={[TODAS, ...panorama.map((p) => p.ficha.nome)]}
            valor={texto}
            aoMudar={setTexto}
            placeholder={TODAS}
            rotulo="Conjunto"
          />
        </label>
        <Segmentado
          rotuloDoGrupo="Transferências ou despesas"
          opcoes={[
            { valor: "transferencias", texto: `Transferências${transferencias.length ? ` (${transferencias.length})` : ""}` },
            { valor: "despesas", texto: `Despesas${despesas.length ? ` (${despesas.length})` : ""}` },
          ]}
          valor={vista}
          aoMudar={setVista}
        />
        {/* A chave recomeça a seleção quando o conjunto ou a vista mudam. */}
        {vista === "transferencias" ? (
          <Transferencias key={`t-${ids.join(",")}`} app={app} lista={transferencias} aoFechar={aoFechar} />
        ) : (
          <Despesas key={`d-${ids.join(",")}`} app={app} lista={despesas} eus={eus} aoFechar={aoFechar} />
        )}
      </div>
    </FolhaDeLancamento>,
    document.body,
  );
}
