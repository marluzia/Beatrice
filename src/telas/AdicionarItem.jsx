import { useState } from "react";
import { createPortal } from "react-dom";
import EscolhaComLapis from "../componentes/EscolhaComLapis.jsx";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import RodapeDeLancar from "../componentes/RodapeDeLancar.jsx";
import { Campo, Rotulo, Segmentado } from "../componentes/index.js";
import { mostrarAviso } from "../componentes/Interface.jsx";
import { ListaDeUma } from "../componentes/ListaDePessoas.jsx";
import { campoDoConsumo, criarItem, ehEquipamento, GRUPO_DOS_EQUIPAMENTOS } from "../nucleo/catalogo.js";
import { aceitaItens, deConta, naOrdemDaTela, nomeNaFrase } from "../nucleo/ciclos.js";
import { MEDIDAS, unidadeDoGasto } from "../nucleo/descricaoDoItem.js";
import { normal } from "../nucleo/meses.js";
import { precosDe, UNIDADES_DE_PRECO } from "../nucleo/precos.js";
import { gruposDeItens } from "./EscolherItens.jsx";
import { CampoDeValor } from "./LancarDespesa.jsx";

/** Botões de catálogo em que se marca mais de um. */
function Marcaveis({ rotulo, opcoes, aoAlternar }) {
  return (
    <div className="categorias" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="checkbox"
          aria-checked={o.marcada}
          className="botao--catalogo"
          onClick={() => aoAlternar(o.valor)}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

/** O que é de um item cíclico: de quais contas puxa (ativadas ou não), como se mede e o gasto em cada conta. */
function CamposDoCiclico({ item, mudar, ciclos }) {
  const campo = campoDoConsumo(item);
  const tabela = item[campo] ?? {};
  const contas = naOrdemDaTela(ciclos).filter((c) => aceitaItens(c) || c.id in tabela);
  const escolhidas = contas.filter((c) => c.id in tabela);
  const desativadas = escolhidas.filter((c) => c.ativa === false);
  const medida = MEDIDAS[item.especie];

  const alternarConta = (id) => {
    const { [id]: gasto, ...resto } = tabela;
    mudar({ [campo]: gasto === undefined ? { ...tabela, [id]: "" } : resto });
  };
  /** As contas escolhidas vão junto, sem o número de agora: um total do mês não vira gasto por hora. */
  const trocarMedida = (especie) => {
    if (especie === item.especie) return;
    const alvo = campoDoConsumo({ ...item, especie, origemUso: "fatura" });
    mudar({ especie, origemUso: "fatura", [alvo]: Object.fromEntries(Object.keys(tabela).map((id) => [id, item[alvo]?.[id] ?? ""])) });
  };

  return (
    <>
      <div className="grupo">
        <Rotulo>Puxa de quais contas</Rotulo>
        {item.ciclosLivres ? (
          <Marcaveis
            rotulo="Puxa de quais contas"
            opcoes={contas.map((c) => ({ valor: c.id, rotulo: c.nome || "Conta", marcada: c.id in tabela }))}
            aoAlternar={alternarConta}
          />
        ) : (
          <p className="item-pagador-herdado">{escolhidas.map((c) => `conta ${deConta(c)}`).join(" · ")}</p>
        )}
        {escolhidas.length === 0 && <p className="dica dica--alerta">Escolha de qual conta este item puxa.</p>}
        {desativadas.length > 0 && (
          <p className="dica">
            {desativadas.length === 1
              ? `A conta ${deConta(desativadas[0])} ainda não está ativada.`
              : `As contas ${desativadas.map(deConta).join(" e ")} ainda não estão ativadas.`}
          </p>
        )}
      </div>

      <div className="grupo">
        <Rotulo>Unidade de consumo</Rotulo>
        <Segmentado
          rotuloDoGrupo="Unidade de consumo"
          opcoes={Object.entries(MEDIDAS).map(([valor, m]) => ({ valor, texto: m.nome }))}
          valor={item.especie}
          aoMudar={trocarMedida}
        />
        <span className="ajuda-campo">{medida.ajuda}</span>
      </div>

      {escolhidas.length > 0 && (
        <div className="linha-campos linha-campos--duas">
          {escolhidas.map((c) => (
            <Campo
              key={c.id}
              rotulo={`${medida.gasto} (${nomeNaFrase(c)})`}
              valor={tabela[c.id] ?? ""}
              aoMudar={(v) => mudar({ [campo]: { ...tabela, [c.id]: v } })}
              sufixo={unidadeDoGasto(item.especie, c)}
              placeholder="0"
              rotuloSolto
            />
          ))}
        </div>
      )}
    </>
  );
}

/** O que é de um item avulso: em que unidades se cobra e o preço de cada uma. */
function CamposDoAvulso({ item, mudar }) {
  const precos = precosDe(item);
  const ligadas = UNIDADES_DE_PRECO.filter((u) => u.chave in precos);

  const guardar = (novos) => {
    // O primeiro preço também fica nos campos antigos, que outras telas ainda leem.
    const [primeira] = Object.keys(novos);
    mudar({
      precos: novos,
      valorPorUso: primeira ? novos[primeira] : "",
      ...(primeira === "hora" || primeira === "uso" ? { medida: primeira } : {}),
    });
  };
  const alternar = (chave) =>
    guardar(
      Object.fromEntries(
        UNIDADES_DE_PRECO.filter((u) => (u.chave === chave) !== u.chave in precos).map((u) => [u.chave, precos[u.chave] ?? ""]),
      ),
    );

  return (
    <>
      <div className="grupo">
        <Rotulo>Unidade de consumo</Rotulo>
        <Marcaveis
          rotulo="Unidade de consumo"
          opcoes={UNIDADES_DE_PRECO.map((u) => ({ valor: u.chave, rotulo: u.nome, marcada: u.chave in precos }))}
          aoAlternar={alternar}
        />
        {ligadas.length === 0 ? (
          <p className="dica dica--alerta">Marque pelo menos uma unidade: mês, dia, hora ou uso.</p>
        ) : (
          <span className="ajuda-campo">Marque as unidades em que o item é cobrado. Cada registro diz em qual delas foi.</span>
        )}
      </div>
      {ligadas.map((u) => (
        <CampoDeValor key={u.chave} rotulo={u.custa} valor={precos[u.chave]} aoMudar={(v) => guardar({ ...precos, [u.chave]: v })} />
      ))}
    </>
  );
}

const CamposDoItem = ({ item, mudar, ciclos }) =>
  ehEquipamento(item) ? <CamposDoAvulso item={item} mudar={mudar} /> : <CamposDoCiclico item={item} mudar={mudar} ciclos={ciclos} />;

/**
 * A ficha de um item que já existe, em Editar item: o nome e as
 * características, num rascunho. Nada muda no conjunto até salvar.
 */
export function FormularioDeEditarItem({ app, item: original, aoSalvar }) {
  const [item, setItem] = useState(original);
  const mudar = (m) => setItem((x) => ({ ...x, ...m }));
  const pronto = Boolean(item.nome?.trim());
  return (
    <>
      <div className="formulario formulario--classico">
        <Campo rotulo="Nome" valor={item.nome ?? ""} aoMudar={(nome) => mudar({ nome })} texto rotuloSolto />
        <CamposDoItem item={item} mudar={mudar} ciclos={app.estado.ciclos} />
      </div>
      <RodapeDeLancar
        rotulo="Salvar edição"
        aoLancar={() => (pronto ? aoSalvar({ ...item, nome: item.nome.trim() }) : mostrarAviso("Escreva o nome do item."))}
        pronto={pronto}
      />
    </>
  );
}

/** O valor, na lista, do tipo que a pessoa criou pela busca. */
const CRIADO = "__criado";

/**
 * Adicionar item, no mesmo modal e com as mesmas peças de Lançar despesa: a
 * escolha Avulso | Cíclico (só onde há avulsos), o tipo, do catálogo, o nome e
 * o que ele gasta ou custa. O item só entra no conjunto ao confirmar, e não
 * precisa de conta de luz ou água ativada. `avulso` abre já no avulso.
 */
export default function AdicionarItem({ app, avulso = false, aoAdicionar, aoFechar }) {
  const { estado, modo, acoes } = app;
  const grupos = gruposDeItens(estado, modo);
  const tipoDe = (g) => (g.grupo === GRUPO_DOS_EQUIPAMENTOS ? "avulso" : "ciclico");
  const doTipo = (tipo) => grupos.find((g) => tipoDe(g) === tipo) ?? grupos[0];
  const emBranco = (modelo) => criarItem(modelo, estado.moradores.map((m) => m.id));

  const [tipo, setTipo] = useState(avulso ? "avulso" : "ciclico");
  const { generico, modelos } = doTipo(tipo);
  // Sem item escolhido, a ficha já vem inteira, com o genérico por baixo.
  const [modelo, setModelo] = useState(null);
  const [nome, setNome] = useState("");
  // O nome que veio do tipo (enquanto for ele, acompanha a troca) e o tipo criado pela busca.
  const [sugerido, setSugerido] = useState("");
  const [criado, setCriado] = useState(null);
  const [base, setBase] = useState(() => emBranco(generico));
  const [mudancas, setMudancas] = useState({});
  const item = { ...base, ...mudancas };

  /** Sem emoji: o nome do tipo, a não ser que a pessoa já tenha escrito outro. */
  const sugerirNome = (texto) => {
    if (!nome.trim() || nome === sugerido) setNome(texto);
    setSugerido(texto);
  };
  const trocarModelo = (novo, daqui) => {
    setModelo(novo);
    setCriado(null);
    setBase(emBranco(novo ?? daqui));
    setMudancas({});
  };
  const trocarTipo = (novo) => {
    if (novo === tipo) return;
    setTipo(novo);
    sugerirNome("");
    trocarModelo(null, doTipo(novo).generico);
  };
  const escolher = (chave) => {
    const novo = [...modelos, generico].find((m) => m.chave === chave);
    sugerirNome(novo.chave === "livre" ? "" : novo.nome);
    trocarModelo(novo);
  };
  const criar = (escrito) => {
    sugerirNome(escrito);
    trocarModelo(generico);
    setCriado(escrito);
  };

  const final = nome.trim() || criado || modelo?.nome || "";
  const repetido = final !== "" && grupos.some((g) => g.itens.some((i) => normal(i.nome) === normal(final)));
  const adicionar = () => {
    if (!final) return mostrarAviso("Escolha o tipo ou escreva o nome.");
    acoes.adicionarItem(modelo ?? generico, { ...mudancas, nome: final });
    aoAdicionar(final);
  };

  // O genérico dos aparelhos ("Outro aparelho") fecha a lista; o dos avulsos já está entre os modelos.
  const opcoes = [
    ...(criado ? [{ chave: CRIADO, emoji: generico.emoji, nome: criado }] : []),
    ...modelos,
    ...(modelos.includes(generico) ? [] : [generico]),
  ];

  return createPortal(
    <FolhaDeLancamento titulo="Adicionar item" aoFechar={aoFechar}>
      <div className="tela tela--com-rodape">
        {grupos.length > 1 && (
          <EscolhaComLapis
            opcoes={[
              { valor: "avulso", rotulo: "Avulso" },
              { valor: "ciclico", rotulo: "Cíclico" },
            ]}
            valor={tipo}
            aoMudar={trocarTipo}
            rotulo="Tipo de item"
          />
        )}
        <div className="formulario formulario--classico">
          <div className="grupo">
            <Rotulo>Tipo</Rotulo>
            <ListaDeUma
              rotulo="Tipo"
              opcoes={opcoes.map((m) => ({ valor: m.chave, rotulo: `${m.emoji} ${m.nome}` }))}
              valor={criado ? CRIADO : modelo?.chave ?? null}
              convite="Escolha ou crie um novo"
              aoMudar={(chave) => chave !== CRIADO && escolher(chave)}
              aoCriar={criar}
            />
          </div>
          <Campo rotulo="Nome" valor={nome} aoMudar={setNome} texto rotuloSolto />
          {repetido && <p className="dica">O conjunto já tem um item com o nome {final}.</p>}
          <CamposDoItem item={item} mudar={(m) => setMudancas((x) => ({ ...x, ...m }))} ciclos={estado.ciclos} />
        </div>
        <RodapeDeLancar rotulo="Adicionar item" aoLancar={adicionar} pronto={final !== ""} />
      </div>
    </FolhaDeLancamento>,
    document.body,
  );
}
