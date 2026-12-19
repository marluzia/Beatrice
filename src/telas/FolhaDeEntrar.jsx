import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icone from "../componentes/Icone.jsx";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import { dadosDoLink } from "../nucleo/compartilhar/link.js";

/**
 * Lê um arquivo .ceder.json escolhido pela pessoa e abre o conjunto que veio
 * nele. Usado em Entrar (no Início) e em Perfil → Trazer de um arquivo.
 */
export function abrirArquivoDeConjunto(arquivo, { acoes, abrir }) {
  if (!arquivo) return;
  const leitor = new FileReader();
  leitor.onload = () => {
    const id = acoes.importar(String(leitor.result));
    if (!id) {
      window.alert("Não consegui ler esse arquivo como um conjunto da CEDER. O arquivo certo termina em .ceder.json e sai de Configurar conjunto → Baixar.");
      return;
    }
    abrir(id);
  };
  leitor.onerror = () => window.alert("Não consegui abrir esse arquivo. Tente baixá-lo de novo.");
  leitor.readAsText(arquivo);
}

/**
 * Entrar num conjunto que já existe: pelo link que alguém mandou (colado
 * aqui) ou por um arquivo .ceder.json. O conjunto chega como uma cópia neste
 * navegador e abre na hora.
 */
export default function FolhaDeEntrar({ app, aoFechar }) {
  const [link, setLink] = useState("");
  const [abrindo, setAbrindo] = useState(false);
  const arquivo = useRef(null);
  const valido = Boolean(dadosDoLink(link.trim()));

  // Com a folha aberta, a barra de baixo sai: Cancelar e Entrar ficam no lugar dela.
  const { esconderBarra } = app;
  useEffect(() => {
    esconderBarra?.(true);
    return () => esconderBarra?.(false);
  }, [esconderBarra]);

  const entrar = async () => {
    if (!valido) {
      window.alert("Cole o link que recebeu: ele tem “#conjunto=” no meio.");
      return;
    }
    setAbrindo(true);
    const deu = await app.entrarPeloLink(link);
    setAbrindo(false);
    if (deu) aoFechar();
  };

  return createPortal(
    <FolhaDeLancamento titulo="Entrar num conjunto" aoFechar={aoFechar} classe="folha--lancamento folha--entrar">
      <div className="entrar-conjunto">
        <p className="texto-apoio texto-apoio--sem-margem">
          Alguém do grupo já criou o conjunto? Peça o link (três pontos do conjunto → Compartilhar) e cole aqui.
        </p>
        <label className="campo-novo">
          <span className="rotulo">Link do conjunto</span>
          <input
            className="caixa caixa--texto"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://…#conjunto=…"
            aria-label="Link do conjunto"
            autoComplete="off"
          />
        </label>
        <button type="button" className="botao botao--fantasma botao--largo" onClick={() => arquivo.current?.click()}>
          <Icone nome="subir" tamanho={20} /> Ou trazer de um arquivo
        </button>
        <input
          type="file"
          accept=".json,application/json"
          ref={arquivo}
          style={{ display: "none" }}
          onChange={(e) => {
            abrirArquivoDeConjunto(e.target.files?.[0], app);
            e.target.value = "";
          }}
        />
        <p className="nota-tipo">
          O conjunto chega como uma cópia neste aparelho: o que mudar aqui ainda não muda para quem enviou.
        </p>

        <div className="rodape-fixo rodape-fixo--dois">
          <button type="button" className="botao botao--fantasma" onClick={aoFechar}>
            Cancelar
          </button>
          <button
            type="button"
            className={`botao ${valido && !abrindo ? "" : "botao--esmaecido"}`}
            aria-disabled={!valido || abrindo}
            onClick={entrar}
          >
            {abrindo ? "Abrindo…" : "Entrar"}
          </button>
        </div>
      </div>
    </FolhaDeLancamento>,
    document.body,
  );
}
