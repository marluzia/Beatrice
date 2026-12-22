import { useEffect, useId, useRef, useState } from "react";
import Icone from "./Icone.jsx";
import { Avatar } from "./Interface.jsx";
import { nomeOu } from "../nucleo/formato.js";

const normal = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** O quadradinho (ou a bolinha, numa escolha só) de cada linha. */
function Marca({ ligada, redonda = false }) {
  return (
    <span
      className={`lista-de-pessoas__marca ${redonda ? "lista-de-pessoas__marca--redonda" : ""} ${ligada ? "lista-de-pessoas__marca--ligada" : ""}`}
      aria-hidden="true"
    >
      {ligada && <Icone nome="check" tamanho={14} espessura={2.6} />}
    </span>
  );
}

/**
 * O campo que é lista e busca ao mesmo tempo: fechado, mostra o que está
 * escolhido; tocar nele abre as opções, e o que se escreve ali mesmo filtra a
 * lista. As setas andam pelas opções, o Enter escolhe e o Esc fecha só a lista.
 *
 *  · texto         o escolhido, como aparece no campo fechado
 *  · convite       o que o campo diz quando está vazio
 *  · linhasDe      (termo) → as linhas: { chave, conteudo, ligada, aoEscolher },
 *                  com `topo` (fica fora da janela que rola), `criar` ou
 *                  `impedida` (esmaecida: tocar só chama `aoEscolher`, que avisa)
 *  · varias        escolher não fecha a lista: marca e desmarca
 */
