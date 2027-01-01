import { useState } from "react";
import { Campo, Rotulo } from "../componentes/index.js";
import { MarcaComLapis } from "../componentes/EscolhaComLapis.jsx";
import { Avatar, centavosEmDinheiro, mostrarAviso } from "../componentes/Interface.jsx";
import ListaDePessoas, { ListaDeUma } from "../componentes/ListaDePessoas.jsx";
import TecladoDeDivisao, { regraDaDespesa, UNICO } from "../componentes/TecladoDeDivisao.jsx";
import { TabelaDeclarada } from "../passos/CartaoItem.jsx";
import QuemPagou from "../passos/QuemPagou.jsx";
import { categoriaPorChave, categoriasDoConjunto, OUTRAS, rotuloDaCategoria } from "../nucleo/categorias.js";
import { ciclosLigados, divisaoDoCiclo } from "../nucleo/ciclos.js";
import { dividirEntrada, doConjunto, somaDosItens } from "../nucleo/entrada.js";
import { num } from "../nucleo/formato.js";
import { modoDoConjunto } from "../nucleo/modos.js";
import { comoSeDivide, listaEmFrase, nomeDe } from "../nucleo/resumo.js";
import { LinhaMarcavel } from "./Acertos.jsx";
import { CampoDeValor } from "./LancarDespesa.jsx";

const REPETEM = ["igual", "cotas", "porcentagem"];
export function contaSalva(estado) {
  if (modoDoConjunto(estado).faturas === false) return null;
  const c = ciclosLigados(estado).find((x) => x.recurso === "kwh");
  if (!c) return null;
  const existe = (id) => estado.moradores.some((m) => m.id === id);
  const pagador = c.pagoPor ?? c.anterior?.pagoPor;
  const quem = (c.participantes ?? []).filter(existe);
  return {
    ...(existe(pagador) ? { pagoPor: pagador } : {}),
    ...(quem.length > 0 ? { participantes: quem } : {}),
    rateio: divisaoDoCiclo(c) === "registros" ? "registros" : c.rateio ?? "igual",
    cotas: c.cotas ?? {},
    porcentagens: c.porcentagens ?? {},
  };
}

const mesmaGente = (a, b) => a.length === b.length && a.every((id) => b.includes(id));
const emReais = (centavos) => (centavos / 100).toFixed(2).replace(".", ",");

export const gente = (estado, ids) =>
  ids.length === 0 ? "ninguém" : ids.length === estado.moradores.length ? "todos" : listaEmFrase(ids.map((id) => nomeDe(estado, id)));

export function RodapeDaEntrada({ voltar = "Voltar", aoVoltar, rotulo, aoSeguir, pronto = true }) {
  return (
    <div className="rodape-fixo rodape-fixo--com-cancelar">
      <button type="button" className="botao botao--fantasma" onClick={aoVoltar}>
        {voltar}
      </button>
      <button type="button" className={`botao botao--largo ${pronto ? "" : "botao--esmaecido"}`} aria-disabled={!pronto} onClick={aoSeguir}>
        {rotulo}
      </button>
    </div>
  );
}

export function Partes({ estado, partes, indicePorId }) {
  return (
    <section className="entrada__bloco" aria-label="Quanto cabe a cada um">
      <p className="rotulo-secao">Quanto cabe a cada um</p>
      <div className="cartao-lista">
        {estado.moradores
          .filter((m) => partes[m.id] > 0)
          .map((m) => (
            <div key={m.id} className="entrada__parte">
              <Avatar nome={nomeDe(estado, m.id)} indice={indicePorId[m.id]} tamanho={28} />
              <span>{nomeDe(estado, m.id)}</span>
              <strong>{centavosEmDinheiro(partes[m.id])}</strong>
            </div>
          ))}
      </div>
    </section>
  );
}

