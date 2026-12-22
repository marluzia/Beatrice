import { useState } from "react";
import { Campo, CampoData, Segmentado } from "../componentes/index.js";
import { mostrarAviso } from "../componentes/Interface.jsx";
import EscolhaComLapis, { MarcaComLapis } from "../componentes/EscolhaComLapis.jsx";
import RodapeDeLancar from "../componentes/RodapeDeLancar.jsx";
import AvisoDeSucesso from "../componentes/AvisoDeSucesso.jsx";
import ListaDePessoas, { ListaDeUma } from "../componentes/ListaDePessoas.jsx";
import { CabecalhoDaSecao, rotuloDaAba } from "../componentes/CabecalhoDoConjunto.jsx";
import { ciclosDoRegistro } from "../nucleo/adaptador.js";
import { deConta } from "../nucleo/ciclos.js";
import TecladoDeDivisao from "../componentes/TecladoDeDivisao.jsx";
import QuemPagou from "../passos/QuemPagou.jsx";
import { ehEquipamento } from "../nucleo/catalogo.js";
import { num, porNome } from "../nucleo/formato.js";
import { faltaParaRegistrar, registraveisDe } from "../nucleo/lancarEm.js";
import { hojeISO, nomeDe } from "../nucleo/resumo.js";
import { porHora } from "./VerRegistros.jsx";
import { temPrecos, unidadeDePreco, unidadesDe } from "../nucleo/precos.js";

/**
 * Lançar registros: o uso de um item ou aparelho (qual, que dia, quantas
 * vezes ou horas, quem usou). Como em Lançar lembretes, depois de lançar só
 * aparece o aviso de sucesso; o que foi lançado se confere em Ver registros.
 * O item incompleto aparece na lista, mas não se escolhe. Sem nenhum item
 * completo, no lugar do formulário vem o que fazer, e o botão de baixo leva a Itens.
 */
const EXPLICACOES = {
  igual: "Quem paga divide este uso em partes iguais.",
  porcentagem: "Cada um paga a própria fatia deste uso. Deve somar 100%.",
  cotas: "Cada um tem um número de cotas: quem tem 2 paga o dobro de quem tem 1. Em branco vale 1.",
};

