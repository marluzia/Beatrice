import { describe, expect, it } from "vitest";
import {
  CATEGORIAS_DO_TIPO,
  categoriaDoItem,
  categoriaPeloNome,
  categoriasDoConjunto,
  comCategoriaNova,
  comCategoriaRenomeada,
  despesasNaCategoria,
  OUTRAS,
  rotuloDaCategoria,
  semCategoria,
} from "./categorias.js";
import { estadoInicial } from "./estadoInicial.js";
import { sanear } from "./persistencia.js";

const nomes = (estado) => categoriasDoConjunto(estado).map((c) => c.nome);

describe("as categorias das despesas", () => {
  it("cada tipo nasce com as suas, em ordem alfabética", () => {
    expect(nomes({ modo: "temporada" })).toEqual(["Alimentação", "Compras", "Hospedagem", "Lazer", "Transporte"]);
    expect(nomes({ modo: "evento" })).toEqual([
      "Alimentação", "Bares e restaurantes", "Bebida", "Carne", "Compras", "Cosméticos", "Educação", "Entretenimento",
      "Esporte", "Manutenção", "Maquiagem", "Presentes", "Roupa", "Sapato", "Saúde", "Transporte",
    ]);
    const moradia = nomes({ modo: "moradia" });
    expect(moradia.slice(0, 3)).toEqual(["Água", "Água mineral", "Alimentação"]);
    expect(moradia).toEqual(expect.arrayContaining(["Luz", "Faxina", "Gás", "Internet", "Streaming", "Aluguel"]));
    expect(nomes({ modo: "familia" })).toEqual(moradia);
    expect(nomes({ modo: "multipro" })).toEqual(expect.arrayContaining([...moradia, "Embarcação", "Equipamento", "Piscina", "Bomba"]));
    for (const chaves of Object.values(CATEGORIAS_DO_TIPO)) expect(new Set(chaves).size).toBe(chaves.length);
  });

  it("cada uma tem o seu emoji", () => {
    for (const c of categoriasDoConjunto({ modo: "multipro" })) expect(c.emoji).toBeTruthy();
    expect(rotuloDaCategoria(categoriaPeloNome({ modo: "evento" }, "alimentacao"))).toBe("🍽️ Alimentação");
  });

  it("o grupo cria as suas no conjunto, sem repetir nome, e elas entram na ordem", () => {
    let e = comCategoriaNova({ modo: "temporada" }, "  Ingressos ", "cat1");
    expect(nomes(e)).toEqual(["Alimentação", "Compras", "Hospedagem", "Ingressos", "Lazer", "Transporte"]);
    expect(categoriaPeloNome(e, "INGRESSOS").emoji).toBe("🏷️");
    expect(comCategoriaNova(e, "lazer", "cat2")).toBe(e);
    expect(comCategoriaNova(e, "ingressos", "cat3")).toBe(e);
  });

  it("a despesa guarda a chave; a antiga cai na categoria do modelo dela; sem nenhuma, Outras", () => {
    const e = comCategoriaNova({ modo: "evento" }, "Ingressos", "cat1");
    expect(categoriaDoItem(e, { categoria: "cat1" }).nome).toBe("Ingressos");
    expect(categoriaDoItem(e, { categoria: "carne" }).nome).toBe("Carne");
    expect(categoriaDoItem(e, { modelo: "comida" }).nome).toBe("Alimentação");
    expect(categoriaDoItem(e, { modelo: "outra" })).toBe(OUTRAS);
    expect(categoriaDoItem(e, {})).toBe(OUTRAS);
    expect(rotuloDaCategoria(null)).toBe("📦 Outras");
  });

  it("renomear muda o nome e mantém o emoji; não repete nome nem vira Outras", () => {
    const e = comCategoriaRenomeada({ modo: "temporada" }, "lazer", "Passeios");
    expect(nomes(e)).toEqual(["Alimentação", "Compras", "Hospedagem", "Passeios", "Transporte"]);
    expect(categoriaDoItem(e, { categoria: "lazer" }).emoji).toBe("🏖️");
    expect(comCategoriaRenomeada(e, "lazer", "compras")).toBe(e);
    expect(comCategoriaRenomeada(e, "lazer", "outras")).toBe(e);
    expect(comCategoriaNova(e, "Outras", "x")).toBe(e);
  });

  it("apagar tira da lista e as despesas dela ficam em Outras", () => {
    const base = { modo: "evento", itens: [{ id: "a", categoria: "carne" }, { id: "b", modelo: "comida" }, { id: "c", categoria: "bebida" }] };
    expect(despesasNaCategoria(base, "alimentacao")).toBe(1);
    let e = semCategoria(base, "carne");
    e = semCategoria(e, "alimentacao");
    expect(nomes(e)).not.toContain("Carne");
    expect(nomes(e)).not.toContain("Alimentação");
    expect(e.itens.map((i) => categoriaDoItem(e, i).nome)).toEqual(["Outras", "Outras", "Bebida"]);
    expect(despesasNaCategoria(e, null)).toBe(2);
    // Uma nova com o nome da apagada é outra categoria: as despesas antigas continuam em Outras.
    e = comCategoriaNova(e, "Carne", "cat9");
    expect(categoriaDoItem(e, e.itens[0])).toBe(OUTRAS);
  });
});

describe("as categorias guardadas", () => {
  it("a lista do conjunto e a categoria de cada despesa sobrevivem a salvar e abrir", () => {
    const base = estadoInicial("evento");
    const r = { estado: sanear({ ...base, itens: [{ id: "i1", nome: "Show", categoria: "cat1", participantes: [] }], categorias: [{ chave: "cat1", nome: "Ingressos" }, { nome: "" }, null] }) };
    expect(r.estado.categorias).toEqual([{ chave: "cat1", nome: "Ingressos", emoji: "🏷️" }]);
    expect(r.estado.itens[0].categoria).toBe("cat1");
    // Sem lista guardada, valem as do tipo.
    expect(sanear(base).categorias).toBeNull();
  });
});
