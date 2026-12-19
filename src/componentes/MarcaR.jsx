/**
 * A marca da CEDER: o monograma minimalista (o "r" que se enlaça num "e", com
 * a ponta chanfrada e o ponto), vetorizado a partir de
 * `src/marca/monograma.png`.
 *
 * O ponto é a moeda, e isso carrega sentido: sem o ponto (`simples`, ou
 * `comPonto={false}`) é a marca sem moeda nenhuma em jogo. No `QuemCede`
 * isso vira interface: quando sobra ou falta centavo, o monograma aparece sem
 * o ponto, e o ponto acende quando a casa escolhe quem fica com a moeda. A
 * caixa do desenho não muda quando o ponto some, para a marca ficar no mesmo
 * lugar e o ponto aparecer no lugar dele, sem empurrar nada.
 */

const MONOGRAMA = {
  // A caixa do desenho, no sistema de coordenadas do PNG original (1254 × 1254).
  x: 280,
  y: 306,
  largura: 696,
  altura: 600,
  // O "r" e o "e" numa peça só; o olho do "e" é um furo (evenodd).
  corpo:
    "M289 549 L535 549 C570 430 650 318 752 318 C822 318 868 354 868 420 C868 505 760 611 595 611 C590 730 640 840 740 838 L818 828 L765 895 C590 912 520 780 520 611 L362 611 L362 891 L289 891 Z M605 549 C625 470 700 377 765 377 C790 377 800 400 793 430 C775 500 700 549 605 549 Z",
  ponto: { cx: 909, cy: 840, r: 56 },
};

export default function MarcaR({
  tamanho = 44,
  titulo = "CEDER",
  comPonto = true,
  simples = false,
  cor = "currentColor",
  className = "marca-r",
}) {
  // A marca simples não tem ponto para acender: é a marca sem moeda.
  const marca = MONOGRAMA;
  const mostraPonto = !simples && comPonto;

  return (
    <svg
      viewBox={`${marca.x} ${marca.y} ${marca.largura} ${marca.altura}`}
      height={tamanho}
      width={(tamanho * marca.largura) / marca.altura}
      role="img"
      aria-label={titulo}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{titulo}</title>
      <path d={marca.corpo} fill={cor} fillRule="evenodd" />
      {mostraPonto && <circle cx={marca.ponto.cx} cy={marca.ponto.cy} r={marca.ponto.r} fill={cor} />}
    </svg>
  );
}
