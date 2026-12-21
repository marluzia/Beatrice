import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import Rotulo from "../componentes/Rotulo.jsx";
import { GRUPO_DOS_EQUIPAMENTOS, itensPorGrupo, modeloPorChave } from "../nucleo/catalogo.js";
import { porNome } from "../nucleo/formato.js";
import { normal } from "../nucleo/meses.js";
import { GRUPOS_DA_SECAO } from "../passos/secoes.js";

/** Os modelos genéricos: o item criado com nome próprio nasce de um deles. */
const GENERICOS = ["livre", "equipamento"];

/**
 * Os grupos de itens do conjunto (na Multi, Avulsos e Cíclicos), cada um com
 * os modelos do catálogo que viram botão, o genérico de que nasce um item
 * criado com nome próprio e os itens que o conjunto já tem, com o emoji.
 * "Outro aparelho" não vira botão: no lugar dele, cria-se o item com o nome.
 */
export function gruposDeItens(estado, modo) {
  return itensPorGrupo(estado.itens, modo, true)
    .filter((g) => GRUPOS_DA_SECAO.aparelhos.includes(g.grupo))
    .map(({ grupo, modelos, itens }) => {
      const generico = modelos.find((m) => GENERICOS.includes(m.chave));
      return {
        grupo,
        rotulo: grupo === GRUPO_DOS_EQUIPAMENTOS ? "Avulsos, fora das faturas" : "Cíclicos, saem das faturas",
        generico,
        modelos: modelos.filter((m) => m.chave !== "livre"),
        itens: itens.map((i) => ({ ...i, nome: i.nome?.trim() || "Item", emoji: modeloPorChave(i.modelo)?.emoji ?? generico.emoji })),
      };
    })
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}

/**
 * A etapa Itens da criação: cada item é um botão com emoji, que se marca (e
 * entra no conjunto) ou desmarca (e sai). A busca filtra os botões, e o que
 * foi escrito e não existe vira um item novo ("+ Criar …"), como nas
 * categorias. Na Multi são dois grupos: Avulsos (os equipamentos) e
 * Cíclicos (os das faturas), em ordem alfabética.
 */
export default function EscolherItens({ app }) {
  const { estado, modo, acoes } = app;
  const [termo, setTermo] = useState("");
  const novo = termo.trim();
  const busca = normal(novo);

  const grupos = gruposDeItens(estado, modo).map(({ modelos, itens, ...g }) => {
    const doCatalogo = modelos.map((modelo) => ({
      modelo,
      nome: modelo.nome,
      emoji: modelo.emoji,
      item: itens.find((i) => i.modelo === modelo.chave && i.nome === modelo.nome) ?? null,
    }));
    const criados = itens
      .filter((i) => !doCatalogo.some((o) => o.item === i))
      .map((item) => ({ modelo: null, nome: item.nome, emoji: item.emoji, item }));
    return { ...g, opcoes: [...doCatalogo, ...criados].sort(porNome) };
  });

  const podeCriar = novo !== "" && !grupos.some((g) => g.opcoes.some((o) => normal(o.nome) === busca));

  // Marcado ou criado, a busca esvazia e todos os botões voltam.
  const alternar = (o) => {
    if (o.item) acoes.removerItem(o.item.id);
    else acoes.adicionarItem(o.modelo);
    setTermo("");
  };
  const criar = (generico) => {
    acoes.adicionarItem(generico, { nome: novo });
    setTermo("");
  };
  /** Enter: marca o item com esse nome; sem nenhum, cria (com dois grupos, a pessoa escolhe em qual). */
  const confirmar = () => {
    const achada = grupos.flatMap((g) => g.opcoes).find((o) => normal(o.nome) === busca);
    if (achada && !achada.item) alternar(achada);
    else if (podeCriar && grupos.length === 1) criar(grupos[0].generico);
  };

  return (
    <div className="formulario">
      <label className="busca">
        <Icone nome="busca" tamanho={22} />
        <input
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && confirmar()}
          placeholder="Busque ou crie um novo"
          aria-label="Buscar item"
        />
      </label>

      {grupos.map(({ grupo, rotulo: doGrupo, generico, opcoes }) => {
        const visiveis = opcoes.filter((o) => normal(o.nome).includes(busca));
        if (visiveis.length === 0 && !podeCriar) return null;
        const rotulo = grupos.length === 1 ? "Itens" : doGrupo;
        return (
          <div className="grupo" key={grupo}>
            <Rotulo>{rotulo}</Rotulo>
            <div className="categorias" role="group" aria-label={rotulo}>
              {visiveis.map((o) => (
                <button
                  key={o.item?.id ?? o.modelo.chave}
                  type="button"
                  role="checkbox"
                  aria-checked={Boolean(o.item)}
                  aria-label={o.nome}
                  className="botao--catalogo botao--item"
                  onClick={() => alternar(o)}
                >
                  <span aria-hidden="true">{o.emoji}</span>
                  {o.nome}
                </button>
              ))}
              {podeCriar && (
                <button type="button" className="botao--catalogo botao--item botao--item-novo" onClick={() => criar(generico)}>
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
}
