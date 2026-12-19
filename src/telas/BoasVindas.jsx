import { useState } from "react";
import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import MarcaR from "../componentes/MarcaR.jsx";

/** Guarda que a pessoa já passou pelas boas-vindas (neste navegador). */
export const CHAVE_DAS_BOAS_VINDAS = "ceder:boasVindas";

export function jaViuAsBoasVindas() {
  try {
    return window.localStorage.getItem(CHAVE_DAS_BOAS_VINDAS) === "1";
  } catch {
    // Sem armazenamento, não dá para lembrar: melhor não mostrar sempre.
    return true;
  }
}

export function marcarBoasVindasVistas() {
  try {
    window.localStorage.setItem(CHAVE_DAS_BOAS_VINDAS, "1");
  } catch {
    /* sem armazenamento: aparece de novo na próxima visita */
  }
}

/** Os tipos de conjunto, no passo que os apresenta. */
const TIPOS = [
  { tipo: "evento", nome: "Evento", exemplo: "um churrasco, um presente" },
  { tipo: "temporada", nome: "Temporada", exemplo: "uma viagem, uma casa de praia" },
  { tipo: "moradia", nome: "Moradia", exemplo: "a casa, uma república" },
  { tipo: "multipro", nome: "Multi", exemplo: "um chalé de vários donos" },
];

/**
 * As nove regras de dividir da calculadora, no passo do "justo", na ordem do
 * teclado (a de `ORDEM_DA_CALCULADORA`): primeiro as que se declaram, depois
 * as que se medem. O símbolo é o da tecla.
 */
const JEITOS = [
  { simbolo: "=", nome: "Igual", texto: "todos pagam o mesmo: a internet, o churrasco" },
  { simbolo: "÷", nome: "Cotas", texto: "quem tem 2 cotas paga o dobro de quem tem 1" },
  { simbolo: "%", nome: "Percentual", texto: "cada um com a sua porcentagem do total" },
  { simbolo: "R$", nome: "Valor", texto: "cada um com um valor exato, que soma o total" },
  { simbolo: "±", nome: "Ajuste", texto: "por igual, com um tanto a mais ou a menos para alguém" },
  { simbolo: "÷d", nome: "Presença", texto: "o custo de cada dia só entre quem estava naquele dia" },
  { simbolo: "×d", nome: "Dias", texto: "na proporção dos dias de cada um: quem viajou paga menos" },
  { simbolo: "×h", nome: "Horas", texto: "pelas horas de uso: o ar-condicionado ligado" },
  { simbolo: "×u", nome: "Uso", texto: "pelas vezes que cada um usou: a máquina de lavar" },
];

/** O que se faz com um conjunto, no passo do dia a dia. */
const FAZERES = [
  { icone: "importar", nome: "Lançar", texto: "despesas, registros de uso e lembretes" },
  { icone: "trocar", nome: "Acertar", texto: "quem paga quanto para quem, no fim do período" },
  { icone: "exportar", nome: "Exportar", texto: "o relatório do rateio ou o conjunto, por link" },
];

