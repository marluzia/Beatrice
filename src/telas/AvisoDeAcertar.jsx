import { createPortal } from "react-dom";
import FolhaDeLancamento from "../componentes/FolhaDeLancamento.jsx";
import RodapeDeLancar from "../componentes/RodapeDeLancar.jsx";
import { encerra } from "../nucleo/modos.js";
import { acertaDesde, DIAS_MINIMOS, janelaDoAcerto } from "../nucleo/periodos.js";
import { curta, diasAte, hojeISO } from "../nucleo/resumo.js";
import { somarDias } from "../nucleo/agenda/datas.js";

/**
 * O aviso de acertar o conjunto. Aparece ao entrar no assistente e, com
 * `efetiva`, ao ir para as Transferências, que é onde o acerto passa a valer.
 * Diz o que não se altera mais depois, e o que continua em aberto. Se o
 * período ainda não tem 25 dias, barra ali mesmo e diz quando vai dar.
 */
export default function AvisoDeAcertar({ estado, modo, efetiva = false, aoContinuar, aoFechar }) {
  const fim = encerra(modo);
  const nome = modo?.chave === "temporada" ? "a temporada" : "o evento";
  const hoje = hojeISO();
  const desde = fim ? null : acertaDesde(estado, hoje);
  const ultimoDia = fim ? null : somarDias(janelaDoAcerto(estado, hoje).ate, -1);
  // Antes dos 25 dias, o aviso barra: não há como continuar.
  if (desde) {
    const faltam = diasAte(hoje, desde);
    return createPortal(
      <FolhaDeLancamento titulo="Ainda não dá para acertar" aoFechar={aoFechar}>
        <div className="tela aviso-de-acertar">
          <p>
            O período precisa ter ao menos {DIAS_MINIMOS} dias. {faltam === 1 ? "Falta" : "Faltam"}{" "}
            <strong>
              {faltam} {faltam === 1 ? "dia" : "dias"}
            </strong>
            : dá para acertar a partir de <strong>{curta(desde)}</strong>.
          </p>
          <div className="rodape-fixo">
            <button type="button" className="botao botao--largo" onClick={aoFechar}>
              Entendi
            </button>
          </div>
        </div>
      </FolhaDeLancamento>,
      document.body,
    );
  }
  return createPortal(
    <FolhaDeLancamento titulo={efetiva ? "Acertar o conjunto?" : "Confira tudo antes"} aoFechar={aoFechar}>
      <div className="tela aviso-de-acertar">
        {efetiva && (
          <p>
            Continuando, <strong>{fim ? `${nome} se encerra` : "o período fecha agora"}</strong>, e não dá para voltar atrás
            {fim ? " (só o administrador reativa)" : ""}.
            {ultimoDia === hoje ? " O próximo período começa amanhã." : ""}
          </p>
        )}
        <p>
          {efetiva ? "Não" : "O acerto vale a partir das Transferências. Depois dele, não"} será possível alterar os dados {fim ? `d${nome}` : "do período"}:{" "}
          <strong>despesas pagas{fim ? "" : " e registradas, registros"} e lembretes</strong>.
        </p>
        <p>
          {fim
            ? "As transferências que não foram confirmadas continuam pendentes."
            : "As transferências que não foram confirmadas entram na conta novamente, no próximo período."}
        </p>
        <p>As despesas pendentes, que ninguém pagou ainda, ficam de fora e continuam pendentes.</p>
        <RodapeDeLancar rotulo={efetiva ? "Acertar" : "Continuar"} aoLancar={aoContinuar} />
      </div>
    </FolhaDeLancamento>,
    document.body,
  );
}
