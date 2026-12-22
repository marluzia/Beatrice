/**
 * Os ícones de traço do app, desenhados num quadro de 24×24 com a cor do
 * texto. Um nome, um desenho: `<Icone nome="sino" />`.
 */
const DESENHOS = {
  casa: <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  conjuntos: (
    <>
      <circle cx="9" cy="9.5" r="4.6" />
      <circle cx="15" cy="9.5" r="4.6" />
      <circle cx="12" cy="14.5" r="4.6" />
    </>
  ),
  // Os círculos concêntricos: o que aconteceu em volta de você.
  atividade: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5.2" />
      <circle cx="12" cy="12" r="1.9" />
    </>
  ),
  circulo: <circle cx="12" cy="12" r="8" />,
  mais: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  atualizar: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.5 4.5v4h-4" />
    </>
  ),
  busca: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  sino: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  voltar: <path d="M15 5l-7 7 7 7" />,
  seta: <path d="M9 5l7 7-7 7" />,
  baixo: <path d="M6 9l6 6 6-6" />,
  enviar: <path d="M20 4 3.5 10.6l6.8 2.9L13.2 20.4z M10.3 13.5 20 4" />,
  relogio: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  lapis: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  ajustes: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" />
    </>
  ),
  receber: (
    <>
      <path d="M12 4v10M8 10l4 4 4-4" />
      <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
    </>
  ),
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2v2h-2zM18 14h2M14 18v2M17.5 17.5h2.5v2.5" />
    </>
  ),
  escanear: (
    <>
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <path d="M8 10h8M8 14h5" />
    </>
  ),
  raio: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />,
  // A despesa: a moeda e, um pouco sobre o lado direito dela, a seta para cima,
  // centrada na altura da moeda (o dinheiro que sai). O contorno da moeda se
  // abre em volta da seta, sem encostar nela.
  despesa: (
    <>
      <path d="M13.5 18.06A7 7 0 1 1 13.5 5.94" />
      <path d="M12.2 9.6c-.4-.7-1.2-1.1-2.2-1.1-1.3 0-2.3.7-2.3 1.7 0 2.3 4.6 1.2 4.6 3.4 0 1-1 1.8-2.3 1.8-1.1 0-2-.5-2.4-1.3M10 7.3v1.2M10 15.5v1.2" />
      <path d="M16.5 17V7M14.3 9.2 16.5 7l2.2 2.2" />
    </>
  ),
  // Acertar: a mão estendida e, acima, meia seta para cima e meia para baixo.
  acertar: (
    <>
      <path d="M2.5 14v7" />
      <path d="M2.5 15.4h2.6l3.1-1.5h4.6a1.6 1.6 0 0 1 0 3.2H10" />
      <path d="M13.6 16.4l4.6-2.3a1.6 1.6 0 0 1 1.8 2.6l-5.4 3.9a3 3 0 0 1-1.7.6H2.5" />
      <path d="M9.5 11V2.8L6.8 5.5M14.5 2.8V11l2.7-2.7" />
    </>
  ),
  // A pasta de arquivo: ver o que foi lançado.
  pasta: (
    <>
      <path d="M3.5 7V18a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V9.5a2 2 0 0 0-2-2h-6.3l-2-3H5.5a2 2 0 0 0-2 2z" />
      <path d="M3.5 11h17" />
    </>
  ),
  agenda: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  // O lápis no papel: editar um lançamento.
  editar: (
    <>
      <path d="M13 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" />
      <path d="M17.6 3.6a1.8 1.8 0 0 1 2.6 2.6L12.5 14l-3.3.8.8-3.3z" />
    </>
  ),
  documento: (
    <>
      <path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z" />
      <path d="M14 3.5V8h4M9 12h6M9 15.5h6" />
    </>
  ),
  // O registro: o medidor, só o arco da meia-lua e o ponteiro.
  registro: (
    <>
      <path d="M3.5 16a8.5 8.5 0 0 1 17 0" />
      <path d="M12 16l3.8-4.6" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  // Contato: o boneco e, ao lado, o @ de quem tem conta no app.
  contato: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" />
      <circle cx="18.3" cy="10.2" r="1.4" />
      <path d="M19.7 9.2v1.7a1.1 1.1 0 0 0 2.2 0v-.7a3.6 3.6 0 1 0-1.5 2.9" />
    </>
  ),
  // Convidado: o boneco de contorno tracejado (entra sem conta no app).
  convidado: (
    <>
      <circle cx="12" cy="8.5" r="3.5" strokeDasharray="2.2 1.9" />
      <path d="M5.5 20a6.5 6.5 0 0 1 13 0" strokeDasharray="2.4 2" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  itens: <path d="M12 3.5l7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7zM4.5 7.7L12 12l7.5-4.3M12 12v8.5" />,
  engrenagem: (
    <>
      <path d="M10.3 4.5h3.4l.5 2.3 1.5.8 2.2-.9 1.7 2.9-1.7 1.6v1.6l1.7 1.6-1.7 2.9-2.2-.9-1.5.8-.5 2.3h-3.4l-.5-2.3-1.5-.8-2.2.9-1.7-2.9 1.7-1.6v-1.6L4.4 9.6l1.7-2.9 2.2.9 1.5-.8z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.4-2h5.6l1.4 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <circle cx="12" cy="13" r="3.4" />
    </>
  ),
  importar: (
    <>
      <path d="M12 3.5v11M8 10.5l4 4 4-4" />
      <path d="M5 15.5v3A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-3" />
    </>
  ),
  // Catalogar: o rótulo (a etiqueta com o furo).
  rotulo: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h6.2a2 2 0 0 1 1.4.6l6.8 6.8a2 2 0 0 1 0 2.8l-5.7 5.7a2 2 0 0 1-2.8 0L4.6 13.1a2 2 0 0 1-.6-1.4Z" />
      <circle cx="8.3" cy="8.3" r="1.3" />
    </>
  ),
  // Exportar: a seta sai da caixa, para cima.
  exportar: (
    <>
      <path d="M12 15V3.5M8 7.5l4-4 4 4" />
      <path d="M5 13.5v5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-5" />
    </>
  ),
  // A calculadora do campo de valor: o visor e as teclas.
  calculadora: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M8 7h8M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01M15.5 18h.01" />
    </>
  ),
  // O alfinete de fixar no quadro.
  pin: <path d="M9 3.5h6M10 3.5v6L6.5 13.5h11L14 9.5v-6M12 13.5V21" />,
  pontos: (
    <>
      <circle cx="12" cy="5.5" r="1.1" />
      <circle cx="12" cy="12" r="1.1" />
      <circle cx="12" cy="18.5" r="1.1" />
    </>
  ),
  // Os três pontos deitados: "tem mais".
  reticencias: (
    <>
      <circle cx="5.5" cy="12" r="1.1" />
      <circle cx="12" cy="12" r="1.1" />
      <circle cx="18.5" cy="12" r="1.1" />
    </>
  ),
  saldos: <path d="M5 12h14M12 5v7M8 19h8" />,
  regua: (
    <>
      <path d="M3 8h8M17 8h4M3 16h4M13 16h8" />
      <circle cx="14" cy="8" r="3" />
      <circle cx="10" cy="16" r="3" />
    </>
  ),
  trocar: <path d="M5 8.5h13l-3.5-3.5M19 15.5H6l3.5 3.5" />,
  copiar: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  lixo: <path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />,
  baixar: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" />,
  subir: <path d="M12 20V9M7.5 13.5 12 9l4.5 4.5M5 4h14" />,
  lista: <path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01" />,
  nota: (
    <>
      <path d="M5 4.5h14v10l-5 5H5z" />
      <path d="M14 19.5v-5h5" />
    </>
  ),
  pessoas: (
    <>
      <circle cx="9" cy="8.5" r="3.4" />
      <path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0" />
      <path d="M15.2 5.4a3.4 3.4 0 0 1 0 6.3M17.4 13.6a6.2 6.2 0 0 1 3.8 5.9" />
    </>
  ),
  // A pizza com a fatia destacada: para onde foi o dinheiro.
  analise: (
    <>
      <path d="M11 4.2A8 8 0 1 0 19.8 13H11z" />
      <path d="M14 3.2V10h6.8A7 7 0 0 0 14 3.2z" />
    </>
  ),
  pessoa: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  // O boneco no lugar do monograma, com o ponto da marca ao lado.
  perfil: (
    <>
      <circle cx="10" cy="8.3" r="3.8" />
      <path d="M3 20a7 7 0 0 1 14 0" />
      <circle cx="20.6" cy="19" r="1.7" fill="currentColor" stroke="none" />
    </>
  ),
  ciclo: (
    <>
      <path d="M19 12a7 7 0 0 1-12.2 4.7M5 12a7 7 0 0 1 12.2-4.7" />
      <path d="M17.5 3.5v4h-4M6.5 20.5v-4h4" />
    </>
  ),
};

export default function Icone({ nome, tamanho = 22, espessura = 1.8, className = "", titulo }) {
  const desenho = DESENHOS[nome];
  if (!desenho) return null;
  const cheio = nome === "pontos" || nome === "reticencias";
  return (
    <svg
      className={`icone ${className}`}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill={cheio ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={espessura}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={titulo ? undefined : "true"}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
    >
      {desenho}
    </svg>
  );
}
