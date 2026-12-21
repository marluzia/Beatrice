import TecladoDeDivisao, { naOrdemDaCalculadora, regraDaDespesa, UNICO } from "../componentes/TecladoDeDivisao.jsx";
import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import { Campo, CampoData, CampoPeriodo, Rotulo } from "../componentes/index.js";
import ListaDePessoas, { ListaDeUma } from "../componentes/ListaDePessoas.jsx";
import CalculadoraDoValor from "../componentes/CalculadoraDoValor.jsx";
import RodapeDeLancar from "../componentes/RodapeDeLancar.jsx";
import AvisoDeSucesso from "../componentes/AvisoDeSucesso.jsx";
import ModalQuemCede from "../componentes/ModalQuemCede.jsx";
import { centavosQueSobram } from "../nucleo/divisaoDaDespesa.js";
import { dinheiro, mostrarAviso } from "../componentes/Interface.jsx";
import { CabecalhoDaSecao } from "../componentes/CabecalhoDoConjunto.jsx";
import { EXPLICACOES_DOS_RATEIOS, TabelaDeclarada } from "../passos/CartaoItem.jsx";
import QuemPagou from "../passos/QuemPagou.jsx";
import { rateiosDoItem } from "../nucleo/adaptador.js";
import { somarDias, ultimoDiaDaJanela } from "../nucleo/calendario.js";
import { catalogoDe, criarItem, modeloPorChave } from "../nucleo/catalogo.js";
import { categoriaDoItem, categoriaPeloNome, categoriasDoConjunto, OUTRAS, rotuloDaCategoria } from "../nucleo/categorias.js";
import { divisaoDoCiclo, naOrdemDaTela, RECURSOS, REGRAS_DA_CALCULADORA, unidadeDoRecurso } from "../nucleo/ciclos.js";
import Segmentado from "../componentes/Segmentado.jsx";
import { comRateioDoModo } from "../nucleo/estadoInicial.js";
import { num } from "../nucleo/formato.js";
import { simboloDe } from "../nucleo/moedas.js";
import { hojeISO, nomeDe } from "../nucleo/resumo.js";

/** Como a cíclica divide e quem divide, no rascunho. Conta nova começa na calculadora. */
function comoDivide(ciclo) {
  const divisao = ciclo ? divisaoDoCiclo(ciclo) : "calculadora";
  return {
    divisao,
    rateio: REGRAS_DA_CALCULADORA.includes(ciclo?.rateio) ? ciclo.rateio : "igual",
    porcentagens: { ...(ciclo?.porcentagens ?? {}) },
    valores: { ...(ciclo?.valores ?? {}) },
    cotas: { ...(ciclo?.cotas ?? {}) },
    ajustes: { ...(ciclo?.ajustes ?? {}) },
    usosPorPessoa: { ...(ciclo?.usosPorPessoa ?? {}) },
    participantes: Array.isArray(ciclo?.participantes) && ciclo.participantes.length > 0 ? [...ciclo.participantes] : null,
  };
}


/** O modelo do catálogo em que toda despesa avulsa nasce: "Outra despesa", em reais. */
const modeloDaAvulsa = (modo) => catalogoDe(modo).flatMap((g) => g.itens).find((m) => m.chave === "outra");

export const NOME_DA_REGRA_DO_CICLO = {
  igual: "igual",
  cotas: "cotas",
  porcentagem: "percentual",
  valor: "valor",
  ajuste: "ajuste",
  dias: "dias",
  horas: "horas",
  uso: "uso",
  comum: "pela régua do uso comum",
};

/** Em que campo do rascunho cada regra da calculadora guarda o número de cada um. */
const TABELA_DA_REGRA = {
  porcentagem: "porcentagens",
  valor: "valores",
  cotas: "cotas",
  ajuste: "ajustes",
  horas: "usosPorPessoa",
  uso: "usosPorPessoa",
};