function CampoComLista({ rotulo, texto, convite, antes = null, linhasDe, semNada, varias = false }) {
  const [aberta, setAberta] = useState(false);
  const [termo, setTermo] = useState("");
  const [atual, setAtual] = useState(-1);
  const caixa = useRef(null);
  const campo = useRef(null);
  const id = useId();

  const abrir = () => {
    if (aberta) return;
    setTermo("");
    setAtual(-1);
    setAberta(true);
  };
  const fechar = () => {
    setAberta(false);
    setTermo("");
    setAtual(-1);
    // Sem o foco, o teclado do celular desce, e tocar de novo reabre a lista.
    campo.current?.blur();
  };

  // Tocar fora fecha a lista.
  useEffect(() => {
    if (!aberta) return undefined;
    const fora = (e) => {
      if (caixa.current && !caixa.current.contains(e.target)) fechar();
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberta]);

  const linhas = aberta ? linhasDe(termo.trim()) : [];
  const topo = linhas.filter((l) => l.topo);
  const rolo = linhas.filter((l) => !l.topo);

  // A opção em que as setas estão fica sempre à vista.
  useEffect(() => {
    if (atual >= 0) document.getElementById(`${id}-${atual}`)?.scrollIntoView?.({ block: "nearest" });
  }, [atual, id]);

  const escolher = (linha) => {
    linha.aoEscolher();
    if (linha.impedida) return undefined;
    if (!varias) return fechar();
    setTermo("");
    setAtual(-1);
  };

  const teclas = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberta) return abrir();
      const passo = e.key === "ArrowDown" ? 1 : -1;
      setAtual((n) => Math.max(0, Math.min(linhas.length - 1, n + passo)));
    } else if (e.key === "Enter" && aberta) {
      e.preventDefault();
      const linha = linhas[atual] ?? (termo.trim() ? linhas[0] : null);
      if (linha) escolher(linha);
    } else if (e.key === "Escape" && aberta) {
      // Fecha só a lista, não o modal em que ela está.
      e.nativeEvent.stopPropagation();
      fechar();
    } else if (e.key === "Tab" && aberta) {
      setAberta(false);
      setTermo("");
    }
  };

  const linhaDaLista = (l) => {
    const n = linhas.indexOf(l);
    return (
      <button
        key={l.chave}
        id={`${id}-${n}`}
        type="button"
        role="option"
        tabIndex={-1}
        aria-selected={Boolean(l.ligada)}
        aria-disabled={l.impedida || undefined}
        className={`lista-de-pessoas__opcao ${l.topo ? "lista-de-pessoas__opcao--topo" : ""} ${l.criar ? "lista-de-pessoas__criar" : ""} ${l.impedida ? "lista-de-pessoas__opcao--impedida" : ""} ${n === atual ? "lista-de-pessoas__opcao--atual" : ""}`}
        onClick={() => escolher(l)}
      >
        {l.conteudo}
        {!l.criar && !l.impedida && <Marca ligada={l.ligada} redonda={!varias} />}
      </button>
    );
  };

  return (
    <div className={`lista-de-pessoas ${aberta ? "lista-de-pessoas--aberta" : ""}`} ref={caixa}>
      <div className="caixa lista-de-pessoas__caixa" onClick={() => campo.current?.focus()}>
        {antes}
        <input
          ref={campo}
          type="text"
          className="lista-de-pessoas__campo"
          role="combobox"
          aria-label={rotulo}
          aria-haspopup="listbox"
          aria-expanded={aberta}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={atual >= 0 ? `${id}-${atual}` : undefined}
          autoComplete="off"
          value={aberta ? termo : texto}
          placeholder={(aberta && texto) || convite}
          onFocus={abrir}
          onClick={abrir}
          onChange={(e) => {
            setAberta(true);
            setTermo(e.target.value);
            setAtual(-1);
          }}
          onKeyDown={teclas}
        />
        <button
          type="button"
          className="lista-de-pessoas__seta"
          tabIndex={-1}
          aria-hidden="true"
          // Sem mexer no foco: o toque na seta só abre ou fecha.
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            if (aberta) fechar();
            else campo.current?.focus();
          }}
        >
          <Icone nome="baixo" tamanho={20} />
        </button>
      </div>

      {aberta && (
        <div
          className="lista-de-pessoas__lista"
          id={id}
          role="listbox"
          aria-label={rotulo}
          aria-multiselectable={varias}
          // O foco continua no campo ao tocar numa opção.
          onMouseDown={(e) => e.preventDefault()}
        >
          {topo.map(linhaDaLista)}
          <div className="lista-de-pessoas__rolo">
            {rolo.length === 0 && <p className="lista-de-pessoas__vazio">{semNada}</p>}
            {rolo.map(linhaDaLista)}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * "Quem pagou" e "Quem divide" como um campo que abre a lista das pessoas;
 * escrever nele acha a pessoa pelo nome.
 *
 *  · várias (padrão)  marca e desmarca cada um. No topo, "Selecionar todos":
 *                     ligar marca todo mundo; desligar em seguida desmarca
 *                     todo mundo. A lista fica aberta até tocar fora dela.
 *  · uma              só uma pessoa (quem pagou). No topo, "Ninguém". Escolher
 *                     alguém fecha a lista.
 *
 * As pessoas rolam numa janela do tamanho de três.
 */
export default function ListaDePessoas({ pessoas, indicePorId = {}, selecionados = [], aoMudar, uma = false, rotulo = "Pessoas" }) {
  const marcados = new Set(selecionados.filter(Boolean));
  const todos = pessoas.length > 0 && pessoas.every((m) => marcados.has(m.id));
  const gente = pessoas.map((m, i) => {
    const indice = indicePorId[m.id] ?? i;
    return { id: m.id, indice, nome: nomeOu(m.nome, indice) };
  });
  const escolhidos = gente.filter((p) => marcados.has(p.id));
  const resumo =
    escolhidos.length === 0
      ? "Ninguém"
      : !uma && todos && pessoas.length > 1
        ? `Todos · ${pessoas.length}`
        : escolhidos.map((p) => p.nome).join(", ");

  const alternar = (id) => {
    if (uma) return aoMudar(marcados.has(id) ? [] : [id]);
    aoMudar(marcados.has(id) ? selecionados.filter((x) => x !== id) : [...selecionados, id]);
  };

  const nome = (texto) => <span className="lista-de-pessoas__nome">{texto}</span>;
  const linhasDe = (termo) => {
    const busca = normal(termo);
    const topo = uma
      ? { chave: "ninguem", topo: true, ligada: marcados.size === 0, conteudo: nome("Ninguém"), aoEscolher: () => aoMudar([]) }
      : {
          chave: "todos",
          topo: true,
          ligada: todos,
          conteudo: nome("Selecionar todos"),
          aoEscolher: () => aoMudar(todos ? [] : pessoas.map((m) => m.id)),
        };
    return [
      // Procurando alguém, só as pessoas.
      ...(busca ? [] : [topo]),
      ...gente
        .filter((p) => normal(p.nome).includes(busca))
        .map((p) => ({
          chave: p.id,
          ligada: marcados.has(p.id),
          conteudo: (
            <>
              <Avatar nome={p.nome} indice={p.indice} tamanho={28} />
              {nome(p.nome)}
            </>
          ),
          aoEscolher: () => alternar(p.id),
        })),
    ];
  };

  return (
    <CampoComLista
      rotulo={rotulo}
      texto={resumo}
      convite="Escreva o nome"
      semNada="Ninguém com esse nome."
      varias={!uma}
      linhasDe={linhasDe}
      antes={
        <span className="lista-de-pessoas__rostos" aria-hidden="true">
          {escolhidos.slice(0, 4).map((p) => (
            <Avatar key={p.id} nome={p.nome} indice={p.indice} tamanho={24} />
          ))}
        </span>
      }
    />
  );
}

/**
 * Para quem só sabe alternar uma pessoa de cada vez (o dia fora, a estadia):
 * chama `alternar` para cada uma que entrou ou saiu da lista.
 */
export function porDiferenca(antes, depois, alternar) {
  const a = new Set(antes);
  const d = new Set(depois);
  for (const id of new Set([...a, ...d])) if (a.has(id) !== d.has(id)) alternar(id);
}

/**
 * O mesmo campo, para escolher uma coisa só que não é gente (a categoria de
 * uma despesa, o tipo de um item). Com `aoCriar`, o que foi escrito e não
 * existe vira uma opção nova ("+ Criar …"). A opção com `impedida` (um texto
 * curto, "incompleto") aparece esmaecida e não se escolhe: tocar nela chama
 * `aoImpedir` com o valor.
 */
export function ListaDeUma({ opcoes, valor, aoMudar, rotulo, aoCriar = null, aoImpedir = null, convite = aoCriar ? "Busque ou crie uma nova" : "Escolher" }) {
  const escolhida = opcoes.find((o) => o.valor === valor) ?? null;

  const linhasDe = (termo) => {
    const busca = normal(termo);
    const existe = opcoes.some((o) => normal(o.rotulo).replace(/^\P{L}+/u, "") === busca);
    return [
      ...opcoes
        .filter((o) => normal(o.rotulo).includes(busca))
        .map((o) => ({
          chave: o.valor,
          ligada: o.valor === valor,
          impedida: Boolean(o.impedida),
          conteudo: (
            <>
              <span className="lista-de-pessoas__nome">{o.rotulo}</span>
              {o.impedida && <span className="lista-de-pessoas__motivo">{o.impedida}</span>}
            </>
          ),
          aoEscolher: () => (o.impedida ? aoImpedir?.(o.valor) : aoMudar(o.valor)),
        })),
      ...(aoCriar && busca && !existe
        ? [
            {
              chave: "+criar",
              criar: true,
              conteudo: (
                <>
                  <Icone nome="mais" tamanho={18} espessura={2.2} />
                  <span className="lista-de-pessoas__nome">Criar “{termo}”</span>
                </>
              ),
              aoEscolher: () => aoCriar(termo),
            },
          ]
        : []),
    ];
  };

  return <CampoComLista rotulo={rotulo} texto={escolhida?.rotulo ?? ""} convite={convite} semNada="Nada com esse nome." linhasDe={linhasDe} />;
}
