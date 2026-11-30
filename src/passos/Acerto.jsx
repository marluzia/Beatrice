import { simboloDe } from "../nucleo/moedas.js";
import { Alerta, Ficha, Titulo } from "../componentes/index.js";
import { Avatar } from "../componentes/Interface.jsx";
import Icone from "../componentes/Icone.jsx";
import { MESES, reais } from "../nucleo/formato.js";
import { acertoDe } from "../nucleo/acerto.js";
import { chaveDaTransferencia } from "../nucleo/resumo.js";
import { vocePrimeiro } from "../telas/Lancamento.jsx";

const emReais = (centavos) => reais(centavos / 100);

const POR_EXTENSO = ["Nenhum", "Um", "Dois", "Três", "Quatro", "Cinco", "Seis", "Sete", "Oito", "Nove", "Dez"];

/**
 * Quem transfere para quem.
 *
 * A seção anterior diz quanto cada pessoa DEVE do fechamento. Esta diz quanto
 * ela precisa transferir, que é outra coisa e a diferença entre as duas é
 * justamente quem adiantou dinheiro por quem.
 *
 * Só entram aqui as despesas que alguém centralizou. Quando cada um pagou a
 * própria parte direto   todo mundo passando o próprio cartão  , aquela
 * despesa não gera dívida nenhuma entre o grupo, e ela aparece à parte para a
 * casa saber que não foi esquecida.
 *
 * Cada transferência pode ser marcada como feita ("Já paguei"). A marca fica
 * presa ao valor: se o fechamento mudar e o Pix passar a ser outro, ela some.
 */
export default function Acerto({ estado, resultado, indicePorId = {}, modo, nomeDoConjunto, travado, acoes, eu = null, ir }) {
  const acerto = acertoDe(estado, resultado);
  const mes = MESES[(estado.periodo?.mes ?? 1) - 1];

  // Travado enquanto houver centavo a ceder e ninguém tiver assumido. Mostrar
  // transferências por cima de uma conta que não fecha seria pedir um Pix de
  // um valor que ainda vai mudar.
  if (travado || acerto.precisaCeder) {
    return (
      <Ficha>
        <Titulo>Transferências</Titulo>
        <div className="acerto-travado">
          <p className="acerto-travado__texto">
            Falta decidir quem fica com o centavo que não fecha. Escolha em <strong>Quem cede</strong> e as transferências aparecem aqui.
          </p>
          <p className="dica">
            Enquanto a moeda não tem dono, a soma do que cada um deve não bate com o valor devido   e um acerto sobre
            uma conta que não fecha manda alguém transferir um número errado.
          </p>
        </div>
      </Ficha>
    );
  }

  if (acerto.saldos.length === 0) {
    return (
      <Ficha>
        <Titulo>Transferências</Titulo>
        <p className="vazio">Cadastre quem divide {modo.palavras.oConjunto} para o acerto existir.</p>
      </Ficha>
    );
  }

  const ninguemCentralizou = acerto.totalCentralizado === 0;
  const n = acerto.transferencias.length;
  const nomeComVoce = (id, nome) => (id === eu ? `${nome} (você)` : nome);

  return (
    <section className="acerto transferencias-do-fechamento" aria-label="Transferências">
      <h2 className="titulo-tela titulo-tela--secao">Transferências</h2>
      <p className="texto-apoio texto-apoio--colado">
        {ninguemCentralizou
          ? "Nenhuma despesa foi centralizada: cada um pagou a própria parte direto. Não há transferência a fazer."
          : n === 0
            ? `Ninguém deve ninguém em ${mes}.`
            : `${POR_EXTENSO[n] ?? n} ${n === 1 ? "transferência zera" : "transferências zeram"} os saldos${modo.faturas === false ? "" : ` de ${mes}`}. Ninguém paga duas vezes.`}
      </p>

      {/* Só a relação: o diagrama e a frase. Confirmar cada pagamento é em Financeiro › Acertar › Transferências. */}
      {n > 0 && (
        <div className="cartao lista-da-divisao">
          {vocePrimeiro(acerto.transferencias, eu, (t) => t.de === eu || t.para === eu).map((t) => {
            const chave = chaveDaTransferencia(t);
            const de = t.de === eu ? "Você" : t.deNome;
            const para = t.para === eu ? "você" : t.paraNome;
            return (
              <div className={`transferencia-da-despesa ${t.de === eu || t.para === eu ? "transferencia-da-despesa--eu" : ""}`} key={chave}>
                <span className="transferencia-da-despesa__icones" aria-hidden="true">
                  <Avatar nome={t.deNome} indice={indicePorId[t.de] ?? 0} tamanho={32} />
                  <Icone nome="seta" tamanho={18} />
                  <Avatar nome={t.paraNome} indice={indicePorId[t.para] ?? 0} tamanho={32} />
                </span>
                <span className="transferencia-da-despesa__legenda">
                  {de} paga para {para} <strong>{simboloDe()} {emReais(t.centavos)}</strong>
                </span>
                <span className="sr-only">{`${t.deNome} → ${t.paraNome}: ${simboloDe()} ${emReais(t.centavos)}`}</span>
              </div>
            );
          })}
        </div>
      )}
      {n > 0 && <p className="nota">Os pagamentos pendentes se confirmam em Financeiro › Acertar › Transferências.</p>}

      {(acerto.sobraDevendo !== 0 || acerto.sobraRecebendo !== 0) && (
        <Alerta nivel="erro">
          O acerto não fechou: sobraram {simboloDe()} {emReais(acerto.sobraDevendo)} devendo e {simboloDe()} {emReais(acerto.sobraRecebendo)} a
          receber. Isso é erro do programa, não seu   mande este caso para a gente.
        </Alerta>
      )}

    </section>
  );
}
