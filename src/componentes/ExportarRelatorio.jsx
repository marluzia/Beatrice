import { createPortal } from "react-dom";
import FolhaDeLancamento from "./FolhaDeLancamento.jsx";
import Icone from "./Icone.jsx";
import { mostrarAviso } from "./Interface.jsx";

/**
 * Exportar um relatório (de um conjunto) ou um recibo (de uma despesa): sempre
 * as mesmas três opções, em PDF, em JPG e
 * Compartilhar. O PDF sai pela impressão do navegador ("Salvar como PDF");
 * o JPG é o relatório em texto desenhado numa imagem, baixada na hora.
 */

/** Imprime só o relatório: a classe no body esconde o resto da tela durante a impressão. */
export function imprimirRelatorio(texto = null) {
  // Sem o relatório montado na tela (um período já fechado), imprime o texto dele.
  let avulso = null;
  if (texto) {
    avulso = document.createElement("div");
    avulso.className = "impresso impresso--texto";
    const pre = document.createElement("pre");
    pre.textContent = texto;
    avulso.appendChild(pre);
    document.body.appendChild(avulso);
  }
  const limpar = () => {
    document.body.classList.remove("imprimindo-relatorio");
    avulso?.remove();
    window.removeEventListener("afterprint", limpar);
  };
  document.body.classList.add("imprimindo-relatorio");
  window.addEventListener("afterprint", limpar);
  try {
    window.print();
  } catch {
    limpar();
  }
}

/** A altura máxima de cada imagem: acima disso, o relatório sai em mais de um JPG. */
const ALTURA_MAXIMA = 12000;

/** Quebra uma linha para caber na largura, palavra a palavra (ou caractere a caractere, se preciso). */
function quebrar(ctx, linha, largura) {
  if (ctx.measureText(linha).width <= largura) return [linha];
  const saida = [];
  let atual = "";
  for (const palavra of linha.split(/(\s+)/)) {
    const tentativa = atual + palavra;
    if (ctx.measureText(tentativa).width <= largura) {
      atual = tentativa;
      continue;
    }
    if (atual.trim()) saida.push(atual.trimEnd());
    atual = palavra.trimStart();
    while (ctx.measureText(atual).width > largura) {
      let n = atual.length - 1;
      while (n > 1 && ctx.measureText(atual.slice(0, n)).width > largura) n--;
      saida.push(atual.slice(0, n));
      atual = atual.slice(n);
    }
  }
  if (atual) saida.push(atual);
  return saida;
}

function baixarBlob(blob, nome) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** O relatório em JPG: o título no alto e o texto em fonte mono, em fundo claro. */
export function relatorioEmJPG(texto, { titulo, arquivo, oque = "relatório" }) {
  const LARGURA = 1240;
  const MARGEM = 72;
  const FONTE = 24;
  const LINHA = 36;
  const TOPO = 150;
  const MONO = `${FONTE}px "IBM Plex Mono", ui-monospace, monospace`;

  const medidor = document.createElement("canvas").getContext?.("2d");
  if (!medidor) return mostrarAviso("Este navegador não consegue gerar a imagem.");
  medidor.font = MONO;
  const linhas = String(texto)
    .split("\n")
    .flatMap((l) => (l.trim() === "" ? [""] : quebrar(medidor, l, LARGURA - 2 * MARGEM)));

  // Em partes, para nenhuma imagem passar do que os navegadores aceitam.
  const porParte = Math.max(1, Math.floor((ALTURA_MAXIMA - TOPO - MARGEM) / LINHA));
  const partes = [];
  for (let i = 0; i < linhas.length; i += porParte) partes.push(linhas.slice(i, i + porParte));
  if (partes.length === 0) partes.push([]);

  const base = String(arquivo).replace(/\.[a-z0-9]+$/i, "");
  partes.forEach((parte, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = LARGURA;
    canvas.height = TOPO + parte.length * LINHA + MARGEM;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1b1a17";
    ctx.textBaseline = "top";
    ctx.font = `700 40px "Instrument Sans", system-ui, sans-serif`;
    ctx.fillText(partes.length > 1 ? `${titulo} (${i + 1}/${partes.length})` : titulo, MARGEM, MARGEM);
    ctx.fillStyle = "#c9962a";
    ctx.fillRect(MARGEM, TOPO - 24, LARGURA - 2 * MARGEM, 3);
    ctx.fillStyle = "#1b1a17";
    ctx.font = MONO;
    parte.forEach((l, j) => ctx.fillText(l, MARGEM, TOPO + j * LINHA));
    const nome = partes.length > 1 ? `${base}-${i + 1}.jpg` : `${base}.jpg`;
    canvas.toBlob((blob) => blob && baixarBlob(blob, nome), "image/jpeg", 0.92);
  });
  const nomeDoQue = `${oque[0].toUpperCase()}${oque.slice(1)}`;
  mostrarAviso(partes.length > 1 ? `${nomeDoQue} baixado em ${partes.length} imagens JPG.` : `${nomeDoQue} baixado em JPG.`);
}

