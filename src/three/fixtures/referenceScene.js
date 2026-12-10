import { AmbientLight, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import high from './media/baunilha-black-alto.glb?url';
import moderate from './media/baunilha-black-moderado.glb?url';
import { runScene } from '../runScene';

export function createReferenceScene(options) {
  return runScene(options, {
    createRenderer: () => new WebGLRenderer({ alpha: true, antialias: true }),
    setup(renderer) {
      const scene = new Scene();
      const camera = new PerspectiveCamera(35, 1, 0.01, 30);
      camera.position.z = 1.8;
      const key = new DirectionalLight(0xffe8d0, 2.25);
      key.position.set(2, 3, 4);
      scene.add(new AmbientLight(0xffffff, 1.7), key);
      const textures = new KTX2Loader().detectSupport(renderer);
      const models = new GLTFLoader().setKTX2Loader(textures).setMeshoptDecoder(MeshoptDecoder);
      return {
        scene,
        camera,
        async load(tier) {
          let url = moderate;
          if (tier === 'alto') {
            url = high;
          }
          const response = await globalThis.fetch(url, { signal: options.signal });
          if (!response.ok) {
            throw new Error('Falha ao carregar o GLB: HTTP ' + response.status);
          }
          const { scene: model } = await models.parseAsync(await response.arrayBuffer(), '');
          model.rotation.z = -0.48;
          return model;
        },
        close() {
          textures.dispose();
        },
      };
    },
  });
}
