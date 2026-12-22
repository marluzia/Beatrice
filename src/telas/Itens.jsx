import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import RodapeDeLancar from "../componentes/RodapeDeLancar.jsx";
import { AbasDePasta, dinheiro, mostrarAviso } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { registrosDe } from "../nucleo/adaptador.js";
import { podeEditar, temRegistroFechado } from "../nucleo/autoria.js";
import { ciclosDoItem, ehEquipamento, GRUPO_DOS_EQUIPAMENTOS } from "../nucleo/catalogo.js";
import { cicloPorId, nomeNaFrase } from "../nucleo/ciclos.js";
import { num, porNome } from "../nucleo/formato.js";
import { faltaParaRegistrar } from "../nucleo/lancarEm.js";
import { precosDe, unidadeDePreco } from "../nucleo/precos.js";
import AdicionarItem from "./AdicionarItem.jsx";
import { gruposDeItens } from "./EscolherItens.jsx";
import { NAO_SE_EXCLUI, perguntaDeExcluirItem } from "./Lancamento.jsx";

const COMO_MEDE = { consumo: "total do mês", porHora: "por hora", porUso: "por uso" };

/** O que o item custa ou de onde puxa: "R$ 180,00 por hora", "por uso · luz e água". */
function detalheDoItem(item, estado) {
  if (ehEquipamento(item)) {
    const precos = Object.entries(precosDe(item)).filter(([, v]) => num(v) > 0);
    return precos.map(([u, v]) => `${dinheiro(num(v))} ${unidadeDePreco(u).nome}`).join(" · ") || "sem preço ainda";
  }
  const contas = ciclosDoItem(item)
    .map((id) => cicloPorId(estado, id))
    .filter(Boolean)
    .map(nomeNaFrase);
  return [COMO_MEDE[item.especie], contas.join(" e "), faltaParaRegistrar(item, estado) && "incompleto"].filter(Boolean).join(" · ");
}

/**
 * Um item no rol, como uma despesa em Consultar: o nome e, embaixo, a etiqueta avulso ou cíclico
 * e o detalhe; tocar abre os dados dele. À direita, os atalhos: o lápis, duplicar e a lixeira.
 */
