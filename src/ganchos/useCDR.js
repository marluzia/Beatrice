import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  comRateioDoModo,
  estadoDeCriacao,
  estadoInicial,
  novaPessoa,
  novoLembrete,
} from "../nucleo/estadoInicial.js";
import { atividadeDe, hojeISO, medeHoras, nomeDe, quemSouEu, resumoDoConjunto } from "../nucleo/resumo.js";
import { comMovimento } from "../nucleo/movimentos.js";
import { adminsDe, carimbo, comAdmin, temRegistroFechado } from "../nucleo/autoria.js";
import { comMarcacao } from "../nucleo/marcacao.js";
import { DIAS_DA_TEMPORADA, DIAS_MINIMOS_DA_TEMPORADA, acertarHoje, inicioTravado, noTamanhoDoPeriodo, rolarPeriodos } from "../nucleo/periodos.js";
import { conferirCessoes, responderCessao as comResposta } from "../nucleo/votacao.js";
import { guardarPerfil, lerPerfil, perfilVazio } from "../nucleo/perfil.js";
import {
  corteNosLimites,
  corteValido,
  janelaDoFechamento,
  limitesDaTemporada,
  limitesDoCorte,
  partesDoDia,
  mesDaMaiorParte,
  periodoDasFaturas,
  somarDias,
  janelaNosLimitesDeHoje,
} from "../nucleo/agenda/datas.js";
import { calcular } from "../nucleo/adaptador.js";
import { criarItem, duplicarItem } from "../nucleo/catalogo.js";
import { comCategoriaNova, comCategoriaRenomeada, semCategoria } from "../nucleo/categorias.js";
import { calibragemFixa, modoDoConjunto, PADRAO, polaridadeDaPessoa, presetValido } from "../nucleo/modos.js";
import { novoId } from "../nucleo/formato.js";
import { MAXIMO_DE_CICLOS, novoCiclo, RECURSOS } from "../nucleo/ciclos.js";
import {
  apagarTudo as apagarTudoDoNavegador,
  carregarConjunto,
  criarConjunto,
  definirConjuntoAtual,
  exportarConjunto,
  importarConjunto,
  listarConjuntos,
  marcarComoVisto,
  removerConjunto,
  renomearConjunto,
  salvarConjunto,
} from "../nucleo/persistencia.js";

const registroFechado = (item, id) => (item.registrosDeUso ?? []).some((u) => u.id === id && u.fechadoEm);

const noDia = (estado, hoje) => {
  if (modoDoConjunto(estado).faturas === false) return estado;
  try {
    return rolarPeriodos(estado, calcular, hoje);
  } catch {
    return estado;
  }
};