function EditorDoItem({ item, estado, indicePorId, participantes, oQue, aoSalvar, aoFechar }) {
  const [r, setR] = useState({ nome: item.nome, valor: emReais(item.valor), categoria: item.categoria, quem: item.quem ?? participantes });
  const mudar = (campo, valor) => setR((x) => ({ ...x, [campo]: valor }));
  const categorias = [...categoriasDoConjunto(estado), OUTRAS];
  const pronto = () => {
    const valor = Math.round(num(r.valor) * 100);
    if (!(valor > 0)) return mostrarAviso("Escreva o valor.");
    if (r.quem.length === 0) return mostrarAviso("Marque quem divide.");
    aoSalvar({
      nome: r.nome.trim() || item.nome,
      valor,
      categoria: r.categoria,
      quem: mesmaGente(r.quem, participantes) ? null : r.quem,
      conferir: false,
    });
  };
  return (
    <div className="entrada__editor" role="group" aria-label={`Editar ${item.nome}`}>
      <CampoDeValor rotulo="Valor" valor={r.valor} aoMudar={(v) => mudar("valor", v)} />
      <Campo rotulo="Nome" valor={r.nome} aoMudar={(v) => mudar("nome", v)} texto rotuloSolto />
      <div className="grupo">
        <Rotulo>Categoria</Rotulo>
        <ListaDeUma
          rotulo="Categoria"
          opcoes={categorias.map((c) => ({ valor: c.chave ?? "", rotulo: rotuloDaCategoria(c) }))}
          valor={categoriaPorChave(estado, r.categoria)?.chave ?? ""}
          aoMudar={(v) => mudar("categoria", v || null)}
        />
      </div>
      <div className="grupo">
        <Rotulo>Quem divide {oQue}</Rotulo>
        <ListaDePessoas rotulo={`Quem divide ${oQue}`} pessoas={estado.moradores} indicePorId={indicePorId} selecionados={r.quem} aoMudar={(v) => mudar("quem", v)} />
      </div>
      <div className="entrada__botoes">
        <button type="button" className="ver-mais" onClick={() => aoSalvar({ fora: true, conferir: false })}>
          Não é do conjunto
        </button>
        <button type="button" className="ver-mais" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="botao botao--pequeno" onClick={pronto}>
          Pronto
        </button>
      </div>
    </div>
  );
}