export default function LancarRegistro({ app, rota }) {
  const { estado, modo, acoes, ir, indicePorId } = app;
  const registraveis = registraveisDe(estado).sort(porNome);
  const doTipo = (t) => registraveis.filter((i) => (t === "avulsos" ? ehEquipamento(i) : !ehEquipamento(i)));
  const falta = (i) => faltaParaRegistrar(i, estado);
  const completos = (t) => doTipo(t).filter((i) => !falta(i));
  const tipos = [
    ...(modo.equipamentos ? [{ valor: "avulsos", rotulo: "Avulsos" }] : []),
    { valor: "ciclicos", rotulo: "Cíclicos" },
  ];
  // Abre onde há item completo; empatado, nos avulsos, se houver algum.
  const [tipo, setTipoCru] = useState(() => {
    if (rota?.tipo === "avulsos" || rota?.tipo === "ciclicos") return rota.tipo;
    if (!modo.equipamentos || doTipo("avulsos").length === 0) return "ciclicos";
    return completos("avulsos").length === 0 && completos("ciclicos").length > 0 ? "ciclicos" : "avulsos";
  });
  const itens = doTipo(tipo);
  const [item, setItem] = useState(completos(tipo)[0]?.id ?? "");
  const [data, setData] = useState(rota?.data ?? hojeISO());
  const [quantidade, setQuantidade] = useState("1");
  const escolhido = itens.find((i) => i.id === item);
  const [quem, setQuem] = useState(() => (escolhido ? [...escolhido.participantes] : []));
  const [lancados, setLancados] = useState(0);
  const [divisao, setDivisao] = useState("igual");
  const [pesos, setPesos] = useState({});
  const [pagoPor, setPagoPor] = useState(null);
  // Fixado, o registro vira uma nota azul no quadro do painel (a data, o item e quem lançou).
  const [fixado, setFixado] = useState(false);
  const avulso = Boolean(escolhido && ehEquipamento(escolhido));
  // No cíclico, quem pagou é quem pagou cada fatura de onde o item puxa.
  const contasDoItem = escolhido && !avulso ? ciclosDoRegistro(escolhido, estado) : [];
  const somaDosPercentuais = quem.reduce((s, id) => s + num(pesos[id]), 0);
  // Num equipamento com vários preços (mês, dia, hora, uso), em qual unidade foi.
  const unidades = escolhido && temPrecos(escolhido) ? unidadesDe(escolhido) : [];
  const [unidadeEscolhida, setUnidade] = useState(null);
  const unidade = unidades.includes(unidadeEscolhida) ? unidadeEscolhida : unidades[0] ?? null;
  const rotuloDaQuantidade = unidade
    ? unidadeDePreco(unidade).quantos
    : escolhido && porHora(escolhido)
      ? "Quantas horas"
      : "Quantas vezes";

  const trocarItem = (id) => {
    setItem(id);
    setQuem([...(registraveis.find((i) => i.id === id)?.participantes ?? [])]);
  };

  // Trocar de aba escolhe o primeiro item completo dela.
  const setTipo = (t) => {
    setTipoCru(t);
    trocarItem(completos(t)[0]?.id ?? "");
  };

  const avisarQueFalta = (id) => {
    const i = itens.find((x) => x.id === id);
    if (i) mostrarAviso(`${i.nome} está incompleto: falta ${falta(i)}. Complete em Catalogar › Itens.`);
  };

  // Itens abre na mesma aba daqui; sem avulsos, em Todos.
  const naAba = tipos.length > 1 ? tipo : "todos";

  const lancar = () => {
    if (!item) return mostrarAviso("Escolha o item ou aparelho.");
    if (!data) return mostrarAviso("Escolha o dia do uso.");
    if (!(num(quantidade) > 0)) return mostrarAviso(`${rotuloDaQuantidade}? Escreva um número.`);
    if (quem.length === 0) return mostrarAviso("Escolha quem divide.");
    if (divisao === "porcentagem" && Math.abs(somaDosPercentuais - 100) > 0.005)
      return mostrarAviso("Os percentuais precisam somar 100%.");
    acoes.lancarRegistro(item, {
      data,
      quantidade,
      participantes: quem,
      ...(unidade ? { unidade } : {}),
      ...(divisao !== "igual"
        ? { divisao: { tipo: divisao, pesos: Object.fromEntries(quem.map((id) => [id, pesos[id] ?? ""])) } }
        : {}),
      ...(avulso ? { pagoPor } : {}),
      ...(fixado ? { fixado: true } : {}),
    });
    setQuantidade("1");
    setLancados((n) => n + 1);
  };

  return (
    <div className="tela tela--com-rodape">
      <CabecalhoDaSecao app={app} secao="Lançar registros" subsecao={rotuloDaAba(tipos, tipo)} />

      {lancados > 0 && (
        <AvisoDeSucesso key={lancados}>
          Sucesso. Confira em{" "}
          <button type="button" className="link-sublinhado" onClick={() => ir("ver", { simbolo: "registros" })}>
            Ver registros
          </button>
          .
        </AvisoDeSucesso>
      )}

      {/* Como em despesas e lembretes: a escolha riscada pelo lápis e o formulário logo embaixo. */}
      {tipos.length > 1 && <EscolhaComLapis opcoes={tipos} valor={tipo} aoMudar={setTipo} rotulo="Tipo de registro" />}
        {itens.length === 0 ? (
          <p className="vazio-suave">
            {tipo === "avulsos"
              ? "Para lançar um registro, adicione primeiro um item avulso, como uma embarcação, com o preço dele."
              : "Para lançar um registro, adicione primeiro um item medido por uso (máquina de lavar) ou por hora (ar-condicionado)."}
          </p>
        ) : !escolhido ? (
          <p className="vazio-suave">
            {itens.length === 1
              ? `Falta completar as informações de ${itens[0].nome}: ${falta(itens[0])}.`
              : "Faltam informações em todos os itens. Complete pelo menos um para lançar um registro."}
          </p>
        ) : (
          <div className="formulario formulario--classico">
            <div className="grupo">
              <span className="rotulo">Item ou aparelho</span>
              <ListaDeUma
                rotulo="Item ou aparelho"
                opcoes={itens.map((i) => ({ valor: i.id, rotulo: i.nome, impedida: falta(i) ? "incompleto" : null }))}
                valor={item}
                aoMudar={trocarItem}
                aoImpedir={avisarQueFalta}
              />
            </div>
            {unidades.length > 1 && (
              <div className="grupo">
                <span className="rotulo">Cobrado</span>
                <Segmentado
                  rotuloDoGrupo="Cobrado por"
                  opcoes={unidades.map((u) => ({ valor: u, texto: unidadeDePreco(u).nome }))}
                  valor={unidade}
                  aoMudar={setUnidade}
                />
              </div>
            )}
            <CampoData rotulo="Dia" valor={data || null} aoMudar={(v) => setData(v || "")} etiqueta="Dia do registro" />
            <label className="campo-novo">
              <span className="rotulo">{rotuloDaQuantidade}</span>
              <input className="caixa caixa--texto" inputMode="decimal" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
            </label>
            {/* Quem pagou, como divide e quem paga são deste registro: o item é só
                a caracterização (preço, consumo), em Itens. */}
            {avulso ? (
              <QuemPagou
                pessoas={estado.moradores}
                indicePorId={indicePorId}
                valor={pagoPor}
                aoMudar={setPagoPor}
              />
            ) : (
              <div className="grupo">
                <span className="rotulo">Quem paga</span>
                <p className="item-pagador-herdado">
                  {contasDoItem.length === 0
                    ? "Sai da fatura de quem pagou a conta."
                    : contasDoItem
                        .map((c) => `conta ${deConta(c)}: ${c.pagoPor ? nomeDe(estado, c.pagoPor) : "ninguém marcado ainda"}`)
                        .join(" · ")}
                </p>
              </div>
            )}

            <div className="grupo">
              <span className="rotulo">Quem divide</span>
              <ListaDePessoas
                rotulo="Quem divide"
                pessoas={estado.moradores}
                indicePorId={indicePorId}
                selecionados={quem}
                aoMudar={setQuem}
              />
            </div>

            <div className="grupo">
              <span className="rotulo">Como divide</span>
              <TecladoDeDivisao opcoes={["igual", "porcentagem", "cotas"]} valor={divisao} aoMudar={setDivisao} />
              <p className="ajuda-campo">{EXPLICACOES[divisao]}</p>
            </div>

            {divisao !== "igual" && quem.length > 0 && (
              <div className="grupo">
                <div className="linha-campos">
                  {quem.map((id) => (
                    <Campo
                      key={id}
                      rotulo={nomeDe(estado, id)}
                      sufixo={divisao === "porcentagem" ? "%" : "cotas"}
                      valor={pesos[id] ?? ""}
                      aoMudar={(v) => setPesos((p) => ({ ...p, [id]: v }))}
                      largura="campo--minimo"
                      placeholder={divisao === "porcentagem" ? "0" : "1"}
                    />
                  ))}
                </div>
                {divisao === "porcentagem" && (
                  <p className={Math.abs(somaDosPercentuais - 100) > 0.005 ? "dica dica--alerta" : "dica"}>
                    Somam {somaDosPercentuais.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%
                    {Math.abs(somaDosPercentuais - 100) > 0.005 ? ": deveria ser 100%." : "."}
                  </p>
                )}
              </div>
            )}
            <MarcaComLapis marcada={fixado} aoMudar={setFixado}>
              Fixar lembrete
            </MarcaComLapis>
          </div>
        )}

      {itens.length === 0 ? (
        <RodapeDeLancar rotulo="Adicionar item" aoLancar={() => ir("itens", { adicionar: true, aba: naAba })} />
      ) : !escolhido ? (
        <RodapeDeLancar rotulo="Completar informações" aoLancar={() => ir("itens", { aba: naAba })} />
      ) : (
        <RodapeDeLancar rotulo="Lançar registro" aoLancar={lancar} pronto={Boolean(escolhido) && Boolean(data) && num(quantidade) > 0 && quem.length > 0} />
      )}
    </div>
  );
}
