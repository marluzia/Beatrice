import { useState } from "react";
import { CabecalhoDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { MarcaComLapis } from "../componentes/EscolhaComLapis.jsx";
import Filtro from "../componentes/Filtro.jsx";
import { Avatar, dinheiro, mostrarAviso } from "../componentes/Interface.jsx";
import { acertoRapido, confirmarTransferencia, marcarComoPaga } from "../nucleo/acertoRapido.js";
import { hojeISO, listaEmFrase, nomeDe, STATUS_DA_DESPESA } from "../nucleo/resumo.js";
import { LinhaMarcavel, Rodape, useSelecao } from "./Acertos.jsx";

const TIPO_EM_TEXTO = { avulsa: "avulsa", ciclica: "recorrente" };
const atrasoEmTexto = (dias) => (dias > 0 ? ` · ${dias} ${dias === 1 ? "dia" : "dias"} de atraso` : "");

const comQuantas = (nome, lista) => (lista.length ? `${nome} (${lista.length})` : nome);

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
    return <p className="vazio-suave">{lado === "pagar" ? "Nada a pagar." : "Nada a receber."}</p>;
  }
  return (
    <div className="acertar-modal">
      <MarcaComLapis marcada={selecao.todas} aoMudar={selecao.marcarTodas}>
        Selecionar todas transferências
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
        fixo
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

  if (lista.length === 0) return <p className="vazio-suave">Nenhuma despesa pendente.</p>;
  return (
    <>
      <MarcaComLapis marcada={selecao.todas} aoMudar={selecao.marcarTodas}>
        Selecionar todas despesas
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
        fixo
        esquerda={{ rotulo: "Cancelar", aoClicar: aoFechar }}
        direita={{ rotulo: "Pago", aoClicar: pago, desabilitado: selecao.marcadas.length === 0 }}
      />
    </>
  );
}

export default function AcertoRapido({ app, aoVoltar }) {
  const { panorama } = app;
  const [vista, setVista] = useState("pagar");

  const { despesas, transferencias } = acertoRapido(panorama, hojeISO());
  const pagar = transferencias.filter((t) => t.pago);
  const receber = transferencias.filter((t) => !t.pago);
  const eus = Object.fromEntries(panorama.map((p) => [p.ficha.id, p.resumo?.eu ?? null]));

  return (
    <div className="tela tela--acerto-rapido tela--com-rodape">
      <CabecalhoDaAba titulo="Acerto rápido" aoVoltar={aoVoltar} />
      <div className="acertar-modal">
        <Filtro
          opcoes={[
            { valor: "pagar", rotulo: comQuantas("Pagar", pagar) },
            { valor: "receber", rotulo: comQuantas("Receber", receber) },
            { valor: "despesas", rotulo: comQuantas("Despesas", despesas) },
          ]}
          valor={vista}
          aoMudar={setVista}
          rotulo="O que acertar"
        />
        {vista === "despesas" ? (
          <Despesas app={app} lista={despesas} eus={eus} aoFechar={aoVoltar} />
        ) : (
          <ListaDeTransferencias key={vista} app={app} lado={vista} lista={vista === "pagar" ? pagar : receber} aoFechar={aoVoltar} />
        )}
      </div>
    </div>
  );
}
