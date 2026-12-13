import { gsap } from '../hooks/startMotion';
import { profiles } from './tiers';

export function disposeTree(root) {
  const resources = new Set();
  root.traverse((node) => {
    if (node.geometry) {
      resources.add(node.geometry);
    }
    const materials = [node.material].flat().filter(Boolean);
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value?.isTexture) {
          resources.add(value);
        }
      }
      for (const uniform of Object.values(material.uniforms ?? {})) {
        if (uniform.value?.isTexture) {
          resources.add(uniform.value);
        }
      }
      resources.add(material);
    }
  });
  for (const resource of resources) {
    resource.dispose();
  }
  root.removeFromParent();
}

class Runtime {
  disposed = false;
  visible = false;
  loading = false;
  model;

  constructor(options, adapter) {
    this.options = options;
    this.renderer = adapter.createRenderer();
    this.canvas = this.renderer.domElement;
    this.level = options.tier;
    try {
      this.content = adapter.setup(this.renderer);
    } catch (error) {
      this.renderer.dispose();
      throw error;
    }
    this.observer = new globalThis.ResizeObserver(this.resize);
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.style.cssText = 'display:block;width:100%;height:100%';
    this.observer.observe(options.host);
    this.canvas.addEventListener('webglcontextlost', this.contextLost);
    options.signal.addEventListener('abort', this.dispose, { once: true });
    void this.replaceModel(this.level);
  }

  resize = () => {
    const { clientWidth, clientHeight } = this.options.host;
    if (clientWidth && clientHeight) {
      const maxDpr = profiles[this.level].dpr;
      this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, maxDpr));
      this.renderer.setSize(clientWidth, clientHeight, false);
      this.canvas.dataset.tier = this.level;
      this.content.camera.aspect = clientWidth / clientHeight;
      this.content.camera.updateProjectionMatrix();
    }
  };

  contextLost = (event) => {
    event.preventDefault();
    this.fallback();
  };

  fallback() {
    this.dispose();
    this.options.onFallback();
  }

  async replaceModel(next) {
    this.loading = true;
    try {
      const replacement = await this.content.load(next);
      if (this.disposed || this.options.signal.aborted) {
        disposeTree(replacement);
        return;
      }
      if (this.model) {
        disposeTree(this.model);
      }
      this.model = replacement;
      this.level = next;
      this.content.scene.add(this.model);
      this.resize();
      this.syncClock();
    } catch {
      if (!this.disposed) {
        this.fallback();
      }
    } finally {
      this.loading = false;
      if (this.disposed) {
        this.content.close?.();
      }
    }
  }

  tick = () => {
    if (this.disposed || !this.visible || !this.model) {
      return;
    }
    this.renderer.render(this.content.scene, this.content.camera);
    if (!this.canvas.isConnected) {
      this.options.host.append(this.canvas);
    }
  };

  syncClock() {
    gsap.ticker.remove(this.tick);
    if (this.visible && this.model && !this.disposed) {
      gsap.ticker.add(this.tick);
    }
  }

  dispose = () => {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    gsap.ticker.remove(this.tick);
    this.observer.disconnect();
    this.options.signal.removeEventListener('abort', this.dispose);
    this.canvas.removeEventListener('webglcontextlost', this.contextLost);
    disposeTree(this.content.scene);
    if (!this.loading) {
      this.content.close?.();
    }
    this.renderer.dispose();
    this.canvas.remove();
  };

  setVisible(next) {
    if (this.visible !== next) {
      this.visible = next;
      this.syncClock();
    }
  }
}

export function runScene(options, adapter) {
  return new Runtime(options, adapter);
}
