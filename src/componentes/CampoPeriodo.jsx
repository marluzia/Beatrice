import { useState } from "react";
import { somarDias } from "../nucleo/calendario.js";
import CampoData from "./CampoData.jsx";
import { FolhaDePeriodo } from "./EscolhaDeDatas.jsx";

const menor = (a, b) => (!a ? b : !b ? a : a < b ? a : b);
const maior = (a, b) => (!a ? b : !b ? a : a > b ? a : b);

/**
 * Início e fim de um período: dois campos de data que abrem o mesmo
 * calendário, em que se marcam os dois dias. Quem está no teclado também pode
 * digitar. `ate` é o último dia, incluído; `aoMudar(de, ate)` traz os dois.
 *
 * Sem `opcional`, as datas nunca ficam vazias, e digitar um início novo traz o
 * fim junto, para caber no tamanho permitido. Vai dentro de uma linha de
 * campos: não tem caixa própria.
 */
export default function CampoPeriodo({
  de,
  ate,
  aoMudar,
  titulo = "Escolher período",
  rotulos = ["Início", "Fim"],
  etiquetas,
  min,
  max,
  minimoDeDias = 1,
  maximoDeDias = null,
  travado = false,
  opcional = false,
}) {
  // Aberto por qual campo ("de" ou "ate") e se foi pelo teclado.
  const [aberto, setAberto] = useState(null);
  const fimMinimo = de ? somarDias(de, minimoDeDias - 1) : min;
  const fimMaximo = de && maximoDeDias ? menor(somarDias(de, maximoDeDias - 1), max) : max;

  const digitarInicio = (v) => {
    if (opcional) return aoMudar(v, ate);
    if (!v) return;
    const teto = maximoDeDias ? menor(somarDias(v, maximoDeDias - 1), max) : max;
    aoMudar(v, menor(maior(ate, somarDias(v, minimoDeDias - 1)), teto));
  };
  const digitarFim = (v) => {
    if (opcional) return aoMudar(de, v);
    if (v) aoMudar(de, v);
  };

  return (
    <>
      <CampoData
        rotulo={rotulos[0]}
        valor={de}
        min={min}
        max={max}
        desabilitado={travado}
        aoMudar={digitarInicio}
        etiqueta={etiquetas[0]}
        aoAbrir={(comFoco) => setAberto({ lado: "de", comFoco })}
      />
      <CampoData
        rotulo={rotulos[1]}
        valor={ate}
        min={opcional ? min : fimMinimo}
        max={opcional ? max : fimMaximo}
        aoMudar={digitarFim}
        etiqueta={etiquetas[1]}
        aoAbrir={(comFoco) => setAberto({ lado: "ate", comFoco })}
      />
      {aberto && (
        <FolhaDePeriodo
          titulo={titulo}
          de={de}
          ate={ate}
          ladoInicial={aberto.lado}
          comFoco={aberto.comFoco}
          min={min}
          max={max}
          minimoDeDias={minimoDeDias}
          maximoDeDias={maximoDeDias}
          travado={travado}
          aoConfirmar={(novoDe, novoAte) => {
            aoMudar(novoDe, novoAte);
            setAberto(null);
          }}
          aoLimpar={
            opcional && (de || ate)
              ? () => {
                  aoMudar(null, null);
                  setAberto(null);
                }
              : null
          }
          aoFechar={() => setAberto(null)}
        />
      )}
    </>
  );
}
