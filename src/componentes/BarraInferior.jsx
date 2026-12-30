import Icone from "./Icone.jsx";

const ABAS = [
  { chave: "inicio", nome: "Início", icone: "casa" },
  { chave: "conjuntos", nome: "Conjuntos", icone: "conjuntos" },
  null,
  { chave: "atividade", nome: "Atividade", icone: "atividade" },
  { chave: "perfil", nome: "Perfil", icone: "perfil" },
];

/**
 * Com a folha de criar aberta, o "+" vira "×"; enquanto a .IA é arrastada (`lixeira`:
 * "arrastando" ou "sobre" ela), vira a lixeira.
 */
export default function BarraInferior({ aba, aoEscolher, aoCriar, criando = false, lixeira = null }) {
  return (
    <nav className="barra-inferior" aria-label="Seções do app">
      {ABAS.map((a) =>
        a === null ? (
          <div className="barra-inferior__meio" key="meio">
            <button
              type="button"
              className={`botao-criar ${lixeira ? "botao-criar--lixeira" : ""} ${lixeira === "sobre" ? "botao-criar--lixeira-sobre" : ""}`}
              onClick={aoCriar}
              aria-label={lixeira ? "Lixeira" : criando ? "Fechar" : "Criar"}
              aria-expanded={criando}
              data-lixeira-ia={lixeira ? "" : undefined}
            >
              <span className="botao-criar__sombra" aria-hidden="true" />
              <span className="botao-criar__face">
                <Icone nome={lixeira ? "lixo" : criando ? "x" : "mais"} tamanho={26} espessura={2} />
              </span>
            </button>
          </div>
        ) : (
          <button
            key={a.chave}
            type="button"
            className={`barra-inferior__aba ${aba === a.chave ? "barra-inferior__aba--ativa" : ""}`}
            aria-current={aba === a.chave ? "page" : undefined}
            onClick={() => aoEscolher(a.chave)}
          >
            <Icone nome={a.icone} tamanho={26} espessura={1.7} />
            <span>{a.nome}</span>
          </button>
        ),
      )}
    </nav>
  );
}
