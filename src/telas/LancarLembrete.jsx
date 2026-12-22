import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { Campo, CampoData } from "../componentes/index.js";
import ListaDePessoas from "../componentes/ListaDePessoas.jsx";
import EscolhaComLapis, { MarcaComLapis } from "../componentes/EscolhaComLapis.jsx";
import RodapeDeLancar from "../componentes/RodapeDeLancar.jsx";
import AvisoDeSucesso from "../componentes/AvisoDeSucesso.jsx";
import { mostrarAviso } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { novoId } from "../nucleo/formato.js";
import { MAXIMO_DO_LEMBRETE } from "../nucleo/lembretes.js";

const listaEmBranco = (data = null, fixado = false) => ({ titulo: "", novo: "", itens: [], data, pessoas: [], fixado });
const notaEmBranco = (data = null, fixado = false) => ({ texto: "", data, pessoas: [], fixado });

/** O rascunho de um lembrete que já existe (para editar). */
export const rascunhoDoLembrete = (l) => ({
  ...(l.tipo === "lista"
    ? { titulo: l.titulo ?? "", novo: "", itens: (l.itens ?? []).map((x) => ({ ...x })) }
    : { texto: l.texto ?? "" }),
  data: l.data ?? null,
  pessoas: [...(l.pessoas ?? [])],
  fixado: l.fixado === true,
});

/**
 * O que todo lembrete tem além do conteúdo: a data agendada (a da agenda e da
 * notificação; sem ela, vale o dia do lançamento), as pessoas marcadas e se
 * ele vai fixado no quadro do painel (sem fixar, é só a notificação).
 */
export function CamposDoLembrete({ rascunho, setRascunho, estado, indicePorId }) {
  return (
    <>
      <CampoData
        rotulo="Data agendada (opcional)"
        valor={rascunho.data ?? null}
        aoMudar={(v) => setRascunho((r) => ({ ...r, data: v }))}
        etiqueta="Data agendada do lembrete"
        podeLimpar
      />
      {estado.moradores.length > 0 && (
        <div className="grupo">
          <span className="rotulo">Marcar pessoas (opcional)</span>
          <ListaDePessoas
            rotulo="Pessoas marcadas"
            pessoas={estado.moradores}
            indicePorId={indicePorId}
            selecionados={rascunho.pessoas ?? []}
            aoMudar={(sel) => setRascunho((r) => ({ ...r, pessoas: sel }))}
          />
        </div>
      )}
      <MarcaComLapis marcada={Boolean(rascunho.fixado)} aoMudar={(v) => setRascunho((r) => ({ ...r, fixado: v }))}>
        Fixar no quadro
      </MarcaComLapis>
    </>
  );
}

/** Os itens da lista, com o que estiver escrito no campo de novo item. */
export const itensDaLista = (lista) => [
  ...lista.itens,
  ...(lista.novo.trim() ? [{ id: novoId("li"), texto: lista.novo.trim(), feito: false }] : []),
];

