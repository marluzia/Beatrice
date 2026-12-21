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
  { tipo: "evento", nome: "Evento", exemplo: "um restaurante, um churrasco…" },
  { tipo: "temporada", nome: "Temporada", exemplo: "uma viagem, uma casa de praia…" },
  { tipo: "moradia", nome: "Moradia", exemplo: "a casa, a república…" },
  { tipo: "multipro", nome: "Multi", exemplo: "uma multipropriedade, uma locação de equipamentos…" },
];

/**
 * As boas-vindas de quem abre a CEDER pela primeira vez, para chegar ao
 * primeiro conjunto e à primeira despesa: o nome da pessoa (obrigatório, faz as
 * vezes de login), o que é a CEDER e o tipo do primeiro conjunto. Não há como
 * pular: Confirmar entrega o tipo (`aoConfirmar`) e a criação segue dali. Com
 * `tipoInicial` (quem voltou da criação), abre no último passo com ele marcado.
 */
export default function BoasVindas({ app, tipoInicial = null, aoConfirmar }) {
  const { perfil, acoes } = app;
  const [indice, setIndice] = useState(tipoInicial ? 2 : 0);
  const [nome, setNome] = useState(perfil?.nome ?? "");
  const [tipo, setTipo] = useState(tipoInicial);
  const temNome = nome.trim() !== "";

  // O nome é obrigatório: sem ele não se passa do primeiro passo.
  const comecar = () => {
    const limpo = nome.trim();
    if (!limpo) return;
    if (limpo !== perfil?.nome) acoes.definirNomeDoPerfil(limpo);
    setIndice(1);
  };

  const PASSOS = [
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
              onKeyDown={(e) => e.key === "Enter" && comecar()}
              placeholder="Como o grupo te chama"
              aria-label="Seu nome"
              required
              aria-required="true"
            />
            <span className="ajuda-campo">Obrigatório. Pode mudar depois, no Perfil.</span>
          </label>
        </>
      ),
      botao: "Começar",
      pronto: temNome,
      avancar: comecar,
    },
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
      botao: "Continuar",
      pronto: true,
      avancar: () => setIndice(2),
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
            Um conjunto é um grupo de pessoas, despesas, consumo e acertos. Selecione o melhor tipo para seus problemas de
            divisão.
          </p>
          <div className="pilha" role="radiogroup" aria-label="Tipo de conjunto">
            {TIPOS.map((t) => {
              const ativo = t.tipo === tipo;
              return (
                <button
                  key={t.tipo}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  className={`tipo-cartao boas-vindas__cartao ${ativo ? "tipo-cartao--ativo" : ""}`}
                  onClick={() => setTipo(t.tipo)}
                >
                  <IconeDoTipo tipo={t.tipo} tamanho={44} />
                  <span className="tipo-cartao__textos">
                    <span className="tipo-cartao__nome">{t.nome}</span>
                    <span className="tipo-cartao__exemplo">{t.exemplo}</span>
                  </span>
                  <span className={`marcador ${ativo ? "marcador--ativo" : ""}`} aria-hidden="true">
                    {ativo && <Icone nome="check" tamanho={16} espessura={2.6} />}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="boas-vindas__texto">Você pode criar outros conjuntos depois.</p>
        </>
      ),
      botao: "Confirmar",
      pronto: tipo !== null,
      avancar: () => aoConfirmar(tipo),
    },
  ];

  const passo = PASSOS[indice];
  const primeiro = indice === 0;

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

      {/* Começar; depois, Voltar e Continuar; no fim, Voltar e Confirmar. */}
      <div className={`rodape-fixo ${primeiro ? "" : "rodape-fixo--dois"}`}>
        {!primeiro && (
          <button type="button" className="botao botao--fantasma" onClick={() => setIndice((i) => i - 1)}>
            Voltar
          </button>
        )}
        <button type="button" className={`botao ${primeiro ? "botao--largo" : ""}`} disabled={!passo.pronto} onClick={passo.avancar}>
          {passo.botao}
        </button>
      </div>
    </div>
  );
}
