import 'three';

declare module 'three' {
  interface BufferAttribute {
    count: number;
    getX(index: number): number;
    getY(index: number): number;
    getZ(index: number): number;
    setXYZ(index: number, x: number, y: number, z: number): this;
  }

  interface BufferGeometry {
    attributes: Record<string, BufferAttribute>;
    computeVertexNormals(): void;
    toNonIndexed(): BufferGeometry;
    scale(x: number, y: number, z: number): this;
  }

  interface Color {
    set(color: string | number): this;
  }

  interface Scene {
    environment: WebGLRenderTarget['texture'] | null;
  }

  interface WebGLRenderer {
    render(scene: Object3D, camera: Camera): void;
    forceContextLoss(): void;
    getRenderTarget(): WebGLRenderTarget | null;
    toneMapping: number;
    toneMappingExposure: number;
    transmissionResolutionScale: number;
    compileAsync(group: Object3D, camera: Camera, scene?: Scene): Promise<Object3D>;
  }

  export class WebGLRenderTarget {
    texture: { isTexture: boolean; dispose(): void };
    dispose(): void;
  }

  export class PMREMGenerator {
    constructor(renderer: WebGLRenderer);
    fromScene(
      scene: Scene,
      sigma: number,
      near: number,
      far: number,
      options: { size: number },
    ): WebGLRenderTarget;
    dispose(): void;
  }

  export class MeshPhysicalMaterial extends Material {
    constructor(params: Record<string, unknown>);
    color: Color;
    attenuationColor: Color;
    transmission: number;
    roughness: number;
    metalness: number;
    iridescence: number;
  }

  export class LineBasicMaterial extends Material {
    constructor(params: Record<string, unknown>);
  }

  export class LineSegments extends Object3D {
    constructor(geometry: BufferGeometry, material: LineBasicMaterial);
    geometry: BufferGeometry;
    material: LineBasicMaterial;
  }

  export class EdgesGeometry extends BufferGeometry {
    constructor(geometry: BufferGeometry, threshold: number);
  }

  export class OctahedronGeometry extends BufferGeometry {
    constructor(radius: number, detail: number);
  }

  export class IcosahedronGeometry extends BufferGeometry {
    constructor(radius: number, detail: number);
  }

  export class SpotLight extends Object3D {
    constructor(
      color: number,
      intensity: number,
      distance: number,
      angle: number,
      penumbra: number,
    );
  }

  export class AmbientLight extends Object3D {
    constructor(color: number, intensity: number);
  }

  export const ACESFilmicToneMapping: number;
}