function LinhaDoItem({ item, estado, atalhos, aoClicar }) {
  const avulso = ehEquipamento(item);
  const registros = registrosDe(item).length;
  return (
    <div className="linha-do-item">
      <button type="button" className="linha-despesa" onClick={aoClicar}>
        <span>
          <strong>
            <span className="linha-despesa__emoji" aria-hidden="true">
              {item.emoji}
            </span>
            {item.nome}
          </strong>
          <span>
            <span className={`tipo-despesa tipo-despesa--${avulso ? "avulsa" : "ciclica"}`}>{avulso ? "avulso" : "cíclico"}</span>{" "}
            {[detalheDoItem(item, estado), registros > 0 && (registros === 1 ? "1 registro" : `${registros} registros`)]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </button>
      {atalhos.map((a) => (
        <button key={a.icone} type="button" className="linha-do-item__atalho" aria-label={`${a.rotulo} ${item.nome}`} onClick={a.aoClicar}>
          <Icone nome={a.icone} tamanho={18} />
        </button>
      ))}
    </div>
  );
}

const aceitaAvulsos = (grupos) => grupos.some((g) => g.grupo === GRUPO_DOS_EQUIPAMENTOS);

/**
 * A pasta com o rol dos itens do conjunto: Todos, Avulsos (onde existem) e
 * Cíclicos. É a de Catalogar › Itens, com os atalhos de cada linha
 * (`atalhosDe`), e a do passo Itens do Acertar conjunto, sem eles.
 */
export function PastaDeItens({ estado, modo, aba, aoMudarAba, atalhosDe = () => [], aoAbrir }) {
  const grupos = gruposDeItens(estado, modo);
  const doConjunto = grupos.flatMap((g) => g.itens).sort(porNome);

  // Avulsos, só no conjunto que os aceita (a Multi).
  const temAvulsos = aceitaAvulsos(grupos);
  const abas = [
    { valor: "todos", rotulo: "Todos", vazio: "Nenhum item ainda." },
    ...(temAvulsos ? [{ valor: "avulsos", rotulo: "Avulsos", vazio: "Nenhum item avulso ainda." }] : []),
    { valor: "ciclicos", rotulo: "Cíclicos", vazio: "Nenhum item cíclico ainda." },
  ];
  const daAba = doConjunto.filter((i) => aba === "todos" || ehEquipamento(i) === (aba === "avulsos"));

  const rol =
    daAba.length === 0 ? (
      <p className="vazio-suave vazio-suave--na-pasta">{abas.find((a) => a.valor === aba).vazio}</p>
    ) : (
      <>
        <p className="rotulo-secao rotulo-secao--na-pasta">{daAba.length === 1 ? "1 item" : `${daAba.length} itens`}</p>
        <div className="cartao-lista">
          {daAba.map((item) => (
            <LinhaDoItem
              key={item.id}
              item={item}
              estado={estado}
              atalhos={atalhosDe(item)}
              aoClicar={() => aoAbrir(item)}
            />
          ))}
        </div>
      </>
    );

  return (
    <AbasDePasta opcoes={abas} valor={aba} aoMudar={aoMudarAba} rotulo="Itens do conjunto">
      {rol}
    </AbasDePasta>
  );
}

/**
 * Catalogar › Itens: o que é um item cíclico e um avulso e, numa pasta de
 * arquivo, o rol dos itens do conjunto (Todos, Avulsos, onde existem, e
 * Cíclicos); tocar num abre os dados dele (`Lancamento.jsx`). O botão Adicionar item, no pé
 * da tela, abre a ficha (`AdicionarItem.jsx`) num modal, como Lançar despesa.
 * `rota.adicionar` abre a tela já com a ficha, e `rota.aba`, na aba pedida.
 */
export default function Itens({ app, rota }) {
  const { estado, modo, acoes, eu, ir } = app;
  const [aba, setAba] = useState(rota?.aba ?? "todos");
  const [adicionando, setAdicionando] = useState(Boolean(rota?.adicionar) && !estado.encerrado);

  const temAvulsos = aceitaAvulsos(gruposDeItens(estado, modo));

  const fechar = () => setAdicionando(false);
  const adicionado = (nome) => {
    fechar();
    // Em Todos o item novo aparece, seja de que tipo for.
    setAba("todos");
    mostrarAviso(`${nome} adicionado.`);
  };

  const excluir = (item) => {
    if (temRegistroFechado(item)) return mostrarAviso(NAO_SE_EXCLUI);
    if (!window.confirm(perguntaDeExcluirItem({ nome: item.nome, registros: registrosDe(item).length }))) return;
    acoes.removerItem(item.id);
    mostrarAviso("Item excluído.");
  };
  const duplicar = (item) => {
    acoes.duplicarItem(item.id, { semRegistros: true });
    mostrarAviso("Item duplicado, sem os registros.");
  };
  /** Os mesmos dos três pontos do item: editar e excluir, só para quem adicionou e os administradores. */
  const atalhosDe = (item) => {
    if (estado.encerrado) return [];
    const pode = podeEditar(estado, item, eu);
    return [
      ...(pode ? [{ icone: "editar", rotulo: "Editar", aoClicar: () => ir("editarLancamento", { tipo: "item", id: item.id }) }] : []),
      { icone: "copiar", rotulo: "Duplicar", aoClicar: () => duplicar(item) },
      ...(pode ? [{ icone: "lixo", rotulo: "Excluir", aoClicar: () => excluir(item) }] : []),
    ];
  };

  // Encerrado, o conjunto só se vê: não há o que adicionar.
  return (
    <div className={`tela ${estado.encerrado ? "" : "tela--com-rodape"}`}>
      <CabecalhoDaSecao app={app} secao="Itens" />
      <p className="texto-apoio">
        <strong>Cíclico</strong> é o item que consome um recurso já faturado, como um eletrodoméstico: o gasto dele sai da conta
        de luz ou de água.
        {temAvulsos && (
          <>
            {" "}
            <strong>Avulso</strong> é o que não sai de fatura nenhuma, como uma embarcação: tem preço próprio, por mês, dia, hora
            ou uso.
          </>
        )}
      </p>
      <PastaDeItens
        estado={estado}
        modo={modo}
        aba={aba}
        aoMudarAba={setAba}
        atalhosDe={atalhosDe}
        aoAbrir={(item) => ir("lancamento", { tipo: "item", id: item.id })}
      />
      {!estado.encerrado && <RodapeDeLancar rotulo="Adicionar item" aoLancar={() => setAdicionando(true)} />}
      {adicionando && <AdicionarItem app={app} avulso={aba === "avulsos"} aoAdicionar={adicionado} aoFechar={fechar} />}
    </div>
  );
}