export function useCDR() {
  const [idDoConjunto, setIdDoConjunto] = useState(null);
  const [estado, definir] = useState(null);

  const [revisao, revisar] = useState(0);
  const conjuntos = useMemo(() => listarConjuntos(), [revisao]);

  const [perfil, definirPerfilBruto] = useState(() => lerPerfil());
  const perfilAgora = useRef(perfil);
  perfilAgora.current = perfil;
  const autorDe = (e) => quemSouEu(e, perfilAgora.current);
  const criado = (e) => {
    const quem = autorDe(e) ?? adminsDe(e)[0] ?? null;
    return comMovimento(e, { tipo: "criou", quem, nomeDeQuem: quem ? nomeDe(e, quem) : perfilAgora.current?.nome?.trim() || "" });
  };
  const mudarPerfil = useCallback((mudar) => {
    definirPerfilBruto((p) => {
      const novo = mudar(p);
      guardarPerfil(novo);
      return novo;
    });
  }, []);

  const panorama = useMemo(
    () =>
      conjuntos
        .map((ficha) => {
          const e = carregarConjunto(ficha.id);
          if (!e) return null;
          try {
            const resumo = resumoDoConjunto(e, { perfil });
            return { ficha, estado: e, resumo, atividade: atividadeDe(e, { resultado: resumo.resultado }) };
          } catch {
            return { ficha, estado: e, resumo: null, atividade: [] };
          }
        })
        .filter(Boolean),
    [conjuntos, perfil],
  );

  const modo = modoDoConjunto(estado ?? { modo: PADRAO });

  const agendado = useRef(null);
  useEffect(() => {
    if (!idDoConjunto || !estado) return undefined;

    clearTimeout(agendado.current);
    agendado.current = setTimeout(() => {
      salvarConjunto(idDoConjunto, estado);
      revisar((n) => n + 1);
    }, 500);

    return () => clearTimeout(agendado.current);
  }, [estado, idDoConjunto]);

  const resultado = useMemo(() => (estado ? calcular(estado) : null), [estado]);

  const idAberto = useRef(null);
  idAberto.current = idDoConjunto;
  const diaConferido = useRef(null);
  useEffect(() => {
    const conferir = () => {
      const hoje = hojeISO();
      if (diaConferido.current === hoje) return;
      diaConferido.current = hoje;
      let mudou = false;
      for (const { id } of listarConjuntos()) {
        if (id === idAberto.current) continue;
        const e = carregarConjunto(id);
        const rolado = e && noDia(e, hoje);
        if (rolado && rolado !== e) mudou = salvarConjunto(id, rolado, { visto: false }) || mudou;
      }
      if (idAberto.current) definir((e) => e && noDia(e, hoje));
      if (mudou) revisar((n) => n + 1);
    };
    conferir();
    const relogio = setInterval(conferir, 60_000);
    document.addEventListener("visibilitychange", conferir);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", conferir);
    };
  }, []);
  const conferido = useRef(null);
  useEffect(() => {
    if (!estado || !idDoConjunto || conferido.current === idDoConjunto) return;
    conferido.current = idDoConjunto;
    const rolado = noDia(estado, hojeISO());
    if (rolado !== estado) definir(rolado);
  }, [estado, idDoConjunto]);

  const indicePorId = useMemo(() => {
    const mapa = {};
    (estado?.moradores ?? []).forEach((m, i) => (mapa[m.id] = i));
    return mapa;
  }, [estado?.moradores]);

  const abrirConjunto = useCallback((id) => {
    const carregada = carregarConjunto(id);
    if (!carregada) return false;

    definirConjuntoAtual(id);
    marcarComoVisto(id);
    setIdDoConjunto(id);
    definir(carregada);
    revisar((n) => n + 1);
    return true;
  }, []);

  const novoConjunto = useCallback((nome, chaveDoModo, quantasPessoas, chaveDoPreset) => {
    const inicial = criado(estadoInicial(chaveDoModo, quantasPessoas, chaveDoPreset));
    const id = criarConjunto(nome, inicial);

    setIdDoConjunto(id);
    definir(inicial);
    revisar((n) => n + 1);
    return id;
  }, []);

  const criarConjuntoNovo = useCallback(({ nome, ...pedido }) => {
    const inicial = criado({ ...estadoDeCriacao(pedido), itens: [] });
    const id = criarConjunto(nome, inicial);
    setIdDoConjunto(id);
    definir(inicial);
    revisar((n) => n + 1);
    return id;
  }, []);

  const fecharConjunto = useCallback(() => {
    clearTimeout(agendado.current);
    if (idDoConjunto && estado) salvarConjunto(idDoConjunto, estado);

    definirConjuntoAtual(null);
    setIdDoConjunto(null);
    definir(null);
    revisar((n) => n + 1);
  }, [idDoConjunto, estado]);

  const apagarConjunto = useCallback(
    (id) => {
      removerConjunto(id);
      if (id === idDoConjunto) {
        clearTimeout(agendado.current);
        setIdDoConjunto(null);
        definir(null);
      }
      revisar((n) => n + 1);
    },
    [idDoConjunto],
  );

  const apagarTudo = useCallback(() => {
    clearTimeout(agendado.current);
    setIdDoConjunto(null);
    definir(null);
    apagarTudoDoNavegador();
    definirPerfilBruto(perfilVazio());
    revisar((n) => n + 1);
  }, []);

  const recarregar = useCallback(() => revisar((n) => n + 1), []);

  const mexerNoConjunto = useCallback(
    (id, mudar) => {
      const salvo = carregarConjunto(id);
      if (!salvo) return;
      salvarConjunto(id, mudar(salvo));
      if (id === idDoConjunto) definir(mudar);
      revisar((n) => n + 1);
    },
    [idDoConjunto],
  );

  const renomear = useCallback((id, nome) => {
    renomearConjunto(id, nome);
    revisar((n) => n + 1);
  }, []);

  const exportar = useCallback(
    (id) => {
      if (id === idDoConjunto && estado) salvarConjunto(id, estado);
      return exportarConjunto(id);
    },
    [idDoConjunto, estado],
  );

  const importar = useCallback((texto) => {
    const id = importarConjunto(texto);
    if (id) revisar((n) => n + 1);
    return id;
  }, []);

  const mexerNoCiclo = (e, id, mudar) => ({
    ...e,
    ciclos: (e.ciclos ?? []).map((c) => (c.id === id ? mudar(c) : c)),
  });

  const adicionarCiclo = useCallback((nome, recurso) => {
    const novo = novoCiclo(nome, recurso);
    definir((e) => {
      if ((e.ciclos ?? []).length >= MAXIMO_DE_CICLOS) return e;
      return { ...e, ciclos: [...(e.ciclos ?? []), novo] };
    });
    return novo.id;
  }, []);

  const comFatura = (e, id, dados, marca = {}) => {
    const novo = mexerNoCiclo(e, id, (c) => ({
      ...c,
      ...marca,
      ativa: true,
      janela: dados.janela ?? c.janela,
      vencimento: dados.vencimento !== undefined ? dados.vencimento : c.vencimento,
      pagoPor: dados.pagoPor ?? null,
      pagoEm: dados.pagoPor
        ? dados.pagoEm
          ? dados.pagoEm.length > 10
            ? dados.pagoEm
            : `${dados.pagoEm}T12:00:00.000Z`
          :
            dados.pagoEm === null
            ? null
            : new Date().toISOString()
        : null,
      linhas: (c.linhas ?? []).map((l, i) =>
        dados.linhas?.[l.id]
          ? { ...l, ...dados.linhas[l.id] }
          : i === 0 && dados.total !== undefined
            ? { ...l, valor: String(dados.total), quantidade: String(dados.quantidade ?? l.quantidade ?? "") }
            : l,
      ),
      ...(dados.divisao ? { divisao: dados.divisao } : {}),
      ...(dados.participantes !== undefined ? { participantes: dados.participantes } : {}),
      ...(dados.rateio && (dados.divisao === "calculadora" || !RECURSOS[c.recurso]) ? { rateio: dados.rateio } : {}),
      ...Object.fromEntries(
        ["porcentagens", "valores", "cotas", "ajustes", "usosPorPessoa"].filter((k) => dados[k]).map((k) => [k, dados[k]]),
      ),
    }));
    if (dados.divisao === "calculadora") {
      const campos = ["consumoPorCiclo", "porHoraPorCiclo", "porUsoPorCiclo"];
      novo.itens = novo.itens.map((i) =>
        campos.some((k) => i[k] && id in i[k])
          ? Object.fromEntries(
              Object.entries(i).map(([k, v]) => (campos.includes(k) && v && id in v ? [k, Object.fromEntries(Object.entries(v).filter(([c]) => c !== id))] : [k, v])),
            )
          : i,
      );
    }
    const periodo = dados.janela ? { ...e.periodo, ...periodoDasFaturas(novo.ciclos, e.periodo) } : e.periodo;
    return { ...novo, periodo };
  };

  const lancarCiclica = useCallback((id, dados = {}) => {
    definir((e) => comFatura(e, id, dados, carimbo(autorDe(e))));
  }, []);

  const comEdicao = (e, ref, nome, mudancas) =>
    mudancas?.length
      ? {
          ...e,
          edicoes: [...(e.edicoes ?? []), { id: novoId("ed"), ref, nome: nome ?? "", mudancas, ...carimbo(autorDe(e)) }],
        }
      : e;

  const salvarEdicaoDaAvulsa = useCallback((id, campos, mudancas) => {
    definir((e) => {
      const antes = e.itens.find((i) => i.id === id);
      if (!antes || antes.fechadoEm) return e;
      const depois = { ...e, itens: e.itens.map((i) => (i.id === id ? { ...i, ...campos } : i)) };
      return comEdicao(depois, { tipo: "avulsa", id }, campos.nome ?? antes.nome, mudancas);
    });
  }, []);

  const salvarEdicaoDoItem = useCallback((id, item, mudancas, tipo = "avulsa") => {
    definir((e) => {
      const antes = e.itens.find((i) => i.id === id);
      if (!antes || antes.fechadoEm) return e;
      const fixo = {
        id,
        registrosDeUso: antes.registrosDeUso,
        lancadoPor: antes.lancadoPor,
        lancadoEm: antes.lancadoEm,
        criadoEm: antes.criadoEm,
      };
      const depois = { ...e, itens: e.itens.map((i) => (i.id === id ? { ...item, ...fixo } : i)) };
      return comEdicao(depois, { tipo, id }, item.nome ?? antes.nome, mudancas);
    });
  }, []);

  const salvarEdicaoDaCiclica = useCallback((id, dados, mudancas) => {
    definir((e) => {
      const antes = (e.ciclos ?? []).find((c) => c.id === id);
      if (!antes) return e;
      return comEdicao(comFatura(e, id, dados), { tipo: "ciclica", id }, antes.nome, mudancas);
    });
  }, []);

  const salvarEdicaoDoRegistro = useCallback((idDoItem, idDoUso, campos, mudancas) => {
    definir((e) => {
      const item = e.itens.find((i) => i.id === idDoItem);
      if (!item || registroFechado(item, idDoUso)) return e;
      const depois = {
        ...e,
        itens: e.itens.map((i) =>
          i.id !== idDoItem
            ? i
            : { ...i, registrosDeUso: (i.registrosDeUso ?? []).map((u) => (u.id === idDoUso ? { ...u, ...campos } : u)) },
        ),
      };
      return comEdicao(depois, { tipo: "registro", item: idDoItem, id: idDoUso }, item.nome, mudancas);
    });
  }, []);

  const salvarEdicaoDoLembrete = useCallback((id, campos, mudancas) => {
    definir((e) => {
      const antes = (e.lembretes ?? []).find((l) => l.id === id);
      if (!antes || antes.fechadoEm) return e;
      const depois = { ...e, lembretes: e.lembretes.map((l) => (l.id === id ? { ...l, ...campos } : l)) };
      const nome = (antes.tipo === "lista" ? campos.titulo ?? antes.titulo : campos.texto ?? antes.texto) || "Lembrete";
      return comEdicao(depois, { tipo: "lembrete", id }, nome, mudancas);
    });
  }, []);

  const definirJanelaDeCorte = useCallback((pedida, { minimo = null } = {}) => {
    let janela = pedida;
    if (!janela || !corteValido(janela)) return;
    definir((e) => {
      const travado = inicioTravado(e);
      if (travado) janela = { de: travado, ate: janela.ate > travado ? janela.ate : somarDias(travado, 1) };
      const dosCiclos = corteNosLimites(janela, limitesDoCorte(e.ciclos, minimo ? partesDoDia(hojeISO()) : e.periodo));
      let nosLimites = dosCiclos && janelaNosLimitesDeHoje(dosCiclos, hojeISO());
      if (minimo && nosLimites && !travado && janela.de >= minimo && janela.de < nosLimites.de) nosLimites = { ...nosLimites, de: janela.de };
      const nosLimitesTravado = nosLimites && travado ? { ...nosLimites, de: travado } : nosLimites;
      const atual = janelaDoFechamento(e.ciclos, e.periodo, e.corte);
      const ajustado = nosLimitesTravado && noTamanhoDoPeriodo(nosLimitesTravado, travado ? null : atual);
      if (!ajustado || ajustado.de >= ajustado.ate) return e;
      return {
        ...e,
        corte: ajustado,
        periodo: { ...e.periodo, ...(mesDaMaiorParte(ajustado) ?? {}) },
      };
    });
  }, []);

  const definirPeriodoDaTemporada = useCallback((inicio, fim) => {
    if (!inicio || !fim || fim < inicio) return;
    const limites = limitesDaTemporada(hojeISO());
    definir((e) => {
      const travado = inicioTravado(e);
      if (travado) {
        const pedido = [somarDias(fim, 1), somarDias(limites.max, 1)].sort()[0];
        const ate = pedido > travado ? pedido : somarDias(travado, 1);
        const corte = noTamanhoDoPeriodo({ de: travado, ate }, null, DIAS_DA_TEMPORADA, DIAS_MINIMOS_DA_TEMPORADA);
        if (!corte || corte.de >= corte.ate) return e;
        return { ...e, corte, periodo: { ...e.periodo, ...(mesDaMaiorParte(corte) ?? {}) } };
      }
      const atual = janelaDoFechamento(e.ciclos, e.periodo, e.corte);
      const pedido = corteNosLimites({ de: inicio, ate: somarDias(fim, 1) }, { de: limites.min, ate: somarDias(limites.max, 1) });
      let corte = pedido && noTamanhoDoPeriodo(pedido, atual, DIAS_DA_TEMPORADA, DIAS_MINIMOS_DA_TEMPORADA);
      const teto = somarDias(limites.max, 1);
      if (corte && corte.ate > teto) corte = { de: somarDias(teto, -DIAS_MINIMOS_DA_TEMPORADA), ate: teto };
      if (!corte || !corteValido(corte)) return e;
      return { ...e, corte, periodo: { ...e.periodo, ...(mesDaMaiorParte(corte) ?? {}) } };
    });
  }, []);

  const definirNaConta = useCallback((tipo, id, naConta) => {
    definir((e) =>
      tipo === "ciclica"
        ? { ...e, ciclos: e.ciclos.map((c) => (c.id === id ? { ...c, naConta: Boolean(naConta) } : c)) }
        : { ...e, itens: e.itens.map((i) => (i.id === id ? { ...i, naConta: Boolean(naConta) } : i)) },
    );
  }, []);

  const encerrarConjunto = useCallback(() => {
    definir((e) => ({ ...e, encerrado: { em: new Date().toISOString(), por: autorDe(e) ?? null } }));
  }, []);
  const reativarConjunto = useCallback(() => {
    definir((e) => ({ ...e, encerrado: null }));
  }, []);

  const restaurarPeriodo = useCallback((antes) => {
    if (!antes) return;
    definir((e) => ({ ...e, corte: antes.corte, periodo: antes.periodo, ciclos: antes.ciclos }));
  }, []);

  const alternarCorte = useCallback((ligar) => {
    definir((e) =>
      inicioTravado(e)
        ? e
        : ligar
        ? { ...e, corte: noTamanhoDoPeriodo(janelaDoFechamento(e.ciclos, e.periodo, null)) }
        : { ...e, corte: null },
    );
  }, []);

  const definirQuemCede = useCallback((id) => {
    definir((e) => ({ ...e, quemCede: id || null }));
  }, []);

  const definirCalibragem = useCallback((valor) => {
    definir((e) => {
      if (calibragemFixa(e) !== null || e.calibragem === valor) return e;
      return { ...e, calibragem: valor, quemCede: null };
    });
  }, []);

  const definirPreset = useCallback((chave) => {
    definir((e) => {
      const preset = presetValido(e.modo, chave);
      if (!preset || preset === e.preset) return e;

      const fixa = calibragemFixa({ modo: e.modo, preset });
      const calibragem = fixa ?? e.calibragem;
      const mudou = calibragem !== e.calibragem;
      return { ...e, preset, calibragem, quemCede: mudou ? null : e.quemCede };
    });
  }, []);

  const editarMorador = useCallback((id, campo, valor) => {
    definir((e) => ({
      ...e,
      moradores: e.moradores.map((m) => (m.id === id ? { ...m, [campo]: valor } : m)),
    }));
  }, []);

  const adicionarItem = useCallback((modelo, campos = {}) => {
    const id = novoId("i");
    definir((e) => ({
      ...e,
      itens: [
        ...e.itens,
        {
          ...comRateioDoModo(criarItem(modelo, e.moradores.map((m) => m.id)), modoDoConjunto(e)),
          id,
          criadoEm: new Date().toISOString(),
          lancadoPor: autorDe(e),
          ...campos,
        },
      ],
    }));
    return id;
  }, []);

  const adicionarCategoria = useCallback((nome) => {
    const chave = novoId("cat");
    definir((e) => comCategoriaNova(e, nome, chave));
    return chave;
  }, []);

  const renomearCategoria = useCallback((chave, nome) => {
    definir((e) => comCategoriaRenomeada(e, chave, nome));
  }, []);

  const apagarCategoria = useCallback((chave) => {
    definir((e) => semCategoria(e, chave));
  }, []);

  const removerItem = useCallback((id) => {
    definir((e) => ({ ...e, itens: e.itens.filter((i) => i.id !== id || i.fechadoEm || temRegistroFechado(i)) }));
  }, []);

  const editarItem = useCallback((id, campo, valor) => {
    definir((e) => ({
      ...e,
      itens: e.itens.map((i) => (i.id === id && !i.fechadoEm ? { ...i, [campo]: valor } : i)),
    }));
  }, []);

  const definirParticipantes = useCallback((idDoItem, ids) => {
    definir((e) => ({
      ...e,
      itens: e.itens.map((i) => (i.id === idDoItem && !i.fechadoEm ? { ...i, participantes: [...ids] } : i)),
    }));
  }, []);

  const duplicarUmItem = useCallback((idDoItem, { semRegistros = false } = {}) => {
    const id = novoId("i");
    definir((e) => {
      const i = e.itens.findIndex((x) => x.id === idDoItem);
      if (i < 0) return e;
      const itens = [...e.itens];
      itens.splice(i + 1, 0, {
        ...duplicarItem(e.itens[i]),
        ...(semRegistros ? { registrosDeUso: [] } : {}),
        id,
        criadoEm: new Date().toISOString(),
        ...carimbo(autorDe(e)),
      });
      return { ...e, itens };
    });
    return id;
  }, []);

  const alternarParticipante = useCallback((idDoItem, idDoMorador) => {
    definir((e) => ({
      ...e,
      itens: e.itens.map((i) =>
        i.id !== idDoItem || i.fechadoEm
          ? i
          : {
              ...i,
              participantes: i.participantes.includes(idDoMorador)
                ? i.participantes.filter((p) => p !== idDoMorador)
                : [...i.participantes, idDoMorador],
            },
      ),
    }));
  }, []);

  const alternarDiaDaPessoa = useCallback((idDoMorador, dia) => {
    definir((e) => {
      return {
        ...e,
        moradores: e.moradores.map((m) => {
          if (m.id !== idDoMorador) return m;
          const campo = polaridadeDaPessoa(e, m) === "presenca" ? "presencas" : "ausencias";
          const dias = Array.isArray(m[campo]) ? m[campo] : [];
          return {
            ...m,
            [campo]: dias.includes(dia)
              ? dias.filter((d) => d !== dia)
              : [...dias, dia].sort(),
          };
        }),
      };
    });
  }, []);

  const duplicarRegistro = useCallback((idDoItem, idDoUso, hoje) => {
    const id = novoId("ev");
    definir((e) => ({
      ...e,
      itens: e.itens.map((i) => {
        if (i.id !== idDoItem) return i;
        const original = (i.registrosDeUso ?? []).find((u) => u.id === idDoUso);
        if (!original) return i;
        const { fechadoEm: _fechado, valorFechado: _valor, ...aberto } = original;
        const copia = { ...aberto, id, data: hoje, participantes: [...(original.participantes ?? [])], ...carimbo(autorDe(e)) };
        return { ...i, registrosDeUso: [...(i.registrosDeUso ?? []), copia] };
      }),
    }));
    return id;
  }, []);

  const removerUso = useCallback((idDoItem, idDoUso) => {
    definir((e) => ({
      ...e,
      itens: e.itens.map((i) =>
        i.id !== idDoItem || registroFechado(i, idDoUso)
          ? i
          : { ...i, registrosDeUso: (i.registrosDeUso ?? []).filter((u) => u.id !== idDoUso) },
      ),
    }));
  }, []);

  const definirPagador = useCallback((alvo, id, quemPagou) => {
    definir((e) =>
      alvo === "fatura"
        ? mexerNoCiclo(e, id, (c) => ({
            ...c,
            pagoPor: quemPagou,
            pagoEm: quemPagou ? (c.pagoPor === quemPagou && c.pagoEm ? c.pagoEm : new Date().toISOString()) : null,
          }))
        : {
            ...e,
            itens: e.itens.map((i) => (i.id === id && !i.fechadoEm ? { ...i, pagoPor: quemPagou } : i)),
          },
    );
  }, []);

  const acertarConjunto = useCallback((hoje = hojeISO()) => {
    definir((e) => acertarHoje(e, hoje));
  }, []);

  const responderCessao = useCallback((id, idDoPeriodo, quem, cede) => mexerNoConjunto(id, (e) => comResposta(e, idDoPeriodo, quem, cede)), [mexerNoConjunto]);

  const adicionarPessoa = useCallback((nome, { convidado = true } = {}) => {
    definir((e) => {
      const teto = modoDoConjunto(e).maximoDeMoradores;
      if (e.moradores.length >= teto) return e;
      const m = novaPessoa(String(nome ?? "").trim(), convidado);
      const quem = autorDe(e);
      const com = {
        ...e,
        moradores: [...e.moradores, m],
        itens: e.itens.map((i) => ({ ...i, participantes: [...i.participantes, m.id] })),
      };
      return comMovimento(com, { tipo: "adicionou", quem, nomeDeQuem: quem ? nomeDe(e, quem) : perfilAgora.current?.nome?.trim() || "", alvo: m.id });
    });
  }, []);

  const removerPessoa = useCallback((id) => {
    definir((e) => {
      if (!e.moradores.some((m) => m.id === id)) return e;
      const fica = (quem) => (quem === id ? null : quem);
      const autor = autorDe(e);
      e = comMovimento(
        e,
        autor === id ? { tipo: "saiu", quem: id, alvo: id } : { tipo: "removeu", quem: autor, alvo: id, nomeDeQuem: autor ? undefined : perfilAgora.current?.nome?.trim() || "" },
      );
      return conferirCessoes({
        ...e,
        moradores: e.moradores.filter((m) => m.id !== id),
        quemCede: fica(e.quemCede),
        voce: fica(e.voce),
        admins: adminsDe(e).filter((a) => a !== id),
        ciclos: (e.ciclos ?? []).map((c) => ({ ...c, pagoPor: fica(c.pagoPor), pagoEm: c.pagoPor === id ? null : c.pagoEm })),
        itens: e.itens.map((i) => ({
          ...i,
          pagoPor: fica(i.pagoPor),
          participantes: i.participantes.filter((p) => p !== id),
          registrosDeUso: (i.registrosDeUso ?? []).map((r) => ({
            ...r,
            participantes: (r.participantes ?? []).filter((p) => p !== id),
          })),
        })),
        tarefas: (e.tarefas ?? []).map((t) => ({ ...t, responsaveis: t.responsaveis.filter((r) => r !== id) })),
        lembretes: (e.lembretes ?? []).map((l) => (Array.isArray(l.pessoas) && l.pessoas.includes(id) ? { ...l, pessoas: l.pessoas.filter((p) => p !== id) } : l)),
      });
    });
  }, []);

  const definirMarcacao = useCallback((idDaPessoa, nova) => {
    definir((e) => comMarcacao(e, idDaPessoa, nova));
  }, []);

  const definirVoce = useCallback((id) => {
    definir((e) => {
      const com = { ...e, voce: id || null };
      return id && e.moradores.some((m) => m.id === id) ? comMovimento(com, { tipo: "entrou", quem: id, alvo: id }) : com;
    });
  }, []);

  const definirCampoDoConjunto = useCallback((campo, valor) => {
    if (!["descricao", "desde"].includes(campo)) return;
    definir((e) => ({ ...e, [campo]: valor }));
  }, []);

  const definirAdmin = useCallback((id, sim) => {
    definir((e) => comAdmin(e, id, sim));
  }, []);

  const mexerNoLembrete = (e, id, mudar) => ({
    ...e,
    lembretes: (e.lembretes ?? []).map((l) => (l.id === id && !l.fechadoEm ? mudar(l) : l)),
  });

  const adicionarLembrete = useCallback((tipo, campos = {}) => {
    const novo = novoLembrete(tipo, campos);
    definir((e) => {
      const autor = novo.autor ?? autorDe(e);
      return { ...e, lembretes: [...(e.lembretes ?? []), { ...novo, autor, lancadoPor: autor, lancadoEm: novo.criadoEm }] };
    });
    return novo.id;
  }, []);

  const duplicarLembrete = useCallback((idDoLembrete) => {
    const id = novoId("lb");
    definir((e) => {
      const l = (e.lembretes ?? []).find((x) => x.id === idDoLembrete);
      if (!l) return e;
      const agora = new Date().toISOString();
      const autor = autorDe(e);
      const { fechadoEm: _fechado, ...aberto } = l;
      const copia = {
        ...aberto,
        id,
        itens: (l.itens ?? []).map((x) => ({ ...x, id: novoId("li"), feito: false })),
        autor,
        lancadoPor: autor,
        lancadoEm: agora,
        criadoEm: agora,
      };
      return { ...e, lembretes: [...(e.lembretes ?? []), copia] };
    });
    return id;
  }, []);

  const removerLembrete = useCallback((id) => {
    definir((e) => ({ ...e, lembretes: (e.lembretes ?? []).filter((l) => l.id !== id || l.fechadoEm) }));
  }, []);

  const alternarItemDaLista = useCallback((id, idDoItem) => {
    definir((e) =>
      mexerNoLembrete(e, id, (l) => ({
        ...l,
        itens: l.itens.map((x) => (x.id === idDoItem ? { ...x, feito: !x.feito } : x)),
      })),
    );
  }, []);

  const confirmarPagamento = useCallback((chave, feito = true) => {
    definir((e) => {
      const pagamentos = { ...(e.pagamentos ?? {}) };
      if (feito) pagamentos[chave] = { em: new Date().toISOString() };
      else delete pagamentos[chave];
      return { ...e, pagamentos };
    });
  }, []);

  const lancarRegistro = useCallback((idDoItem, { data, quantidade = "1", participantes, unidade, divisao, pagoPor, nota, fixado } = {}) => {
    definir((e) => ({
      ...e,
      itens: e.itens.map((i) =>
        i.id !== idDoItem
          ? i
          : {
              ...i,
              rateio: medeHoras(i) ? "horas" : "uso",
              registrosDeUso: [
                ...(i.registrosDeUso ?? []),
                {
                  id: novoId("ev"),
                  data,
                  quantidade: String(quantidade ?? "1"),
                  ...(unidade ? { unidade } : {}),
                  ...(divisao && divisao.tipo !== "igual" ? { divisao } : {}),
                  ...(pagoPor !== undefined ? { pagoPor } : {}),
                  ...(nota ? { nota } : {}),
                  ...(fixado ? { fixado: true } : {}),
                  participantes: participantes?.length ? [...participantes] : [...i.participantes],
                  ...carimbo(autorDe(e)),
                },
              ],
            },
      ),
    }));
  }, []);

  const definirNomeDoPerfil = useCallback((nome) => mudarPerfil((p) => ({ ...p, nome })), [mudarPerfil]);
  const definirAviso = useCallback(
    (chave, ligado) => mudarPerfil((p) => ({ ...p, avisos: { ...p.avisos, [chave]: Boolean(ligado) } })),
    [mudarPerfil],
  );

  const recomecar = useCallback(() => {
    definir((e) => {
      const novo = estadoInicial(e?.modo ?? PADRAO, e?.moradores?.length, e?.preset ?? undefined);
      const moradores = (e?.moradores ?? []).map((m) => ({ ...novaPessoa(m.nome, m.convidado), id: m.id, marcacao: m.marcacao ?? null }));
      const ids = moradores.map((m) => m.id);
      return {
        ...novo,
        marcacao: e?.marcacao ?? null,
        moradores,
        itens: novo.itens.map((i) => ({ ...i, participantes: ids })),
        voce: e?.voce ?? null,
        admins: adminsDe(e),
        descricao: e?.descricao ?? "",
        desde: e?.desde ?? null,
        lembretes: e?.lembretes ?? [],
      };
    });
  }, []);

  return {
    estado,
    resultado,
    indicePorId,
    modo,
    idDoConjunto,
    conjuntos,
    perfil,
    panorama,
    acoes: {
      abrirConjunto,
      novoConjunto,
      criarConjuntoNovo,
      recarregar,
      fecharConjunto,
      apagarConjunto,
      apagarTudo,
      renomear,
      exportar,
      importar,
      adicionarCiclo,
      lancarCiclica,
      salvarEdicaoDaAvulsa,
      salvarEdicaoDoItem,
      salvarEdicaoDaCiclica,
      salvarEdicaoDoRegistro,
      salvarEdicaoDoLembrete,
      duplicarRegistro,
      duplicarLembrete,
      definirCalibragem,
      definirPreset,
      definirQuemCede,
      editarMorador,
      adicionarItem,
      removerItem,
      editarItem,
      alternarParticipante,
      definirParticipantes,
      duplicarItem: duplicarUmItem,
      definirJanelaDeCorte,
      definirPeriodoDaTemporada,
      acertarConjunto,
      responderCessao,
      definirNaConta,
      alternarCorte,
      definirPagador,
      alternarDiaDaPessoa,
      removerUso,
      recomecar,
      adicionarPessoa,
      adicionarCategoria,
      renomearCategoria,
      apagarCategoria,
      removerPessoa,
      definirVoce,
      definirMarcacao,
      definirCampoDoConjunto,
      definirAdmin,
      adicionarLembrete,
      removerLembrete,
      alternarItemDaLista,
      confirmarPagamento,
      mexerNoConjunto,
      restaurarPeriodo,
      encerrarConjunto,
      reativarConjunto,
      lancarRegistro,
      definirNomeDoPerfil,
      definirAviso,
    },
  };
}