/**
 * Um valor em dinheiro: o símbolo da moeda do conjunto dentro da caixa, antes
 * do número, e à direita a calculadora verde: tocar nela abre uma calculadora
 * simples para fazer a conta e pôr o resultado no campo.
 */
export function CampoDeValor({ rotulo, valor, aoMudar }) {
  const [calculando, setCalculando] = useState(false);
  return (
    <>
      <label className="campo campo--valor">
        <Rotulo solto>{rotulo}</Rotulo>
        <span className="caixa-com-moeda">
          <span className="caixa-com-moeda__simbolo">{simboloDe()}</span>
          <input
            type="text"
            inputMode="decimal"
            value={valor}
            placeholder="0,00"
            onChange={(e) => aoMudar(e.target.value)}
            aria-label={rotulo}
          />
          <button
            type="button"
            className="caixa-com-moeda__calculadora"
            onClick={(e) => {
              e.preventDefault();
              setCalculando(true);
            }}
            aria-label={`Calcular ${rotulo.toLowerCase()}`}
          >
            <Icone nome="calculadora" tamanho={22} />
          </button>
        </span>
      </label>
      {calculando && (
        <CalculadoraDoValor
          valorInicial={valor}
          aoCancelar={() => setCalculando(false)}
          aoConfirmar={(v) => {
            aoMudar(v);
            setCalculando(false);
          }}
        />
      )}
    </>
  );
}

/** O aviso que fica depois de lançar (o modal continua aberto): "Ver despesa" leva à tela dela. */
function Sucesso({ aoVer }) {
  return (
    <AvisoDeSucesso>
      Sucesso.{" "}
      <button type="button" className="link-sublinhado" onClick={aoVer}>
        Ver despesa
      </button>
    </AvisoDeSucesso>
  );
}

