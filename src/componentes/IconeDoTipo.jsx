/**
 * As figuras de cada tipo de conjunto (e das ações de criar): formas
 * geométricas chapadas em azul, vermelho, mostarda, verde e preto, num
 * azulejo arredondado. Cada tipo tem a sua, para a lista bater o olho.
 */
const AZUL = "#3f7fae";
const VERMELHO = "#b4432f";
const OURO = "#c9962a";
const VERDE = "#23633f";
const TINTA = "#1b1a17";
const LARANJA = "#d9772b";
const MARROM = "#5c3a21";

const arco = (x0, x1, topo, base) => {
  const r = (x1 - x0) / 2;
  return `M${x0} ${base}V${topo + r}A${r} ${r} 0 0 1 ${x1} ${topo + r}V${base}Z`;
};

const FIGURAS = {
  // Um cone de cabeça para baixo com confete saindo: a festa (um pouco menor, para caber com folga no azulejo).
  evento: {
    fundo: "#e6dcc6",
    desenho: (
      <g transform="translate(24 24) scale(0.84) translate(-24 -24)">
        <path d="M12.5 22h23L24 42.5z" fill={TINTA} />
        <circle cx="18.5" cy="14.5" r="6.5" fill={AZUL} />
        <circle cx="31" cy="13" r="4.3" fill={VERMELHO} />
        <circle cx="25.5" cy="6.2" r="2.7" fill={OURO} />
      </g>
    ),
  },
  // A montanha e o morro, sem o sol.
  temporada: {
    fundo: "#e6dcc6",
    desenho: (
      <>
        <path d="M22 39c0-6 4.5-10 10-10s8 3.5 8 10z" fill={VERDE} />
        <path d="M8 39 18 20l10 19z" fill={TINTA} />
      </>
    ),
  },
  familia: {
    fundo: "#e6dcc6",
    desenho: (
      <>
        <path d={arco(21, 37, 13, 38)} fill={MARROM} />
        <path d={arco(10, 25, 16, 38)} fill={LARANJA} />
      </>
    ),
  },
  multipro: {
    fundo: "#e6dcc6",
    desenho: (
      <>
        <path d="M11 28a13 13 0 0 1 26 0z" fill={OURO} />
        <path d="M24 10v15l8-2z" fill={VERDE} />
        <path d="M9 29h30l-5 9H14z" fill={TINTA} />
      </>
    ),
  },
  novoConjunto: {
    fundo: "#2c2a26",
    desenho: (
      <>
        <circle cx="17" cy="20" r="9" fill={AZUL} />
        <path d="M13 36 24 15l11 21z" fill={OURO} />
        <rect x="26" y="27" width="11" height="11" fill={VERMELHO} />
      </>
    ),
  },
};

// A moradia tem a mesma figura do familiar: na criação, o familiar é uma categoria da moradia.
FIGURAS.moradia = FIGURAS.familia;

export default function IconeDoTipo({ tipo, tamanho = 56, semFundo = false }) {
  const figura = FIGURAS[tipo] ?? FIGURAS.evento;
  return (
    <svg className="icone-do-tipo" width={tamanho} height={tamanho} viewBox="0 0 48 48" aria-hidden="true">
      {!semFundo && <rect width="48" height="48" rx="11" fill={figura.fundo} />}
      {figura.desenho}
    </svg>
  );
}
