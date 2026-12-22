import { mesDoRelatorio } from "../nucleo/retrato.js";
import { mesEAno } from "../componentes/CabecalhoDoConjunto.jsx";
import { simboloDe } from "../nucleo/moedas.js";
import { useState } from "react";
import { Alerta } from "../componentes/index.js";
import { Avatar } from "../componentes/Interface.jsx";
import { acertoDe, mensagemDoAcerto } from "../nucleo/acerto.js";
import { nomeOu, reais, porNome } from "../nucleo/formato.js";
import { lavagensForaDoCiclo, polaridadeDoConjunto, totalDaFatura } from "../nucleo/adaptador.js";
import { montarRelatorio, tituloDoRelatorio, nomeDoArquivo } from "../nucleo/relatorio.js";
import { cessaoDe } from "../nucleo/cessao.js";
import { ciclosLigados, deConta } from "../nucleo/ciclos.js";
import { listaEmFrase } from "../nucleo/resumo.js";
import RelatorioImpresso from "./RelatorioImpresso.jsx";
import OpcoesDeExportar, { compartilharTexto, imprimirRelatorio, relatorioEmJPG } from "../componentes/ExportarRelatorio.jsx";
import Regua from "./Regua.jsx";
import Acerto from "./Acerto.jsx";
import QuemCede from "./QuemCede.jsx";
import { AjudaCentavos } from "./ajudas.jsx";
import { mostra } from "./secoes.js";

