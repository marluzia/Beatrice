import { simboloDe } from "../nucleo/moedas.js";
import { useState } from "react";
import { Alerta, Botao, Ficha, Titulo } from "../componentes/index.js";
import { Avatar, mostrarAviso } from "../componentes/Interface.jsx";
import Icone from "../componentes/Icone.jsx";
import EscolhaDePreset from "./EscolhaDePreset.jsx";
import { acertoDe, mensagemDoAcerto } from "../nucleo/acerto.js";
import { nomeOu, reais } from "../nucleo/formato.js";
import { lavagensForaDoCiclo, totalDaFatura } from "../nucleo/adaptador.js";
import { montarRelatorio, nomeDoArquivo } from "../nucleo/relatorio.js";
import { cessaoDe } from "../nucleo/cessao.js";
import { presetDe, reguaVisivel } from "../nucleo/modos.js";
import { ciclosLigados, deConta } from "../nucleo/ciclos.js";
import RelatorioImpresso from "./RelatorioImpresso.jsx";
import Regua from "./Regua.jsx";
import Acerto from "./Acerto.jsx";
import QuemCede from "./QuemCede.jsx";
import Apoio from "./Apoio.jsx";
import { AjudaCentavos } from "./ajudas.jsx";
import { mostra } from "./secoes.js";

