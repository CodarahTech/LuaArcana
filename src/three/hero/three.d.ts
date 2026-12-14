declare module 'three' {
  export class Vector2 {
    x: number;
    y: number;
    constructor(x?: number, y?: number);
    set(x: number, y: number): this;
    copy(v: Vector2): this;
    lerp(v: Vector2, alpha: number): this;
  }

  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    set(x: number, y: number, z: number): this;
    copy(v: Vector3): this;
    clone(): Vector3;
    add(v: Vector3): this;
    sub(v: Vector3): this;
    normalize(): this;
    project(camera: Camera): this;
    setScalar(scalar: number): this;
  }

  export class Color {
    constructor(color?: string | number);
  }

  export class Object3D {
    position: Vector3;
    rotation: { x: number; y: number; z: number; set(x: number, y: number, z: number): void };
    scale: Vector3;
    renderOrder: number;
    frustumCulled: boolean;
    add(...objects: Object3D[]): this;
    removeFromParent(): this;
    traverse(callback: (node: Object3D) => void): void;
    lookAt(x: number, y: number, z: number): void;
    getWorldPosition(target: Vector3): Vector3;
  }

  export class Group extends Object3D {}

  export class Scene extends Object3D {
    onBeforeRender: () => void;
  }

  export class Camera extends Object3D {
    updateMatrixWorld(): void;
  }

  export class PerspectiveCamera extends Camera {
    fov: number;
    aspect: number;
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    updateProjectionMatrix(): void;
  }

  export interface IUniform<T = unknown> {
    value: T;
  }

  export class Material {
    opacity: number;
    uniforms: Record<string, IUniform>;
    dispose(): void;
  }

  export class ShaderMaterial extends Material {
    constructor(params?: Record<string, unknown>);
  }

  export class MeshStandardMaterial extends Material {
    constructor(params?: Record<string, unknown>);
  }

  export class SpriteMaterial extends Material {
    constructor(params?: Record<string, unknown>);
  }

  export class BufferAttribute {
    constructor(array: ArrayLike<number>, itemSize: number);
    needsUpdate: boolean;
    setUsage(usage: number): this;
  }

  export class Sphere {
    constructor(center?: Vector3, radius?: number);
  }

  export class BufferGeometry {
    boundingSphere: Sphere | null;
    setAttribute(name: string, attribute: BufferAttribute): this;
    setDrawRange(start: number, count: number): void;
    dispose(): void;
  }

  export class SphereGeometry extends BufferGeometry {
    constructor(radius?: number, widthSegments?: number, heightSegments?: number);
  }

  export class PlaneGeometry extends BufferGeometry {
    constructor(width?: number, height?: number);
  }

  export class CylinderGeometry extends BufferGeometry {
    constructor(
      radiusTop?: number,
      radiusBottom?: number,
      height?: number,
      radialSegments?: number,
      heightSegments?: number,
    );
  }

  export class LatheGeometry extends BufferGeometry {
    constructor(points: Vector2[], segments?: number);
  }

  export class TorusGeometry extends BufferGeometry {
    constructor(radius?: number, tube?: number, radialSegments?: number, tubularSegments?: number);
  }

  export class Mesh<G = BufferGeometry, M = Material> extends Object3D {
    geometry: G;
    material: M;
    constructor(geometry?: G, material?: M);
  }

  export class Points<G = BufferGeometry, M = Material> extends Object3D {
    geometry: G;
    material: M;
    constructor(geometry?: G, material?: M);
  }

  export class Sprite extends Object3D {
    material: SpriteMaterial;
    constructor(material?: SpriteMaterial);
  }

  export class HemisphereLight extends Object3D {
    constructor(skyColor?: number, groundColor?: number, intensity?: number);
  }

  export class DirectionalLight extends Object3D {
    constructor(color?: number | Color, intensity?: number);
  }

  export class PointLight extends Object3D {
    intensity: number;
    constructor(color?: number | Color, intensity?: number, distance?: number, decay?: number);
  }

  export class CanvasTexture {
    colorSpace: string;
    constructor(canvas: HTMLCanvasElement);
    dispose(): void;
  }

  export class Plane {
    constant: number;
    constructor(normal?: Vector3, constant?: number);
  }

  export class Raycaster {
    ray: { intersectPlane(plane: Plane, target: Vector3): Vector3 | null };
    setFromCamera(coords: Vector2, camera: Camera): void;
  }

  export class WebGLRenderer {
    domElement: HTMLCanvasElement;
    constructor(params?: Record<string, unknown>);
    setClearColor(color: Color | number, alpha?: number): void;
    getPixelRatio(): number;
    compile(scene: Object3D, camera: Camera): void;
    dispose(): void;
  }

  export const BackSide: number;
  export const AdditiveBlending: number;
  export const DynamicDrawUsage: number;
  export const SRGBColorSpace: string;
  export const MathUtils: {
    clamp(value: number, min: number, max: number): number;
  };
}

declare module 'three/examples/jsm/objects/Reflector.js' {
  import type { BufferGeometry, Object3D, ShaderMaterial } from 'three';

  export class Reflector extends Object3D {
    geometry: BufferGeometry;
    material: ShaderMaterial;
    constructor(geometry: BufferGeometry, options?: Record<string, unknown>);
    getRenderTarget(): { setSize(width: number, height: number): void };
    dispose(): void;
  }
}