function Lista({ linhas, figura }) {
  return (
    <ul className="boas-vindas__lista">
      {linhas.map((l) => (
        <li key={l.nome} className="boas-vindas__linha">
          {figura(l)}
          <span>
            <strong>{l.nome}</strong>
            <span>{l.texto ?? l.exemplo}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * As boas-vindas de quem abre a CEDER pela primeira vez: o que ela é, o que
 * é um conjunto, como ela divide, o que se faz no dia a dia e, por fim, o
 * nome da pessoa. O título fica preso no alto e os botões (Pular, Voltar e
 * Continuar ou Começar) no lugar da barra de baixo. Vista uma vez, não volta
 * (só depois de Perfil → Apagar tudo).
 */
export default function BoasVindas({ app, aoTerminar }) {
  const { perfil, acoes } = app;
  const [indice, setIndice] = useState(0);
  const [nome, setNome] = useState(perfil?.nome ?? "");

  const terminar = () => {
    const limpo = nome.trim();
    if (limpo && limpo !== perfil?.nome) acoes.definirNomeDoPerfil(limpo);
    aoTerminar();
  };

  const PASSOS = [
    {
      titulo: (
        <>
          Boas-vindas à <em>CEDER</em>
        </>
      ),
      corpo: (
        <>
          <div className="boas-vindas__marca" aria-hidden="true">
            <MarcaR tamanho={96} />
          </div>
          <p className="boas-vindas__texto">
            A plataforma de finanças para quem vive coletivamente e divide experiências. Solucione divisões de despesas em
            eventos, viagens, moradias e negócios com nossa calculadora CDR. Ela diz quanto cabe a cada um e como acertar as
            contas.
          </p>
          <p className="texto-apoio">São quatro passos rápidos. Dá para pular.</p>
        </>
      ),
    },
    {
      titulo: (
        <>
          Tudo é um <em>conjunto</em>
        </>
      ),
      corpo: (
        <>
          <p className="boas-vindas__texto">
            Um conjunto é um grupo dividindo despesas. Cada um tem as próprias pessoas, contas e acertos, e você pode estar
            em quantos quiser.
          </p>
          <Lista linhas={TIPOS} figura={(l) => <IconeDoTipo tipo={l.tipo} tamanho={44} />} />
        </>
      ),
    },
    {
      titulo: (
        <>
          Cada um paga o que é <em>justo</em>
        </>
      ),
      corpo: (
        <>
          <p className="boas-vindas__texto">
            Nem tudo se divide por igual. Cada despesa escolhe uma das nove regras da calculadora:
          </p>
          <Lista
            linhas={JEITOS}
            figura={(l) => (
              <span className="boas-vindas__icone boas-vindas__icone--tecla" aria-hidden="true">
                {l.simbolo}
              </span>
            )}
          />
        </>
      ),
    },
    {
      titulo: (
        <>
          Lançou, dividiu, <em>acertou</em>
        </>
      ),
      corpo: (
        <>
          <p className="boas-vindas__texto">No dia a dia, três teclas resolvem quase tudo:</p>
          <Lista
            linhas={FAZERES}
            figura={(l) => (
              <span className="boas-vindas__icone">
                <Icone nome={l.icone} tamanho={22} />
              </span>
            )}
          />
          <p className="texto-apoio">
            E a estrela <strong>.IA</strong>, no canto da tela, é o atalho para perguntar à IA.
          </p>
        </>
      ),
    },
    {
      titulo: (
        <>
          Como o grupo te <em>chama?</em>
        </>
      ),
      corpo: (
        <>
          <p className="boas-vindas__texto">É por esse nome que a CEDER acha “você” nos conjuntos e mostra o seu saldo.</p>
          <label className="campo-novo">
            <span className="rotulo">Seu nome</span>
            <input
              className="caixa caixa--texto"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && terminar()}
              placeholder="Como o grupo te chama"
              aria-label="Seu nome"
            />
            <span className="ajuda-campo">Pode mudar depois, no Perfil.</span>
          </label>
        </>
      ),
    },
  ];

  const passo = PASSOS[indice];
  const primeiro = indice === 0;
  const ultimo = indice === PASSOS.length - 1;

  return (
    <div className="tela tela--com-rodape boas-vindas" role="region" aria-label="Boas-vindas">
      <div className="topo-fixo boas-vindas__topo">
        <div className="boas-vindas__progresso" aria-label={`Passo ${indice + 1} de ${PASSOS.length}`}>
          {PASSOS.map((_, i) => (
            <span key={i} className={`boas-vindas__ponto ${i <= indice ? "boas-vindas__ponto--feito" : ""}`} />
          ))}
        </div>
        <h1 className="titulo-tela">{passo.titulo}</h1>
      </div>

      <div className="boas-vindas__corpo">{passo.corpo}</div>

      {/* No primeiro passo, Pular e Continuar; depois dele, Pular, Voltar e Continuar (Começar no fim). */}
      <div className={`rodape-fixo ${primeiro ? "rodape-fixo--dois" : "rodape-fixo--tres-iguais"}`}>
        <button type="button" className="botao botao--fantasma" onClick={terminar}>
          Pular
        </button>
        {!primeiro && (
          <button type="button" className="botao botao--fantasma" onClick={() => setIndice((i) => i - 1)}>
            Voltar
          </button>
        )}
        <button type="button" className="botao" onClick={() => (ultimo ? terminar() : setIndice((i) => i + 1))}>
          {ultimo ? "Começar" : "Continuar"}
        </button>
      </div>
    </div>
  );
}
