import { useEffect, useState } from "react";
import { atalhoDaIAJaDecidido } from "../componentes/BotaoIA.jsx";
import Icone from "../componentes/Icone.jsx";
import IconeDoTipo from "../componentes/IconeDoTipo.jsx";
import MarcaR from "../componentes/MarcaR.jsx";
import TecladoDeDivisao, { ORDEM_DA_CALCULADORA, UNICO } from "../componentes/TecladoDeDivisao.jsx";
import { EXPLICACOES_DOS_RATEIOS } from "../passos/CartaoItem.jsx";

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
  { tipo: "evento", nome: "Evento", exemplo: "um restaurante, um churrasco…" },
  { tipo: "temporada", nome: "Temporada", exemplo: "uma viagem, uma casa de praia…" },
  { tipo: "moradia", nome: "Moradia", exemplo: "a casa, a república…" },
  { tipo: "multipro", nome: "Multi", exemplo: "uma multipropriedade, uma locação de equipamentos…" },
];


/** O que se faz com um conjunto, no passo do dia a dia. */
const FAZERES = [
  { icone: "importar", nome: "Lançar", texto: "despesas, registros de uso e lembretes" },
  { icone: "acertar", nome: "Acertar", texto: "quem paga quanto para quem, no fim do período" },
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
 * nome da pessoa, obrigatório. O título fica preso no alto e os botões
 * (Pular, Voltar e Continuar ou Começar) no lugar da barra de baixo. Vista uma
 * vez, não volta (só depois de Perfil → Apagar tudo).
 */
export default function BoasVindas({ app, aoTerminar }) {
  const { perfil, acoes } = app;
  const [indice, setIndice] = useState(0);
  const [nome, setNome] = useState(perfil?.nome ?? "");
  const [regra, setRegra] = useState(null);
  const temNome = nome.trim() !== "";

  // O nome é obrigatório: sem ele não se chega ao Início.
  const terminar = () => {
    const limpo = nome.trim();
    if (!limpo) return;
    if (limpo !== perfil?.nome) acoes.definirNomeDoPerfil(limpo);
    aoTerminar();
  };

  const PASSOS = [
    {
      // A abertura fica no meio da tela, centralizada.
      classe: "boas-vindas__corpo--abertura",
      titulo: (
        <>
          Boas-vindas à <em>CEDER</em>
        </>
      ),
      corpo: (
        <>
          <div className="boas-vindas__marca" aria-hidden="true">
            <MarcaR tamanho={72} />
          </div>
          <div className="boas-vindas__tipos" aria-hidden="true">
            {TIPOS.map((t) => (
              <IconeDoTipo key={t.tipo} tipo={t.tipo} tamanho={56} />
            ))}
          </div>
          <p className="boas-vindas__texto">
            A plataforma de finanças para quem vive coletivamente e divide experiências.
          </p>
          <p className="boas-vindas__texto">Planeje, organize e solucione despesas em grupos.</p>
          <p className="boas-vindas__texto boas-vindas__texto--destaque">Juntos dividimos justo</p>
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
            Um conjunto é um grupo de pessoas, despesas, consumo e acertos. Você pode fazer parte de quantos quiser.
          </p>
          <Lista linhas={TIPOS} figura={(l) => <IconeDoTipo tipo={l.tipo} tamanho={44} />} />
          <p className="boas-vindas__texto">Cada conjunto é uma solução para seus problemas de divisão.</p>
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
          <TecladoDeDivisao opcoes={[...ORDEM_DA_CALCULADORA, UNICO]} valor={regra} aoMudar={setRegra} rotulo="As nove regras" />
          <p className="ajuda-campo boas-vindas__explicacao" aria-live="polite">
            {regra ? EXPLICACOES_DOS_RATEIOS[regra] : "Toque numa regra para ver como ela divide."}
          </p>
          <p className="boas-vindas__texto">Todo conjunto conta com a mesma calculadora em diferentes configurações.</p>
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
            E a nuvem <strong>.IA</strong>, no canto da tela, é o atalho para perguntar à IA.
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
              required
              aria-required="true"
            />
            <span className="ajuda-campo">Obrigatório. Pode mudar depois, no Perfil.</span>
          </label>
        </>
      ),
    },
  ];

  // A primeira vez em "Lançou, dividiu, acertou", a .IA surge como uma nuvem explodindo.
  const naIA = indice === 3;
  const { ativarAtalhoDaIA } = app;
  useEffect(() => {
    if (naIA && !atalhoDaIAJaDecidido()) ativarAtalhoDaIA?.();
  }, [naIA, ativarAtalhoDaIA]);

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

      <div className={`boas-vindas__corpo ${passo.classe ?? ""}`}>{passo.corpo}</div>

      {/* No primeiro passo, Pular e Continuar; depois, Pular, Voltar e Continuar. Pular leva ao nome, que é
          obrigatório: no último passo ficam só Voltar e Começar, que só funciona com o nome. */}
      <div className={`rodape-fixo ${primeiro || ultimo ? "rodape-fixo--dois" : "rodape-fixo--tres-iguais"}`}>
        {!ultimo && (
          <button type="button" className="botao botao--fantasma" onClick={() => setIndice(PASSOS.length - 1)}>
            Pular
          </button>
        )}
        {!primeiro && (
          <button type="button" className="botao botao--fantasma" onClick={() => setIndice((i) => i - 1)}>
            Voltar
          </button>
        )}
        <button
          type="button"
          className="botao"
          disabled={ultimo && !temNome}
          onClick={() => (ultimo ? terminar() : setIndice((i) => i + 1))}
        >
          {ultimo ? "Começar" : "Continuar"}
        </button>
      </div>
    </div>
  );
}
