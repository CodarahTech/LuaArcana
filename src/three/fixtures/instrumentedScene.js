import { BufferGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Texture } from 'three';

export function instrumentedScene(memory) {
  return {
    scene: new Scene(),
    camera: new PerspectiveCamera(),
    async load() {
      const geometry = new BufferGeometry();
      const texture = new Texture();
      geometry.addEventListener('dispose', () => {
        memory.geometries -= 1;
      });
      texture.addEventListener('dispose', () => {
        memory.textures -= 1;
      });
      memory.geometries += 1;
      memory.textures += 1;
      return new Mesh(geometry, new MeshBasicMaterial({ map: texture }));
    },
  };
}