export default function RevisaoDaEntrada({ doc, conjunto, indicePorId, aoVoltar, aoLancar }) {
  const { estado, eu } = conjunto;
  const todos = estado.moradores.map((m) => m.id);
  const [itens, setItens] = useState(() => [...doc.itens].sort((a, b) => Number(Boolean(b.conferir)) - Number(Boolean(a.conferir))));
  const salva = doc.tipo === "conta" ? contaSalva(estado) : null;
  const [geral, setGeral] = useState({ pagoPor: eu ?? null, participantes: todos, rateio: "igual", cotas: {}, porcentagens: {}, ...salva });
  const [mudando, setMudando] = useState(!geral.pagoPor);
  const [aberto, setAberto] = useState(null);
  const [varios, setVarios] = useState(null);

  const doBanco = doc.tipo === "banco";
  const coisa = doBanco ? ["despesa", "despesas", "esta despesa"] : ["item", "itens", "este item"];
  const contar = (n) => `${n} ${n === 1 ? coisa[0] : coisa[1]}`;
  const valendo = doConjunto(itens);
  const total = somaDosItens(valendo);
  const lido = somaDosItens(itens);
  const aConferir = valendo.filter((i) => i.conferir).length;
  const naoBate = !doBanco && lido !== doc.total;
  const { regra, sozinho, mudar: mudancaDaRegra } = regraDaDespesa({ ...geral, todos });
  const somaDosPercentuais = geral.participantes.reduce((t, id) => t + num(geral.porcentagens[id]), 0);
  const percentualAberto = regra === "porcentagem" && Math.abs(somaDosPercentuais - 100) > 0.005;
  const divisao = { ...geral, rateio: sozinho ? "igual" : geral.rateio };
  const partes = sozinho || REPETEM.includes(geral.rateio) ? dividirEntrada(itens, divisao) : null;

  const mudarItem = (ids, campos) => setItens((l) => l.map((i) => (ids.includes(i.id) ? { ...i, ...campos } : i)));
  const falta = () => {
    if (!geral.pagoPor) return "Escolha quem paga.";
    if (geral.participantes.length === 0) return "Marque quem divide.";
    if (percentualAberto) return "Os percentuais precisam somar 100.";
    if (aConferir > 0) return `Confira ${aConferir === 1 ? "o item destacado" : "os itens destacados"}.`;
    if (!(total > 0)) return "Nada para lançar.";
    return null;
  };

  const aplicarAVarios = () => {
    if (varios.ids.length === 0) return mostrarAviso("Marque pelo menos um.");
    if (varios.quem.length === 0) return mostrarAviso("Marque quem divide.");
    mudarItem(varios.ids, { quem: mesmaGente(varios.quem, geral.participantes) ? null : varios.quem });
    setVarios(null);
  };

  const textosDoItem = (i) => (
    <span>
      <strong>
        {(categoriaPorChave(estado, i.categoria) ?? OUTRAS).emoji} {i.nome}
      </strong>
      <span className={i.quem ? "entrada__excecao" : ""}>
        {i.fora ? "Não é do conjunto" : `${i.quem ? "Só " : ""}${gente(estado, i.quem ?? geral.participantes)}`}
        {i.quando ? ` · ${i.quando}` : ""}
      </span>
    </span>
  );

  return (
    <>
      <section className="cartao entrada__resumo" aria-label="O que chegou">
        <span>
          <strong>{doBanco ? contar(valendo.length) : doc.nome}</strong>
          <span>{doBanco ? "escolhidas no banco" : `${doc.quando} · ${contar(valendo.length)}`}</span>
        </span>
        <strong className="entrada__total">{centavosEmDinheiro(total)}</strong>
      </section>
      {doc.tipo === "conta" && <p className="dica">Só ficam as linhas, os valores e as datas de leitura. Endereço, CPF e código de barras não são guardados.</p>}

      <section className="cartao entrada__geral" aria-label="Vale para tudo">
        <div className="entrada__frase">
          <span>
            <span className="rotulo-secao">{salva ? "Como no período anterior" : "Vale para tudo"}</span>
            <strong>{geral.pagoPor ? `${nomeDe(estado, geral.pagoPor)} paga` : "Quem paga?"}</strong>
            <span>{sozinho ? "e não divide com ninguém" : `Divide com ${gente(estado, geral.participantes)}, ${comoSeDivide(geral.rateio)}`}</span>
          </span>
          <button type="button" className="ver-mais" aria-expanded={mudando} onClick={() => setMudando((v) => !v)}>
            {mudando ? "Fechar" : "Mudar"}
          </button>
        </div>
        {mudando && (
          <>
            <QuemPagou pessoas={estado.moradores} indicePorId={indicePorId} valor={geral.pagoPor} aoMudar={(id) => setGeral((g) => ({ ...g, pagoPor: id }))} />
            <div className="grupo">
              <Rotulo>Quem divide</Rotulo>
              <ListaDePessoas rotulo="Quem divide" pessoas={estado.moradores} indicePorId={indicePorId} selecionados={geral.participantes} aoMudar={(v) => setGeral((g) => ({ ...g, participantes: v }))} />
            </div>
            <div className="campo-novo">
              <span className="rotulo">Como divide</span>
              <TecladoDeDivisao
                opcoes={["igual", "cotas", "porcentagem", UNICO]}
                valor={regra}
                aoMudar={(v) => {
                  const mudanca = mudancaDaRegra(v);
                  if (!mudanca) return mostrarAviso("Escolha quem paga.");
                  setGeral((g) => ({ ...g, ...mudanca }));
                }}
              />
            </div>
            {(regra === "cotas" || regra === "porcentagem") && (
              <TabelaDeclarada
                item={geral}
                moradores={estado.moradores}
                indicePorId={indicePorId}
                custoTotal={total / 100}
                set={(campo, valor) => setGeral((g) => ({ ...g, [campo]: valor }))}
              />
            )}
          </>
        )}
      </section>

      <section className="entrada__bloco" aria-label={doBanco ? "Despesas" : "Itens"}>
        <div className="entrada__topo">
          <p className="rotulo-secao">{contar(itens.length)}</p>
          {doc.tipo !== "conta" && itens.length > 1 && !varios && (
            <button
              type="button"
              className="ver-mais"
              onClick={() => {
                setAberto(null);
                setVarios({ ids: [], quem: geral.participantes });
              }}
            >
              Selecionar
            </button>
          )}
        </div>
        {naoBate && (
          <p className="dica dica--alerta" role="status">
            Os itens somam {centavosEmDinheiro(lido)}, mas a nota diz {centavosEmDinheiro(doc.total)}.
          </p>
        )}
        {varios && (
          <MarcaComLapis marcada={varios.ids.length === valendo.length} aoMudar={(sim) => setVarios((v) => ({ ...v, ids: sim ? valendo.map((i) => i.id) : [] }))}>
            Selecionar {doBanco ? "todas" : "todos"}
          </MarcaComLapis>
        )}
        <div className="cartao-lista">
          {(varios ? valendo : itens).map((i) => {
            if (varios) {
              return (
                <LinhaMarcavel
                  key={i.id}
                  rotulo={i.nome}
                  marcada={varios.ids.includes(i.id)}
                  aoMudar={(sim) => setVarios((v) => ({ ...v, ids: sim ? [...v.ids, i.id] : v.ids.filter((x) => x !== i.id) }))}
                >
                  {textosDoItem(i)}
                  <span className="linha-despesa__fim">
                    <strong className="linha-despesa__valor">{centavosEmDinheiro(i.valor, { simbolo: false })}</strong>
                  </span>
                </LinhaMarcavel>
              );
            }
            const linha = (
              <>
                {textosDoItem(i)}
                <span className="linha-despesa__fim">
                  <strong className="linha-despesa__valor">{centavosEmDinheiro(i.valor, { simbolo: false })}</strong>
                  {i.conferir && <span className="status-despesa status-despesa--ouro">conferir</span>}
                  {i.fora && <span className="status-despesa status-despesa--neutro">pôr de volta</span>}
                </span>
              </>
            );
            return (
              <div key={i.id} className="entrada__item">
                {doc.tipo === "conta" ? (
                  <div className="linha-despesa">{linha}</div>
                ) : (
                  <button
                    type="button"
                    className={`linha-despesa ${i.fora ? "entrada__linha--fora" : ""} ${i.conferir ? "entrada__linha--conferir" : ""}`}
                    aria-expanded={i.fora ? undefined : aberto === i.id}
                    onClick={() => (i.fora ? mudarItem([i.id], { fora: false }) : setAberto(aberto === i.id ? null : i.id))}
                  >
                    {linha}
                  </button>
                )}
                {aberto === i.id && (
                  <EditorDoItem
                    item={i}
                    estado={estado}
                    indicePorId={indicePorId}
                    participantes={geral.participantes}
                    oQue={coisa[2]}
                    aoFechar={() => setAberto(null)}
                    aoSalvar={(campos) => {
                      mudarItem([i.id], campos);
                      setAberto(null);
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {varios ? (
        <>
          <div className="grupo">
            <Rotulo>Quem divide o que foi selecionado</Rotulo>
            <ListaDePessoas
              rotulo="Quem divide o que foi selecionado"
              pessoas={estado.moradores}
              indicePorId={indicePorId}
              selecionados={varios.quem}
              aoMudar={(quem) => setVarios((v) => ({ ...v, quem }))}
            />
          </div>
          <RodapeDaEntrada voltar="Cancelar" aoVoltar={() => setVarios(null)} rotulo={`Aplicar a ${contar(varios.ids.length)}`} aoSeguir={aplicarAVarios} pronto={varios.ids.length > 0 && varios.quem.length > 0} />
        </>
      ) : (
        <>
          {!percentualAberto && partes && <Partes estado={estado} partes={partes} indicePorId={indicePorId} />}
          {!partes && <p className="dica">A parte de cada um sai da conta do conjunto, {comoSeDivide(geral.rateio)}.</p>}
          <RodapeDaEntrada
            aoVoltar={aoVoltar}
            rotulo={`Lançar ${centavosEmDinheiro(total)}`}
            pronto={!falta()}
            aoSeguir={() => {
              const oQueFalta = falta();
              if (oQueFalta) return mostrarAviso(oQueFalta);
              aoLancar({ itens: valendo, total, calculavel: Boolean(partes), geral: divisao });
            }}
          />
        </>
      )}
    </>
  );
}