/** Compartilhar um texto pelo compartilhar do aparelho; sem ele, copiado. */
export async function compartilharTexto(titulo, texto, copiado = "Copiado.") {
  try {
    if (navigator.share) {
      await navigator.share({ title: titulo, text: texto });
      return;
    }
    await navigator.clipboard.writeText(texto);
    mostrarAviso(copiado);
  } catch {
    /* cancelado ou sem área de transferência */
  }
}

function Opcao({ rotulo, icone, subtitulo, aoClicar }) {
  return (
    <button type="button" className="calculadora-do-conjunto__opcao" aria-label={rotulo} onClick={aoClicar}>
      <span className="calculadora-do-conjunto__icone" aria-hidden="true">
        <Icone nome={icone} tamanho={20} />
      </span>
      <span className="calculadora-do-conjunto__textos" aria-hidden="true">
        <strong>{rotulo}</strong>
        <span>{subtitulo}</span>
      </span>
      <Icone nome="seta" tamanho={18} />
    </button>
  );
}

/** As três opções de exportar um relatório ou um recibo (`oque`): PDF, JPG e Compartilhar. */
export default function OpcoesDeExportar({ aoPDF, aoJPG, aoCompartilhar, sobreCompartilhar = "o resumo, para o grupo", oque = "relatório" }) {
  return (
    <div className="cartao-lista">
      <Opcao rotulo="Emitir em PDF" icone="documento" subtitulo={`imprimir ou salvar o ${oque}`} aoClicar={aoPDF} />
      <Opcao rotulo="Baixar em JPG" icone="camera" subtitulo={`o ${oque} numa imagem`} aoClicar={aoJPG} />
      <Opcao rotulo="Compartilhar" icone="enviar" subtitulo={sobreCompartilhar} aoClicar={aoCompartilhar} />
    </div>
  );
}

/**
 * O modal de exportar: "Exportar relatório" (o de um conjunto) ou "Exportar
 * recibo" (o de uma despesa). `texto` é uma função: só se monta ao escolher.
 */
export function FolhaDeExportar({ oque, titulo, texto, arquivo, aoFechar }) {
  const depois = (fazer) => () => {
    aoFechar();
    fazer();
  };
  return createPortal(
    <FolhaDeLancamento titulo={`Exportar ${oque}`} aoFechar={aoFechar} classe="folha--operacoes">
      <OpcoesDeExportar
        oque={oque}
        aoPDF={depois(() => imprimirRelatorio(texto()))}
        aoJPG={depois(() => relatorioEmJPG(texto(), { titulo, arquivo, oque }))}
        aoCompartilhar={depois(() => compartilharTexto(titulo, texto(), `${oque[0].toUpperCase()}${oque.slice(1)} copiado.`))}
        sobreCompartilhar={`o ${oque}, para o grupo`}
      />
    </FolhaDeLancamento>,
    document.body,
  );
}