/** As categorias, como botões de catálogo: uma escolhida por vez. */
function Categorias({ opcoes, valor, aoMudar }) {
  return (
    <div className="grupo">
      <Rotulo>Categoria</Rotulo>
      <div className="categorias" role="radiogroup" aria-label="Categoria">
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={o.valor === valor}
            className={`botao--catalogo ${o.valor === valor ? "botao--catalogo-ativo" : ""}`}
            onClick={() => aoMudar(o.valor)}
          >
            {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── avulsa ─────────────────────────────────────────────────────────────────

function rascunhoDaAvulsa(modelo, ids, modo, eu, data = null) {
  const base = comRateioDoModo(criarItem(modelo, ids), modo);
  return {
    // O nome começa vazio: a categoria não preenche o nome (sem nome, a despesa leva o da categoria ao lançar).
    nome: "",
    valor: "",
    pagoPor: eu ?? null,
    rateio: base.rateio,
    participantes: [...ids],
    // Data agendada e vencimento, os dois opcionais: sem data agendada, vale o
    // dia do lançamento; sem vencimento, a despesa não vence.
    data: data ?? null,
    vencimento: null,
    porcentagens: {},
    valores: {},
    cotas: {},
    ajustes: {},
    usosPorPessoa: {},
  };
}

/** "55.90" guardado vira "55,90" no campo, como se escreve aqui. */
const comVirgula = (v) => (/^-?\d+\.\d+$/.test(String(v ?? "")) ? String(v).replace(".", ",") : String(v ?? ""));

/**
 * O rascunho de uma despesa avulsa que já existe: o que ela tem hoje. Sem
 * data agendada própria, o campo fica vazio (vale o dia do lançamento).
 */
export function rascunhoDoItem(item) {
  return {
    nome: item.nome ?? "",
    valor: comVirgula(item.valor),
    pagoPor: item.pagoPor ?? null,
    rateio: item.rateio ?? "igual",
    participantes: [...(item.participantes ?? [])],
    data: item.data ?? null,
    vencimento: item.vencimento ?? null,
    porcentagens: { ...(item.porcentagens ?? {}) },
    valores: { ...(item.valores ?? {}) },
    cotas: { ...(item.cotas ?? {}) },
    ajustes: { ...(item.ajustes ?? {}) },
    usosPorPessoa: { ...(item.usosPorPessoa ?? {}) },
  };
}

/**
 * O formulário clássico da avulsa. Para lançar, começa em branco; para editar
 * (`edicao`), começa com a despesa como ela está e o botão salva a edição.
 */
export function FormularioDaAvulsa({ app, aoLancar, data, edicao = null, falta = null }) {
  const { estado, modo, indicePorId, acoes, eu } = app;
  const ids = estado.moradores.map((m) => m.id);
  // As categorias do conjunto, em ordem alfabética; a despesa começa sem nenhuma (em Outras).
  const categorias = categoriasDoConjunto(estado);
  const [categoria, setCategoria] = useState(() => (edicao ? categoriaDoItem(estado, edicao.item)?.chave ?? null : null));
  const escolhida = categorias.find((c) => c.chave === categoria) ?? null;
  // A editada mantém o modelo dela; a nova nasce do modelo da avulsa.
  const modelo = (edicao && modeloPorChave(edicao.item.modelo)) || modeloDaAvulsa(modo);
  const [r, setR] = useState(() => (edicao ? rascunhoDoItem(edicao.item) : rascunhoDaAvulsa(modelo, ids, modo, eu, data)));
  const mudar = (campo, valor) => setR((x) => ({ ...x, [campo]: valor }));

  // A despesa como item, para saber quais divisões ela aceita.
  const comoItem = { ...criarItem(modelo, ids), especie: "reais", ...r };
  const regras = [...naOrdemDaCalculadora(rateiosDoItem(comoItem, modo)), UNICO];
  const custo = num(r.valor);
  // Quem pagou é o único que divide: a tecla "único" acende sozinha.
  const { regra, guardada, mudar: mudancaDaRegra } = regraDaDespesa({ ...r, todos: ids });
  const escolherRegra = (v) => {
    const mudanca = mudancaDaRegra(v);
    if (!mudanca) return mostrarAviso("Escolha quem pagou.");
    setR((x) => ({ ...x, ...mudanca }));
  };


  // Uma categoria nova, criada pela busca da lista: entra no conjunto e já fica escolhida.
  const criarCategoria = (nome) => setCategoria(categoriaPeloNome(estado, nome)?.chave ?? acoes.adicionarCategoria(nome));

  const lancar = () => {
    if (falta) return mostrarAviso(falta);
    if (!(custo > 0)) return mostrarAviso("Escreva o valor da despesa.");
    if (r.participantes.length === 0) return mostrarAviso("Marque quem divide a despesa.");
    const campos = {
      nome: r.nome.trim() || escolhida?.nome || modelo.nome,
      categoria,
      especie: "reais",
      valor: r.valor,
      pagoPor: r.pagoPor,
      rateio: guardada,
      participantes: r.participantes,
      // Sem data agendada, a do lançamento: hoje, ou o dia em que a despesa
      // editada foi lançada (a que nunca teve data continua sem).
      data: r.data ?? (edicao ? (edicao.item.data ? edicao.item.criadoEm?.slice(0, 10) ?? hojeISO() : null) : hojeISO()),
      vencimento: r.vencimento ?? null,
      porcentagens: r.porcentagens,
      valores: r.valores,
      cotas: r.cotas,
      ajustes: r.ajustes,
      usosPorPessoa: r.usosPorPessoa,
    };
    // Toda vez que a divisão não fecha (sobra ou falta centavo), alguém cede:
    // ao lançar e ao editar.
    const base = edicao ? { ...edicao.item, ...campos } : { ...comRateioDoModo(criarItem(modelo, ids), modo), id: "__previa", ...campos };
    const semEla = edicao ? { ...estado, itens: (estado.itens ?? []).filter((i) => i.id !== edicao.item.id) } : estado;
    const { sobra, partes } = centavosQueSobram(semEla, base);
    if (sobra !== 0 && partes.length > 1) return setCedendo({ campos, sobra, partes });
    efetivar({ ...campos, quemCede: null });
  };

  const efetivar = (campos) => {
    if (edicao) {
      setCedendo(null);
      return edicao.aoSalvar({ ...campos, modelo: modelo.chave ?? edicao.item.modelo ?? null });
    }
    const id = acoes.adicionarItem(modelo, campos);
    setR(rascunhoDaAvulsa(modelo, ids, modo, eu));
    setCategoria(null);
    setCedendo(null);
    aoLancar({ tipo: "avulsa", id });
  };
  const [cedendo, setCedendo] = useState(null);

  const naTabela = ["porcentagem", "valor", "cotas", "ajuste"].includes(regra);
  const porUso = regra === "uso" || regra === "horas";

  // Obrigatórios: o valor e quem divide. Sem eles, o botão de lançar fica esmaecido.
  const pronto = !falta && custo > 0 && r.participantes.length > 0;

  return (
    <>
      <div className="formulario formulario--classico">
        <CampoDeValor rotulo="Valor" valor={r.valor} aoMudar={(v) => mudar("valor", v)} />

        <Campo rotulo="Nome da despesa" valor={r.nome} aoMudar={(v) => mudar("nome", v)} texto rotuloSolto />

        <div className="grupo">
          <Rotulo>Categoria</Rotulo>
          <ListaDeUma
            rotulo="Categoria"
            opcoes={[...categorias.map((c) => ({ valor: c.chave, rotulo: rotuloDaCategoria(c) })), { valor: "", rotulo: rotuloDaCategoria(OUTRAS) }]}
            valor={categoria ?? ""}
            aoMudar={(v) => setCategoria(v || null)}
            aoCriar={criarCategoria}
          />
        </div>

        <QuemPagou
          pessoas={estado.moradores}
          indicePorId={indicePorId}
          valor={r.pagoPor}
          aoMudar={(id) => mudar("pagoPor", id)}
        />

        <div className="grupo">
          <Rotulo>Quem divide</Rotulo>
          <ListaDePessoas
            rotulo="Quem divide"
            pessoas={estado.moradores}
            indicePorId={indicePorId}
            selecionados={r.participantes}
            aoMudar={(sel) => mudar("participantes", sel)}
          />
        </div>

        <div className="campo-novo">
          <span className="rotulo">Como divide</span>
          <TecladoDeDivisao opcoes={regras} valor={regra} aoMudar={escolherRegra} />
          <span className="ajuda-campo">{EXPLICACOES_DOS_RATEIOS[regra]}</span>
        </div>

        {naTabela && (
          <TabelaDeclarada
            item={comoItem}
            moradores={estado.moradores}
            indicePorId={indicePorId}
            custoTotal={custo}
            set={(campo, valor) => mudar(campo, valor)}
          />
        )}

        {porUso && (
          <div className="grupo">
            <Rotulo>{r.rateio === "horas" ? "Horas de cada um" : "Usos de cada um"}</Rotulo>
            <div className="linha-campos">
              {r.participantes.map((id) => (
                <Campo
                  key={id}
                  rotulo={nomeDe(estado, id)}
                  valor={r.usosPorPessoa[id] ?? ""}
                  aoMudar={(v) => mudar("usosPorPessoa", { ...r.usosPorPessoa, [id]: v })}
                  largura="campo--curto"
                  sufixo={r.rateio === "horas" ? "h" : "usos"}
                  placeholder="0"
                />
              ))}
            </div>
          </div>
        )}

        <CampoData
          rotulo="Data agendada (opcional)"
          valor={r.data}
          aoMudar={(v) => mudar("data", v || null)}
          etiqueta="Data agendada"
          podeLimpar
        />
        <CampoData
          rotulo="Vencimento (opcional)"
          valor={r.vencimento}
          aoMudar={(v) => mudar("vencimento", v || null)}
          etiqueta="Vencimento"
          podeLimpar
        />
      </div>

      {edicao?.rodape}

      <RodapeDeLancar
        rotulo={edicao ? "Salvar edição" : `Lançar ${custo > 0 ? dinheiro(custo) : "despesa"}`}
        aoLancar={lancar}
        pronto={pronto}
      />

      {cedendo && (
        <ModalQuemCede
          estado={estado}
          partes={cedendo.partes}
          sobra={cedendo.sobra}
          indicePorId={indicePorId}
          aoEscolher={(id) => efetivar({ ...cedendo.campos, quemCede: id })}
          aoCancelar={() => setCedendo(null)}
        />
      )}
    </>
  );
}

// ── cíclica ────────────────────────────────────────────────────────────────

const OUTRA = "__outra";

/**
 * O rascunho de uma fatura nova. As datas começam em branco (dd/mm/aaaa): quem
 * lança as preenche, sem palpite nosso.
 */
function rascunhoDaCiclica(ciclo, eu) {
  return {
    linhas: {},
    de: null,
    ate: null,
    vencimento: null,
    pagoPor: eu ?? null,
    pagoEm: null,
    ...comoDivide(ciclo),
    // Só para uma conta nova.
    nome: "",
    recurso: "",
    total: "",
    quantidade: "",
  };
}

/** O rascunho de uma fatura que já existe: os valores, as datas e quem pagou. */
export function rascunhoDaFatura(ciclo) {
  return {
    linhas: Object.fromEntries(
      (ciclo.linhas ?? []).map((l) => [l.id, { valor: comVirgula(l.valor), quantidade: comVirgula(l.quantidade) }]),
    ),
    de: ciclo.janela?.de ?? null,
    ate: ciclo.janela ? ultimoDiaDaJanela(ciclo.janela) : null,
    vencimento: ciclo.vencimento ?? null,
    pagoPor: ciclo.pagoPor ?? null,
    pagoEm: ciclo.pagoEm ? ciclo.pagoEm.slice(0, 10) : null,
    ...comoDivide(ciclo),
    nome: "",
    recurso: "",
    total: "",
    quantidade: "",
  };
}

/**
 * O formulário clássico da cíclica. Para editar (`edicao`), a conta já vem
 * escolhida (não se troca) e o formulário traz a fatura como ela está.
 */
export function FormularioDaCiclica({ app, aoLancar, cicloInicial, edicao = null }) {
  const { estado, indicePorId, acoes, eu } = app;
  const ciclos = naOrdemDaTela(estado.ciclos);
  const [qual, setQual] = useState(() =>
    edicao ? edicao.ciclo.id : ciclos.some((c) => c.id === cicloInicial) ? cicloInicial : ciclos[0]?.id ?? OUTRA,
  );
  const ciclo = edicao ? edicao.ciclo : ciclos.find((c) => c.id === qual) ?? null;
  const [r, setR] = useState(() => (edicao ? rascunhoDaFatura(edicao.ciclo) : rascunhoDaCiclica(ciclo, eu)));
  const mudar = (campo, valor) => setR((x) => ({ ...x, [campo]: valor }));

  const nova = qual === OUTRA;
  const recurso = nova ? r.recurso || null : ciclo?.recurso ?? null;
  const medido = Boolean(RECURSOS[recurso]);
  const unidade = unidadeDoRecurso(recurso);
  const total = nova
    ? num(r.total)
    : (ciclo?.linhas ?? []).reduce((s, l) => s + num(r.linhas[l.id]?.valor), 0);

  const todos = estado.moradores.map((m) => m.id);
  const quemDivide = r.participantes ?? todos;
  // Quem pagou é o único que divide: a tecla "único" acende sozinha.
  const { regra, guardada, mudar: mudancaDaRegra } = regraDaDespesa({ ...r, participantes: quemDivide, todos: null });
  const escolherRegra = (v) => {
    const mudanca = mudancaDaRegra(v);
    if (!mudanca) return mostrarAviso("Escolha quem pagou.");
    setR((x) => ({ ...x, ...mudanca }));
  };

  // Itens que hoje saem desta conta (na calculadora, deixam de sair).
  const itensVinculados = nova || !ciclo
    ? 0
    : estado.itens.filter((i) => ["consumoPorCiclo", "porHoraPorCiclo", "porUsoPorCiclo"].some((k) => i[k] && ciclo.id in i[k])).length;

  const escolher = (id) => {
    setQual(id);
    setR(rascunhoDaCiclica(ciclos.find((c) => c.id === id) ?? null, eu));
  };

  const lancar = () => {
    if (nova && !r.nome.trim()) return mostrarAviso("Dê um nome à conta (gás, aluguel, condomínio).");
    if (!(total > 0)) return mostrarAviso("Escreva o valor da fatura.");
    if (!r.de || !r.ate) return mostrarAviso("Preencha o começo e o fim da leitura do ciclo.");
    if (r.ate < r.de) return mostrarAviso("O fim da leitura vem depois do começo.");
    if (!r.vencimento) return mostrarAviso("Preencha o vencimento.");
    if (r.pagoEm && !r.pagoPor) return mostrarAviso("Escolha quem pagou, ou apague a data em Pago.");
    if (quemDivide.length === 0) return mostrarAviso("Marque quem divide a conta.");
    const dados = {
      ...(nova ? { total: r.total, quantidade: r.quantidade } : { linhas: r.linhas }),
      janela: { de: r.de, ate: somarDias(r.ate, 1) },
      vencimento: r.vencimento,
      pagoPor: r.pagoPor,
      pagoEm: r.pagoPor ? r.pagoEm : null,
      divisao: r.divisao,
      // Quem divide: todos marcados é o mesmo que ninguém marcado (o conjunto inteiro).
      participantes: quemDivide.length === todos.length ? null : quemDivide,
      rateio: r.divisao === "calculadora" ? guardada : "comum",
      // A tabela da regra escolhida (percentual, valor, cotas, ajuste, horas ou uso de cada um).
      ...(r.divisao === "calculadora" && TABELA_DA_REGRA[regra] ? { [TABELA_DA_REGRA[regra]]: r[TABELA_DA_REGRA[regra]] } : {}),
    };
    if (edicao) return edicao.aoSalvar(dados, r);
    const id = nova ? acoes.adicionarCiclo(r.nome.trim(), r.recurso || null) : qual;
    acoes.lancarCiclica(id, dados);
    if (nova) setQual(id);
    aoLancar({ tipo: "ciclica", id });
  };

  return (
    <>
      {!edicao && (
        <Categorias
          opcoes={[...ciclos.map((c) => ({ valor: c.id, rotulo: c.nome || "Conta" })), { valor: OUTRA, rotulo: "+ Outra conta" }]}
          valor={qual}
          aoMudar={escolher}
        />
      )}

      {!edicao && !nova && ciclo && (num(ciclo.linhas?.[0]?.valor) > 0 || ciclo.pagoPor) && (
        <p className="nota-tipo">
          {ciclo.nome} já tem fatura neste fechamento. Lançar de novo substitui os valores dela.
        </p>
      )}

      <div className="formulario formulario--classico">
        {nova && (
          <>
            <Campo rotulo="Nome da conta" valor={r.nome} aoMudar={(v) => mudar("nome", v)} texto rotuloSolto placeholder="Gás, aluguel, condomínio" />
            <label className="campo-novo">
              <span className="rotulo">O que ela mede</span>
              <select className="caixa caixa--texto" value={r.recurso} onChange={(e) => mudar("recurso", e.target.value)}>
                <option value="">Só valor (aluguel, condomínio, internet)</option>
                <option value="kwh">Energia, em kWh</option>
                <option value="m3">Volume, em m³ (gás encanado)</option>
              </select>
            </label>
          </>
        )}

        {/* De, até e vencimento são obrigatórios. Pago em branco é despesa pendente. */}
        <div className="grupo">
          <Rotulo>Leitura do ciclo</Rotulo>
          <div className="linha-campos linha-campos--duas">
            <CampoPeriodo
              titulo="Leitura do ciclo"
              rotulos={["De", "Até"]}
              etiquetas={["Começo da leitura", "Fim da leitura"]}
              de={r.de}
              ate={r.ate}
              aoMudar={(de, ate) => setR((x) => ({ ...x, de, ate }))}
              opcional
            />
          </div>
          <div className="linha-campos linha-campos--duas">
            <CampoData rotulo="Vencimento" valor={r.vencimento} aoMudar={(v) => mudar("vencimento", v)} etiqueta="Vencimento" />
            <CampoData rotulo="Pago (opcional)" valor={r.pagoEm} aoMudar={(v) => mudar("pagoEm", v)} etiqueta="Pago" podeLimpar />
          </div>
          {!r.pagoEm && <p className="dica">Com Pago em branco, a despesa fica pendente.</p>}
        </div>

        {nova ? (
          <div className="linha-campos linha-campos--duas">
            <CampoDeValor rotulo="Valor da fatura" valor={r.total} aoMudar={(v) => mudar("total", v)} />
            {medido && (
              <Campo rotulo="Consumo" valor={r.quantidade} aoMudar={(v) => mudar("quantidade", v)} sufixo={unidade} placeholder="0" rotuloSolto />
            )}
          </div>
        ) : (
          <div className="grupo">
            <Rotulo>Valor</Rotulo>
            {(ciclo?.linhas ?? []).map((l) => (
              <div key={l.id} className="linha-campos linha-campos--duas">
                <CampoDeValor
                  rotulo={l.nome || "Valor"}
                  valor={r.linhas[l.id]?.valor ?? ""}
                  aoMudar={(v) => mudar("linhas", { ...r.linhas, [l.id]: { ...r.linhas[l.id], valor: v } })}
                />
                {medido && l.comportamento === "consumo" && (
                  <Campo
                    rotulo="Consumo"
                    valor={r.linhas[l.id]?.quantidade ?? ""}
                    aoMudar={(v) => mudar("linhas", { ...r.linhas, [l.id]: { ...r.linhas[l.id], quantidade: v } })}
                    sufixo={unidade}
                    placeholder="0"
                  />
                )}
              </div>
            ))}
            <p className="dica">Total da fatura: {dinheiro(total)}</p>
          </div>
        )}

        {/* Quem pagou vem logo antes de quem divide, como na avulsa. */}
        <QuemPagou
          pessoas={estado.moradores}
          indicePorId={indicePorId}
          valor={r.pagoPor}
          // Sem ninguém, a fatura não está paga: a data de pagamento sai junto.
          aoMudar={(id) => setR((x) => ({ ...x, pagoPor: id, pagoEm: id ? x.pagoEm : null }))}
        />

        <div className="grupo">
          <Rotulo>Quem divide</Rotulo>
          <ListaDePessoas
            rotulo="Quem divide"
            pessoas={estado.moradores}
            indicePorId={indicePorId}
            selecionados={quemDivide}
            aoMudar={(sel) => mudar("participantes", sel)}
          />
        </div>

        <div className="grupo">
          <Rotulo>Como divide</Rotulo>
          <Segmentado
            rotuloDoGrupo="Como divide a conta"
            opcoes={[
              { valor: "calculadora", texto: "Calculadora" },
              { valor: "registros", texto: "Registros + régua" },
            ]}
            valor={r.divisao}
            aoMudar={(v) => mudar("divisao", v)}
          />
          {r.divisao === "registros" ? (
            <p className="dica">
              {medido
                ? "Pelo consumo de cada item vinculado à conta; o que nenhum item explica vai pela régua do uso comum."
                : "Pela régua do uso comum."}
            </p>
          ) : (
            <>
              <TecladoDeDivisao opcoes={[...REGRAS_DA_CALCULADORA, UNICO]} valor={regra} aoMudar={escolherRegra} />
              <span className="ajuda-campo">{EXPLICACOES_DOS_RATEIOS[regra]}</span>
              {["porcentagem", "valor", "cotas", "ajuste"].includes(regra) && (
                <TabelaDeclarada
                  item={{ ...r, participantes: quemDivide }}
                  moradores={estado.moradores}
                  indicePorId={indicePorId}
                  custoTotal={total}
                  set={(campo, valor) => mudar(campo, valor)}
                />
              )}
              {(regra === "horas" || regra === "uso") && (
                <div className="grupo">
                  <Rotulo>{r.rateio === "horas" ? "Horas de cada um" : "Usos de cada um"}</Rotulo>
                  <div className="linha-campos">
                    {quemDivide.map((id) => (
                      <Campo
                        key={id}
                        rotulo={nomeDe(estado, id)}
                        valor={r.usosPorPessoa[id] ?? ""}
                        aoMudar={(v) => mudar("usosPorPessoa", { ...r.usosPorPessoa, [id]: v })}
                        largura="campo--curto"
                        sufixo={r.rateio === "horas" ? "h" : "usos"}
                        placeholder="0"
                      />
                    ))}
                  </div>
                </div>
              )}
              {medido && itensVinculados > 0 && (
                <p className="dica dica--alerta">
                  Na calculadora, a conta não aceita itens: {itensVinculados === 1 ? "o item que sai dela deixa" : `os ${itensVinculados} itens que saem dela deixam`} de sair ao lançar.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {edicao?.rodape}

      <RodapeDeLancar
        rotulo={edicao ? "Salvar edição" : `Lançar ${total > 0 ? dinheiro(total) : "fatura"}`}
        aoLancar={lancar}
        pronto={
          (!nova || Boolean(r.nome.trim())) &&
          total > 0 &&
          quemDivide.length > 0 &&
          Boolean(r.de && r.ate && r.ate >= r.de && r.vencimento) &&
          !(r.pagoEm && !r.pagoPor)
        }
      />
    </>
  );
}

/**
 * A tela de lançar à mão: o título, as categorias e o formulário clássico
 * (quem pagou, valor, como divide, quem paga, quando foi). Depois de lançar,
 * só o aviso de sucesso: o que foi lançado se confere em Ver despesas.
 */
export default function LancarDespesa({ app, rota, falta = null }) {
  const { modo, ir, voltar } = app;
  const ciclica = rota?.tipo === "ciclica" && modo.faturas !== false;
  const [lancadas, setLancadas] = useState(0);
  // A última despesa lançada: o "Ver despesa" do aviso abre a tela dela.
  const [ultima, setUltima] = useState(null);

  const depoisDeLancar = (ref) => {
    setLancadas((n) => n + 1);
    setUltima(ref ?? null);
  };

  return (
    <div className="tela tela--com-rodape">
      <CabecalhoDaSecao app={app} secao="Lançar despesas" subsecao={ciclica ? "Cíclica" : "Avulsa"} />

      {lancadas > 0 && <Sucesso key={lancadas} aoVer={() => (ultima ? ir("lancamento", ultima) : ir("verDespesas"))} />}

      {ciclica ? (
        <FormularioDaCiclica key={lancadas} app={app} aoLancar={depoisDeLancar} cicloInicial={rota?.ciclo} />
      ) : (
        <FormularioDaAvulsa app={app} aoLancar={depoisDeLancar} data={rota?.data ?? null} falta={falta} />
      )}
    </div>
  );
}