export default function PassoRateio({ estado, resultado, indicePorId, acoes, modo, nomeDoConjunto, secao, eu = null, pendentes = [] }) {
  const [abertos, setAbertos] = useState({});
  const fecha = Math.abs(resultado.diferenca) < 0.005;

  const centavos = resultado.residuoDeCentavos;
  const sobrouCentavo = fecha && centavos !== 0;
  const quantos =
    Math.abs(centavos) === 1 ? "1 centavo" : `${Math.abs(centavos)} centavos`;

  const veredito = !fecha
    ? `diferença de ${simboloDe()}\u00a0${reais(resultado.diferenca)}`
    : sobrouCentavo
      ? centavos > 0
        ? `arredondado, falta ${quantos} para os ${simboloDe()}\u00a0${reais(resultado.somaDevida)} devidos`
        : `arredondado, sobra ${quantos} sobre os ${simboloDe()}\u00a0${reais(resultado.somaDevida)} devidos`
      : `fecha com os ${simboloDe()}\u00a0${reais(resultado.somaDevida)} devidos`;

  const classeDoVeredito = !fecha
    ? "veredito veredito--furado"
    : sobrouCentavo
      ? "veredito veredito--torto"
      : "veredito";

  // O evento não conta dias: a divisão mostra só o valor de cada um.
  const contaDias = polaridadeDoConjunto(estado) !== "nenhuma";

  const alternar = (id) => setAbertos((s) => ({ ...s, [id]: !s[id] }));

  // Quanto cada um deve de verdade, em centavos, com o resíduo já no colo de
  // quem cedeu. É daqui que sai o número da tela: o total solto do motor tem
  // casas decimais que ninguém consegue pagar.
  const cessao = cessaoDe(estado, resultado);
  const deveDe = (id) => (cessao.porMorador[id] ?? 0) / 100;

  // O texto do resíduo é mostrado dentro de "Quem cede". Repeti-lo no topo
  // faria a mesma frase aparecer duas vezes na mesma tela.
  const alertasGerais = resultado.alertas.filter((a) => !a.texto.includes("sistema monetário"));

  const orfas = lavagensForaDoCiclo(estado);
  const orfasDe = (id) =>
    orfas.filter((o) => (o.participantes ?? [o.moradorId]).includes(id));

  const mes = mesDoRelatorio(estado);
  const titulo = tituloDoRelatorio(mesEAno(mes), nomeDoConjunto);
  const imprimir = () => imprimirRelatorio();
  const emJPG = () =>
    relatorioEmJPG(montarRelatorio(estado, resultado, titulo), { titulo, arquivo: nomeDoArquivo({ periodo: mes }) });
  // Compartilhar: o resumo do acerto pelo compartilhar do aparelho; sem ele, copiado.
  const compartilhar = () =>
    compartilharTexto(nomeDoConjunto, mensagemDoAcerto(acertoDe(estado, resultado), mes, nomeDoConjunto), "Resumo do acerto copiado.");

  const diaCurto = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

  return (
    <div className="coluna">
      {mostra(secao, "quemcede") && (
        <>
          {/* Os alertas do motor (o do centavo mora aqui mesmo, em Quem cede). */}
          {alertasGerais.map((a, i) => (
            <Alerta key={i} nivel={a.nivel}>
              {a.texto}
            </Alerta>
          ))}
          <QuemCede estado={estado} resultado={resultado} indicePorId={indicePorId} acoes={acoes} />
          <AjudaCentavos />
        </>
      )}

      {mostra(secao, "divisao") && (
        <section className="divisao-do-fechamento" aria-label="Divisão">
          <h2 className="titulo-tela titulo-tela--secao">Divisão</h2>
          <p className="texto-apoio texto-apoio--colado">O que cada um deve do fechamento. Toque em uma pessoa para ver de onde veio cada valor.</p>

          <div className="cartao lista-da-divisao">
            {resultado.moradores.map((m, i) => {
              const indice = indicePorId[m.moradorId] ?? i;
              const nome = nomeOu(m.nome, indice);
              return (
                <div className="divisao-do-fechamento__item" key={m.moradorId}>
                  <button type="button" className="divisao-do-fechamento__pessoa" aria-expanded={!!abertos[m.moradorId]} onClick={() => alternar(m.moradorId)}>
                    <Avatar nome={nome} indice={indice} tamanho={32} />
                    <span className="lista-da-divisao__nome">
                      {nome}
                      {m.moradorId === eu ? " (você)" : ""}
                      {/* A tag de quem cede, ao lado do nome. */}
                      {cessao.quemCede === m.moradorId && cessao.residuo !== 0 && (
                        <span className="pessoa-cedeu" title="ficou com o centavo que não fecha">
                          cede
                        </span>
                      )}
                    </span>
                    {contaDias && <span className="divisao-do-fechamento__dias">{m.diasContados}d</span>}
                    <strong className="lista-da-divisao__valor">
                      {simboloDe()} {reais(deveDe(m.moradorId))}
                    </strong>
                  </button>
                  {abertos[m.moradorId] && (
                    <div className="divisao-do-fechamento__detalhe">
                      {m.linhas.map((l, j) => (
                        <div key={j}>
                          <span>{l.nome}</span>
                          <span>{reais(l.valor)}</span>
                        </div>
                      ))}
                      {modo?.faturas !== false && (
                        <p className="detalhe-resumo">
                          {[...ciclosLigados(estado).map((c) => `${(c.nome || "Conta").toUpperCase()} ${reais(m.porCiclo?.[c.id] ?? 0)}`), `REAIS ${reais(m.reais)}`].join(" · ")}
                        </p>
                      )}
                      {orfasDe(m.moradorId).map((o) => (
                        <p className="detalhe-nota" key={`${o.itemId}-${o.dia}`}>
                          {o.item} em {diaCurto(o.dia)}:{" "}
                          {o.quando === "futuro"
                            ? `a parte de ${o.nomeDoCiclo} desse dia vem na próxima fatura e não está cobrada aqui. Marque o mesmo dia no fechamento do mês que vem.`
                            : `a parte de ${o.nomeDoCiclo} desse dia entrou na fatura anterior, que já foi fechada. Aqui não é cobrada de novo.`}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {pendentes.length > 0 && (
            <p className="nota">
              {pendentes.length === 1 ? "Fica" : "Ficam"} de fora, porque ninguém pagou ainda: {listaEmFrase(pendentes)}.
            </p>
          )}

          {cessao.precisaEscolher && (
            <p className="dica dica--alerta">
              Somados, estes valores dão {simboloDe()} {reais(resultado.somaCobradaArredondada)} e o devido é {simboloDe()} {reais(resultado.somaDevida)}. A
              diferença é a moeda que ainda não tem dono: escolha em <strong>Quem cede</strong>.
            </p>
          )}

          <details className="conferencia-do-fechamento">
            <summary className="titulo-tela titulo-tela--secao">Conferência</summary>
            {/* Numa caixa: o espaço entre as partes não vale direto no <details>. */}
            <div className="conferencia-do-fechamento__corpo">
              <p className="texto-apoio">
                {modo?.faturas === false
                  ? "O que cada um deve, somado, tem que dar o total das despesas."
                  : "As faturas têm teto: o que não foi atribuído a um aparelho virou uso comum. As despesas em reais somam por cima."}
              </p>
              <div className="conferencia">
                {[
                  ...(modo?.faturas === false ? [] : ciclosLigados(estado).map((c) => [`Fatura ${deConta(c)}`, totalDaFatura(c)])),
                  ["Despesas em reais", resultado.totalEmReais],
                ].map(([rotulo, valor]) => (
                  <div className="conferencia-linha" key={rotulo}>
                    <span>{rotulo}</span>
                    <span>{reais(valor)}</span>
                  </div>
                ))}
                <div className="conferencia-total">
                  <span>Cobrado dos envolvidos</span>
                  <span>
                    {simboloDe()} {reais(resultado.somaCobrada)}
                  </span>
                </div>
                <p className={classeDoVeredito}>{veredito}</p>
              </div>
              <h3 className="titulo-tela conferencia-do-fechamento__subtitulo">Como cada item foi dividido</h3>
              <p className="texto-apoio texto-apoio--colado">Cada barra é um item inteiro. A largura de cada cor é a fatia daquela pessoa.</p>
              {/* Os itens em ordem alfabética; o que o app calcula (uso comum, taxas), no fim. */}
              {[...resultado.itens].sort((a, b) => Number(Boolean(a.automatico)) - Number(Boolean(b.automatico)) || porNome(a, b)).map((i) => (
                <Regua key={i.id} item={i} moradores={estado.moradores} indicePorId={indicePorId} />
              ))}
            </div>
          </details>
        </section>
      )}

      {mostra(secao, "transferencias") && (
      <Acerto
        estado={estado}
        resultado={resultado}
        indicePorId={indicePorId}
        modo={modo}
        travado={cessao.precisaEscolher}
        eu={eu}
      />
      )}

      {mostra(secao, "exportar") && (
        <section className="exportar-do-fechamento" aria-label="Exportar">
          <h2 className="titulo-tela titulo-tela--secao">Exportar</h2>
          <p className="texto-apoio texto-apoio--colado">
            O relatório do período: as faturas linha a linha, {contaDias && "os dias de cada um, "}a divisão e as transferências.
          </p>
          <OpcoesDeExportar aoPDF={imprimir} aoJPG={emJPG} aoCompartilhar={compartilhar} sobreCompartilhar="o resumo do acerto, para o grupo" />
        </section>
      )}

      <RelatorioImpresso estado={estado} resultado={resultado} titulo={titulo} />
    </div>
  );
}
