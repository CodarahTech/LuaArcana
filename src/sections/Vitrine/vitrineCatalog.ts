import { catalogo, fotosCatalogo } from '../../data/catalogo.js';

export interface FotoCatalogo {
  readonly avif: string;
  readonly webp: string;
}

export interface ProdutoVitrine {
  readonly slug: string;
  readonly nome: string;
  readonly linha: string;
  readonly categoria: string;
  readonly colecao: string;
  readonly preco: string;
  /** `null` quando o preço é "Sob consulta". */
  readonly precoCentavos: number | null;
  readonly descricao: string;
  readonly detalhes?: readonly string[];
  readonly emEstoque?: boolean;
  readonly unidades?: number;
  readonly whatsappUrl: string;
  readonly dimensoes: { readonly largura: number; readonly altura: number };
}

export interface ColecaoVitrine {
  readonly id: string;
  readonly rotulo: string;
  readonly itens: readonly ProdutoVitrine[];
}

export interface VitrineProps {
  readonly itens?: readonly ProdutoVitrine[];
  readonly fotos?: Readonly<Record<string, FotoCatalogo>>;
  readonly erro?: boolean;
}

export const CATALOGO_GERAL_URL = 'https://wa.me/c/556892627164';
export const COLECAO_LUA_ARCANA = 'Incensos Lua Arcana';
export const COLECAO_ARTESANAIS = 'Incensos Naturais Artesanais';

export const COLECAO_PALO_SANTO = 'Palo Santo';
export const COLECAO_INCENSARIOS = 'Incensários e Castiçais';
export const COLECAO_TAROTS = 'Tarots e Baralhos';
export const COLECAO_CRISTAIS = 'Cristais';

const COLECOES_DE_INCENSO: readonly string[] = [COLECAO_LUA_ARCANA, COLECAO_ARTESANAIS];
const ORDEM_COLECOES: readonly string[] = [
  ...COLECOES_DE_INCENSO,
  COLECAO_PALO_SANTO,
  COLECAO_INCENSARIOS,
  COLECAO_TAROTS,
  COLECAO_CRISTAIS,
];

/** Fotos das coleções novas aparecem inteiras no cartão, sem recorte. */
export function mostraProdutoInteiro(item: Pick<ProdutoVitrine, 'colecao'>): boolean {
  return !COLECOES_DE_INCENSO.includes(item.colecao);
}

export function textoAlternativo(item: Pick<ProdutoVitrine, 'nome' | 'linha' | 'colecao' | 'categoria'>): string {
  const descricao = `${item.nome} — ${item.linha} (${item.colecao})`;
  if (item.categoria === 'incenso') {
    return `Incenso ${descricao}`;
  }
  return descricao;
}

/** O preço só entra no chip quando todos os itens da coleção custam o mesmo valor. */
export function rotuloColecao(id: string, itens: readonly ProdutoVitrine[]): string {
  const primeiro = itens[0];
  if (
    primeiro &&
    primeiro.precoCentavos !== null &&
    itens.every((item) => item.preco === primeiro.preco)
  ) {
    return `${id} · ${primeiro.preco}`;
  }
  return id;
}

const assetModules = import.meta.glob<string>('../../assets/generated/catalogo/*.{avif,webp}', {
  eager: true,
  import: 'default',
});

export function resolveFotos(): Record<string, FotoCatalogo> {
  const map: Record<string, FotoCatalogo> = {};
  const fallbackMap = fotosCatalogo as Readonly<Record<string, FotoCatalogo>>;
  for (const item of catalogo) {
    const base = `../../assets/generated/catalogo/${item.slug}`;
    const avif = assetModules[`${base}.avif`];
    const webp = assetModules[`${base}.webp`];
    if (avif && webp) {
      map[item.slug] = { avif, webp };
    } else if (fallbackMap[item.slug]) {
      map[item.slug] = fallbackMap[item.slug] as FotoCatalogo;
    }
  }
  return map;
}

export const defaultFotos = resolveFotos();

export function listarColecoes(itens: readonly ProdutoVitrine[]): readonly ColecaoVitrine[] {
  const grupos = new Map<string, ProdutoVitrine[]>(ORDEM_COLECOES.map((nome) => [nome, []]));
  for (const item of itens) {
    const grupo = grupos.get(item.colecao);
    if (grupo) {
      grupo.push(item);
    } else {
      grupos.set(item.colecao, [item]);
    }
  }

  const colecoes: ColecaoVitrine[] = [];
  for (const [id, grupo] of grupos) {
    if (grupo.length > 0) {
      colecoes.push({ id, rotulo: rotuloColecao(id, grupo), itens: grupo });
    }
  }
  return colecoes;
}

export function vitrineAnchorId(slug: string): string {
  return `vitrine-produto-${slug}`;
}
