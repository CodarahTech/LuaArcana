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
  readonly precoCentavos: number;
  readonly descricao: string;
  readonly whatsappUrl: string;
  readonly dimensoes: { readonly largura: number; readonly altura: number };
}

export interface ColecaoVitrine {
  readonly id: string;
  readonly rotulo: string;
  readonly marcaDagua: string;
  readonly primeiroIndice: number;
}

export interface VitrineProps {
  readonly itens?: readonly ProdutoVitrine[];
  readonly fotos?: Readonly<Record<string, FotoCatalogo>>;
  readonly erro?: boolean;
}

export const CATALOGO_GERAL_URL = 'https://wa.me/c/556892627164';
export const COLECAO_LUA_ARCANA = 'Incensos Lua Arcana';
export const COLECAO_ARTESANAIS = 'Incensos Naturais Artesanais';

const ORDEM_COLECOES: readonly string[] = [COLECAO_LUA_ARCANA, COLECAO_ARTESANAIS];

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

export function organizarItensPorColecao(
  itens: readonly ProdutoVitrine[],
): readonly ProdutoVitrine[] {
  const agrupados: ProdutoVitrine[] = [];
  for (const colecao of ORDEM_COLECOES) {
    for (const item of itens) {
      if (item.colecao === colecao) {
        agrupados.push(item);
      }
    }
  }
  for (const item of itens) {
    if (!ORDEM_COLECOES.includes(item.colecao)) {
      agrupados.push(item);
    }
  }
  return agrupados;
}

function buildWatermark(colecao: string): string {
  if (colecao === COLECAO_LUA_ARCANA) {
    return 'Lua Arcana';
  }
  if (colecao === COLECAO_ARTESANAIS) {
    return 'Artesanais';
  }
  return colecao;
}

export function obterMarcaDagua(colecao: string): string {
  return buildWatermark(colecao);
}

export function listarColecoes(itens: readonly ProdutoVitrine[]): readonly ColecaoVitrine[] {
  const vistas = new Set<string>();
  const lista: ColecaoVitrine[] = [];

  for (let i = 0; i < itens.length; i += 1) {
    const item = itens[i];
    if (!item || vistas.has(item.colecao)) {
      continue;
    }
    vistas.add(item.colecao);
    lista.push({
      id: item.colecao,
      rotulo: `${item.colecao} · ${item.preco}`,
      marcaDagua: buildWatermark(item.colecao),
      primeiroIndice: i,
    });
  }

  return lista;
}

export function vitrineAnchorId(slug: string): string {
  return `vitrine-produto-${slug}`;
}

export function scrollToVitrineAnchor(anchorTrigger: HTMLAnchorElement | null, slug: string): void {
  const id = vitrineAnchorId(slug);
  if (document.documentElement.classList.contains('lenis') && anchorTrigger) {
    anchorTrigger.href = `#${id}`;
    anchorTrigger.click();
    return;
  }

  const target = document.getElementById(id);
  if (target && typeof window.scrollTo === 'function') {
    const top = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: 'auto' });
  }
}
