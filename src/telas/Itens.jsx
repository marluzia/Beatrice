import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import Rotulo from "../componentes/Rotulo.jsx";
import RodapeDeLancar from "../componentes/RodapeDeLancar.jsx";
import { AbasDePasta, dinheiro, mostrarAviso } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao, rotuloDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { registrosDe } from "../nucleo/adaptador.js";
import { ciclosDoItem, criarItem, ehEquipamento } from "../nucleo/catalogo.js";
import { cicloPorId, nomeNaFrase } from "../nucleo/ciclos.js";
import { num, porNome } from "../nucleo/formato.js";
import { normal } from "../nucleo/meses.js";
import { precosDe, unidadeDePreco } from "../nucleo/precos.js";
import CartaoItem from "../passos/CartaoItem.jsx";
import { gruposDeItens } from "./EscolherItens.jsx";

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
  return [COMO_MEDE[item.especie], contas.join(" e ")].filter(Boolean).join(" · ");
}

/** Um item no rol, como uma despesa em Consultar: o nome e, embaixo, a etiqueta avulso ou cíclico e o detalhe. */
function LinhaDoItem({ item, estado, aoClicar }) {
  const avulso = ehEquipamento(item);
  const registros = registrosDe(item).length;
  return (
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
          {detalheDoItem(item, estado)}
        </span>
      </span>
      {registros > 0 && (
        <span className="linha-despesa__fim">
          <span>{registros === 1 ? "1 registro" : `${registros} registros`}</span>
        </span>
      )}
    </button>
  );
}

/**
 * Catalogar › Itens, numa pasta de arquivo. Em Adicionados, o rol dos itens do
 * conjunto; tocar num abre a configuração dele. Em Adicionar, o formulário:
 * escolhe-se o item (ou se cria um com a busca) e a configuração aparece ali
 * mesmo. O item só entra no conjunto ao tocar em Adicionar item.
 * `rota.aba` diz com qual aba a tela abre.
 */
export default function Itens({ app, rota }) {
  const { estado, resultado, indicePorId, modo, acoes, ir } = app;
  const [aba, setAba] = useState(rota?.aba === "adicionar" && !estado.encerrado ? "adicionar" : "adicionados");
  const [termo, setTermo] = useState("");
  // O item em montagem: o modelo, o item em branco e só o que a pessoa mudou nele.
  const [rascunho, setRascunho] = useState(null);
  const novo = termo.trim();
  const busca = normal(novo);

  const grupos = gruposDeItens(estado, modo);
  const doConjunto = grupos.flatMap((g) => g.itens).sort(porNome);
  const modelos = grupos.flatMap((g) => g.modelos);
  const igual = (o) => normal(o.nome) === busca;
  const jaTem = novo !== "" && !modelos.some((m) => normal(m.nome).includes(busca)) ? doConjunto.find(igual) : null;
  const podeCriar = novo !== "" && ![...doConjunto, ...modelos].some(igual);

  const escolher = (modelo, mudancas = {}) => {
    setRascunho({ modelo, base: criarItem(modelo, estado.moradores.map((m) => m.id)), mudancas });
    setTermo("");
  };
  /** Enter: escolhe o item com esse nome ou cria (com dois grupos, a pessoa escolhe em qual). */
  const confirmar = () => {
    const modelo = modelos.find(igual);
    if (modelo) escolher(modelo);
    else if (podeCriar && grupos.length === 1) escolher(grupos[0].generico, { nome: novo });
  };
  const adicionar = () => {
    if (!rascunho) return mostrarAviso("Escolha um item ou crie um novo.");
    const nome = (rascunho.mudancas.nome ?? "").trim() || rascunho.modelo.nome;
    acoes.adicionarItem(rascunho.modelo, { ...rascunho.mudancas, nome });
    setRascunho(null);
    setAba("adicionados");
    mostrarAviso(`${nome} adicionado.`);
  };

  // Encerrado, o conjunto só se vê: não há o que adicionar.
  const abas = [
    { valor: "adicionados", rotulo: "Adicionados" },
    ...(estado.encerrado ? [] : [{ valor: "adicionar", rotulo: "Adicionar" }]),
  ];

  const adicionados =
    doConjunto.length === 0 ? (
      <p className="vazio-suave vazio-suave--na-pasta">Nenhum item ainda.</p>
    ) : (
      <>
        <p className="rotulo-secao rotulo-secao--na-pasta">{doConjunto.length === 1 ? "1 item" : `${doConjunto.length} itens`}</p>
        <div className="cartao-lista">
          {doConjunto.map((item) => (
            <LinhaDoItem key={item.id} item={item} estado={estado} aoClicar={() => ir("editarItem", { id: item.id })} />
          ))}
        </div>
      </>
    );

  const escolha = (
    <div className="formulario">
      <label className="busca">
        <Icone nome="busca" tamanho={22} />
        <input
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && novo && confirmar()}
          placeholder="Busque ou crie um novo"
          aria-label="Buscar item"
        />
      </label>
      {jaTem && <p className="ajuda-campo">{jaTem.nome} já está em Adicionados.</p>}
      {grupos.map(({ grupo, rotulo: doGrupo, generico, modelos: doCatalogo }) => {
        const opcoes = doCatalogo.filter((m) => normal(m.nome).includes(busca));
        if (opcoes.length === 0 && !podeCriar) return null;
        const rotulo = grupos.length === 1 ? "Qual item" : doGrupo;
        return (
          <div className="grupo" key={grupo}>
            <Rotulo>{rotulo}</Rotulo>
            <div className="categorias" role="group" aria-label={rotulo}>
              {opcoes.map((m) => (
                <button key={m.chave} type="button" className="botao--catalogo botao--item" onClick={() => escolher(m)}>
                  <span aria-hidden="true">{m.emoji}</span>
                  {m.nome}
                </button>
              ))}
              {podeCriar && (
                <button type="button" className="botao--catalogo botao--item botao--item-novo" onClick={() => escolher(generico, { nome: novo })}>
                  <Icone nome="mais" tamanho={16} espessura={2.2} />
                  Criar “{novo}”
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const configuracao = rascunho && (
    <div className="formulario">
      <div className="categorias">
        <button type="button" className="botao--catalogo botao--item" onClick={() => setRascunho(null)}>
          <Icone nome="voltar" tamanho={16} />
          Escolher outro item
        </button>
      </div>
      <CartaoItem
        key={rascunho.base.id}
        item={{ ...rascunho.base, ...rascunho.mudancas }}
        moradores={estado.moradores}
        indicePorId={indicePorId}
        resultado={resultado}
        periodo={estado.periodo}
        ciclos={estado.ciclos}
        corte={estado.corte}
        acoes={{ editarItem: (_id, campo, valor) => setRascunho((r) => ({ ...r, mudancas: { ...r.mudancas, [campo]: valor } })) }}
        modo={modo}
        sozinho
        soConfiguracao
      />
    </div>
  );

  return (
    <div className={`tela ${aba === "adicionar" ? "tela--com-rodape" : ""}`}>
      <CabecalhoDaSecao app={app} secao="Itens" subsecao={rotuloDaAba(abas, aba)} />
      <AbasDePasta opcoes={abas} valor={aba} aoMudar={setAba} rotulo="Itens do conjunto">
        {aba === "adicionados" ? adicionados : configuracao || escolha}
      </AbasDePasta>
      {aba === "adicionar" && <RodapeDeLancar rotulo="Adicionar item" aoLancar={adicionar} pronto={Boolean(rascunho)} />}
    </div>
  );
}
