import Icone from "./Icone.jsx";

const ABAS = [
  { chave: "inicio", nome: "Início", icone: "casa" },
  { chave: "conjuntos", nome: "Conjuntos", icone: "conjuntos" },
  null,
  { chave: "atividade", nome: "Atividade", icone: "atividade" },
  { chave: "perfil", nome: "Perfil", icone: "perfil" },
];

export default function BarraInferior({ aba, aoEscolher, aoCriar, criando = false, lixeira = null, avisos = {} }) {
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
                <Icone nome={lixeira ? "lixo" : criando ? "x" : "mais"} tamanho={24} espessura={2} />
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
            <span className="barra-inferior__icone">
              <Icone nome={a.icone} tamanho={24} espessura={1.7} />
              {avisos[a.chave] && <i className="barra-inferior__ponto" role="img" aria-label={avisos[a.chave]} />}
            </span>
            <span className="barra-inferior__nome">{a.nome}</span>
          </button>
        ),
      )}
    </nav>
  );
}
