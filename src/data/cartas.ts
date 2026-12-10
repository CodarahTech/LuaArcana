import cartasDados from '../assets/generated/tarot/cartas-dados.json';
import atlasManifestData from '../assets/generated/tarot/atlas-manifest.json';

export type ArcanoTipo = 'maior' | 'menor';

export type NaipeTarot = 'copas' | 'ouros' | 'espadas' | 'paus';

export interface CartaTarot {
  readonly id: string;
  readonly ordem: number;
  readonly arcano: ArcanoTipo;
  readonly naipe: NaipeTarot | null;
  readonly numero: string;
  readonly valor: number;
  readonly nome: string;
  readonly descricaoAcessivel: string;
  readonly mensagem: string;
  readonly mensagemAprovada: boolean;
  readonly incenso: string;
}

export interface AtlasCartaCoords {
  readonly id: string;
  readonly pagina: number;
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

export interface AtlasPaginaInfo {
  readonly pagina: number;
  readonly file: string;
  readonly ktx2File: string | null;
  readonly width: number;
  readonly height: number;
}

export interface AtlasTierInfo {
  readonly maxPageSize: number;
  readonly back: { readonly file: string; readonly width: number; readonly height: number };
  readonly pages: readonly AtlasPaginaInfo[];
  readonly cards: readonly AtlasCartaCoords[];
}

export interface TarotAtlasManifest {
  readonly version: number;
  readonly cardCount: number;
  readonly aspectRatio: number;
  readonly ktx2Available: boolean;
  readonly backDom: string;
  readonly backSvg: string;
  readonly tiers: {
    readonly moderado: AtlasTierInfo;
    readonly alto: AtlasTierInfo;
  };
  readonly dom: Readonly<
    Record<string, { readonly file: string; readonly width: number; readonly height: number }>
  >;
}

export const cartas: readonly CartaTarot[] = cartasDados as readonly CartaTarot[];

export const tarotAtlasManifest: TarotAtlasManifest = atlasManifestData as TarotAtlasManifest;

export const CARTAS_POR_ID: Readonly<Record<string, CartaTarot>> = Object.fromEntries(
  cartas.map((carta) => [carta.id, carta]),
);

export function cartaPorId(id: string): CartaTarot | undefined {
  return CARTAS_POR_ID[id];
}