export default function PassoRateio({ estado, resultado, indicePorId, acoes, modo, nomeDoConjunto, secao, eu = null, ir }) {
  const [abertos, setAbertos] = useState({});
  const fecha = Math.abs(resultado.diferenca) < 0.005;

  const centavos = resultado.residuoDeCentavos;
  const sobrouCentavo = fecha && centavos !== 0;
  const quantos =
    Math.abs(centavos) === 1 ? "1 centavo" : `${Math.abs(centavos)} centavos`;

  const veredito = !fecha
    ? `diferença de ${simboloDe()} ${reais(resultado.diferenca)}`
    : sobrouCentavo
      ? centavos > 0
        ? `arredondado, falta ${quantos} para os ${simboloDe()} ${reais(resultado.somaDevida)} devidos`
        : `arredondado, sobra ${quantos} sobre os ${simboloDe()} ${reais(resultado.somaDevida)} devidos`
      : `fecha com os ${simboloDe()} ${reais(resultado.somaDevida)} devidos`;

  const classeDoVeredito = !fecha
    ? "veredito veredito--furado"
    : sobrouCentavo
      ? "veredito veredito--torto"
      : "veredito";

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

  const imprimir = () => window.print();

  const exportarTexto = () => {
    const texto = montarRelatorio(estado, resultado);
    const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = nomeDoArquivo(estado);
    link.click();
    URL.revokeObjectURL(url);
  };

  // Compartilhar: o resumo do acerto pelo compartilhar do aparelho; sem ele, copiado.
  const compartilhar = async () => {
    const texto = mensagemDoAcerto(acertoDe(estado, resultado), estado.periodo, nomeDoConjunto);
    try {
      if (navigator.share) {
        await navigator.share({ title: nomeDoConjunto, text: texto });
        return;
      }
      await navigator.clipboard.writeText(texto);
      mostrarAviso("Resumo do acerto copiado.");
    } catch {
      /* cancelado ou sem área de transferência */
    }
  };

  const calibragem = Number(estado.calibragem) || 0;
  const emIgual = Math.round(calibragem * 100);
  const temporada = modo?.presenca === "presenca";
  const diaCurto = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

  return (
    <div className="coluna">
      {/* Calibrar o uso comum mora em cima de Quem cede, no mesmo subpasso. */}
      {mostra(secao, "quemcede") && (reguaVisivel(estado) || presetDe(estado)) && (
        <section className="calibrar-do-fechamento" aria-label="Calibrar o uso comum">
          <h2 className="titulo-tela titulo-tela--secao">Calibrar o uso comum</h2>
          {presetDe(estado) && (
            <Ficha>
              <Titulo nota="Vale para todos os fechamentos deste conjunto. Trocar de preset pode desfazer a escolha de quem cede.">Como dividir o uso comum</Titulo>
              <EscolhaDePreset modo={estado.modo} valor={presetDe(estado).chave} aoMudar={acoes.definirPreset} />
            </Ficha>
          )}
          {/* Sem fatura não existe sobra para calibrar. Nos presets fechados a casa já decidiu. */}
          {reguaVisivel(estado) && (
            <Ficha>
              <Titulo nota="A parte das contas que nenhum aparelho explica. Arraste para ponderar por dias ou por igual.">Calibrar o uso comum</Titulo>
              <div className="calibragem">
                <span className="calibragem__ponta">por dias</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={emIgual}
                  className="calibragem__barra"
                  aria-label="Quanto do uso comum divide por igual"
                  onChange={(e) => acoes.definirCalibragem(Number(e.target.value) / 100)}
                />
                <span className="calibragem__ponta">por igual</span>
              </div>
              <p className="dica">
                {emIgual === 0
                  ? temporada
                    ? "Tudo pelos dias de estadia: quem não foi não paga nada do uso comum."
                    : "Tudo pelos dias em casa: quem viajou paga menos."
                  : emIgual === 100
                    ? temporada
                      ? "Tudo por igual: os dias de estadia deixam de contar no uso comum."
                      : "Tudo por igual: os dias em casa deixam de contar no uso comum."
                    : `${100 - emIgual}% por ${temporada ? "dias de estadia" : "dias em casa"}, ${emIgual}% por igual.`}
              </p>
            </Ficha>
          )}

        </section>
      )}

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
                    <span className="divisao-do-fechamento__dias">{m.diasContados}d</span>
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

          {cessao.precisaEscolher && (
            <p className="dica dica--alerta">
              Somados, estes valores dão {simboloDe()} {reais(resultado.somaCobradaArredondada)} e o devido é {simboloDe()} {reais(resultado.somaDevida)}. A
              diferença é a moeda que ainda não tem dono: escolha em <strong>Quem cede</strong>.
            </p>
          )}

          <details className="conferencia-do-fechamento">
            <summary>Conferência</summary>
            <Ficha>
              <Titulo nota="Cada barra é um item inteiro. A largura de cada cor é a fatia daquela pessoa.">Como cada item foi dividido</Titulo>
              {resultado.itens.map((i) => (
                <Regua key={i.id} item={i} moradores={estado.moradores} indicePorId={indicePorId} />
              ))}
            </Ficha>
            <Ficha>
              <Titulo nota="As faturas têm teto: o que não foi atribuído a um aparelho virou uso comum. As despesas em reais somam por cima.">Conferência</Titulo>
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
            </Ficha>
            <Apoio resultado={resultado} />
          </details>
        </section>
      )}

      {mostra(secao, "transferencias") && (
      <Acerto
        estado={estado}
        resultado={resultado}
        indicePorId={indicePorId}
        modo={modo}
        nomeDoConjunto={nomeDoConjunto}
        travado={cessao.precisaEscolher}
        acoes={acoes}
        eu={eu}
        ir={ir}
      />
      )}

      {mostra(secao, "exportar") && (
        <section className="exportar-do-fechamento" aria-label="Exportar">
          <h2 className="titulo-tela titulo-tela--secao">Exportar</h2>
          <p className="texto-apoio texto-apoio--colado">
            O relatório do período: as faturas linha a linha, os dias de cada um, a divisão e as transferências. Emita ou compartilhe antes de concluir.
          </p>
          <div className="cartao-lista">
            <button type="button" className="calculadora-do-conjunto__opcao" aria-label="Emitir em PDF" onClick={imprimir}>
              <span className="calculadora-do-conjunto__icone" aria-hidden="true">
                <Icone nome="documento" tamanho={20} />
              </span>
              <span className="calculadora-do-conjunto__textos" aria-hidden="true">
                <strong>Emitir em PDF</strong>
                <span>imprimir ou salvar o relatório</span>
              </span>
              <Icone nome="seta" tamanho={18} />
            </button>
            <button type="button" className="calculadora-do-conjunto__opcao" aria-label="Compartilhar" onClick={compartilhar}>
              <span className="calculadora-do-conjunto__icone" aria-hidden="true">
                <Icone nome="enviar" tamanho={20} />
              </span>
              <span className="calculadora-do-conjunto__textos" aria-hidden="true">
                <strong>Compartilhar</strong>
                <span>o resumo do acerto, para o grupo</span>
              </span>
              <Icone nome="seta" tamanho={18} />
            </button>
            <button type="button" className="calculadora-do-conjunto__opcao" aria-label="Baixar em texto" onClick={exportarTexto}>
              <span className="calculadora-do-conjunto__icone" aria-hidden="true">
                <Icone nome="baixar" tamanho={20} />
              </span>
              <span className="calculadora-do-conjunto__textos" aria-hidden="true">
                <strong>Baixar em texto</strong>
                <span>o relatório completo, num arquivo</span>
              </span>
              <Icone nome="seta" tamanho={18} />
            </button>
          </div>
        </section>
      )}

      <RelatorioImpresso estado={estado} resultado={resultado} />
    </div>
  );
}