/** Nome e itens de uma lista, a data agendada e as pessoas marcadas. */
export function CamposDaLista({ lista, setLista, estado, indicePorId }) {
  const somarItem = () => {
    const texto = lista.novo.trim();
    if (!texto) return;
    setLista((l) => ({ ...l, novo: "", itens: [...l.itens, { id: novoId("li"), texto, feito: false }] }));
  };
  return (
    <div className="formulario formulario--classico">
      <Campo rotulo="Nome da lista" valor={lista.titulo} aoMudar={(v) => setLista((l) => ({ ...l, titulo: v }))} texto rotuloSolto maxLength={MAXIMO_DO_LEMBRETE} />
      <div className="grupo">
        <span className="rotulo">Itens</span>
        {lista.itens.length > 0 && (
          <div className="fichas-da-lista">
            {lista.itens.map((x) => (
              <button
                key={x.id}
                type="button"
                className={`ficha-da-lista ${x.feito ? "ficha-da-lista--feita" : ""}`}
                aria-label={`Tirar ${x.texto}`}
                onClick={() => setLista((l) => ({ ...l, itens: l.itens.filter((y) => y.id !== x.id) }))}
              >
                {x.texto} ×
              </button>
            ))}
          </div>
        )}
        <div className="convidar convidar--lista">
          <input
            className="caixa caixa--texto caixa--compacta"
            value={lista.novo}
            onChange={(e) => setLista((l) => ({ ...l, novo: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && somarItem()}
            maxLength={MAXIMO_DO_LEMBRETE}
            aria-label="Novo item da lista"
          />
          <button type="button" className="icone-botao icone-botao--cheio" onClick={somarItem} aria-label="Somar item">
            <Icone nome="mais" tamanho={20} espessura={2} />
          </button>
        </div>
      </div>
      <CamposDoLembrete rascunho={lista} setRascunho={setLista} estado={estado} indicePorId={indicePorId} />
    </div>
  );
}

/** O texto da nota, a data agendada e as pessoas marcadas. (Quem se vincula a uma nota é o registro.) */
export function CamposDaNota({ nota, setNota, estado, indicePorId }) {
  return (
    <div className="formulario formulario--classico">
      <label className="campo-novo">
        <span className="rotulo">Nota</span>
        <textarea
          className="caixa caixa--texto caixa--area"
          rows={4}
          value={nota.texto}
          onChange={(e) => setNota((n) => ({ ...n, texto: e.target.value }))}
          maxLength={MAXIMO_DO_LEMBRETE}
          aria-label="Texto da nota"
        />
      </label>
      <CamposDoLembrete rascunho={nota} setRascunho={setNota} estado={estado} indicePorId={indicePorId} />
    </div>
  );
}

/**
 * Lançar lembretes: a escolha Lista | Nota (riscada pelo lápis) e o
 * formulário de cada uma. Como em
 * Lançar despesas, depois de lançar só aparece o aviso de sucesso; o que foi
 * lançado se confere em Ver lembretes.
 */
export default function LancarLembrete({ app, rota }) {
  const { estado, acoes, ir, indicePorId } = app;
  // A nota vem marcada; a lista só quando pedida.
  const [tipo, setTipo] = useState(rota?.tipo === "lista" ? "lista" : "nota");
  const fixar = rota?.fixado === true;
  const [lista, setLista] = useState(() => listaEmBranco(rota?.data ?? null, fixar));
  const [nota, setNota] = useState(() => notaEmBranco(rota?.data ?? null, fixar));
  const [lancados, setLancados] = useState(0);

  const lancar = () => {
    if (tipo === "lista") {
      const itens = itensDaLista(lista);
      if (!lista.titulo.trim() && itens.length === 0) return mostrarAviso("Dê um nome à lista ou escreva um item.");
      acoes.adicionarLembrete("lista", { titulo: lista.titulo.trim(), itens, data: lista.data ?? null, pessoas: lista.pessoas, fixado: Boolean(lista.fixado) });
      setLista(listaEmBranco(null, fixar));
    } else {
      if (!nota.texto.trim()) return mostrarAviso("Escreva a nota.");
      acoes.adicionarLembrete("nota", { texto: nota.texto.trim(), data: nota.data ?? null, pessoas: nota.pessoas, fixado: Boolean(nota.fixado) });
      setNota(notaEmBranco(null, fixar));
    }
    setLancados((n) => n + 1);
  };

  return (
    <div className="tela tela--com-rodape">
      <CabecalhoDaSecao app={app} secao="Lançar lembretes" subsecao={tipo === "lista" ? "Lista" : "Nota"} />

      {lancados > 0 && (
        <AvisoDeSucesso key={lancados}>
          Sucesso. Confira em{" "}
          <button type="button" className="link-sublinhado" onClick={() => ir("ver", { simbolo: "lembretes" })}>
            Ver lembretes
          </button>
          .
        </AvisoDeSucesso>
      )}

      <EscolhaComLapis
        opcoes={[
          { valor: "lista", rotulo: "Lista" },
          { valor: "nota", rotulo: "Nota" },
        ]}
        valor={tipo}
        aoMudar={setTipo}
        rotulo="Tipo de lembrete"
      />

      {tipo === "lista" ? (
        <CamposDaLista lista={lista} setLista={setLista} estado={estado} indicePorId={indicePorId} />
      ) : (
        <CamposDaNota nota={nota} setNota={setNota} estado={estado} indicePorId={indicePorId} />
      )}

      <RodapeDeLancar
        rotulo={tipo === "lista" ? "Lançar lista" : "Lançar nota"}
        aoLancar={lancar}
        pronto={tipo === "lista" ? Boolean(lista.titulo.trim()) || itensDaLista(lista).length > 0 : Boolean(nota.texto.trim())}
      />
    </div>
  );
}
