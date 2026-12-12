import { gsap } from '../hooks/startMotion';
import { frameTier, profiles } from './tiers';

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
  frames = [];
  elapsed = 0;
  model;
  previousTime;
  quality = 0;
  qualityUntil = 0;

  constructor(options, adapter) {
    this.options = options;
    this.renderer = adapter.createRenderer();
    this.canvas = this.renderer.domElement;
    const desktop = globalThis.matchMedia('(min-width: 1024px) and (pointer: fine)').matches;
    this.capable = desktop && this.renderer.capabilities.maxTextureSize >= profiles.alto.maxTexture;
    this.level = options.tier;
    this.mobile = globalThis.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
    if (this.level === 'alto' && !this.capable) {
      this.level = 'moderado';
    }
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
      const scale = [1, 0.8, 0.65, 0.6][this.quality];
      let maxDpr = profiles[this.level].dpr;
      if (this.mobile) {
        maxDpr = 1;
      }
      this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, maxDpr) * scale);
      this.renderer.setSize(clientWidth, clientHeight, false);
      this.canvas.dataset.renderScale = String(scale);
      this.canvas.dataset.quality = String(this.quality);
      this.content.setQuality?.(this.quality);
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
    this.resetSamples();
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

  collectFrame() {
    const now = globalThis.performance.now();
    if (this.previousTime !== undefined) {
      const duration = now - this.previousTime;
      this.frames.push(duration);
      this.elapsed += duration;
    }
    this.previousTime = now;
  }

  tick = () => {
    if (this.disposed || !this.visible || !this.model) {
      return;
    }
    this.renderer.render(this.content.scene, this.content.camera);
    if (!this.canvas.isConnected) {
      this.options.host.append(this.canvas);
    }
    if (this.options.forced || this.loading) {
      return;
    }
    this.collectFrame();
    this.evaluateFrames();
  };

  evaluateFrames() {
    if (this.content.setQuality) {
      if (this.elapsed < 2000 || globalThis.performance.now() < this.qualityUntil) {
        return;
      }
      const sorted = [...this.frames].sort((a, b) => a - b);
      const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1] || 0;
      let target = 30;
      if (this.quality === 0) {
        target = 24;
      }
      if (p95 > target && this.quality < 3) {
        this.quality += 1;
        this.qualityUntil = globalThis.performance.now() + 4000;
        this.resize();
      } else if (p95 < 15 && this.quality > 0) {
        this.quality -= 1;
        this.qualityUntil = globalThis.performance.now() + 8000;
        this.resize();
      }
      this.resetSamples();
      return;
    }
    if (this.level === 'alto' && this.frames.length < 120) {
      return;
    }
    if (this.level === 'moderado' && this.elapsed < 3000) {
      return;
    }
    const next = frameTier(this.level, this.frames, this.capable);
    if (next === 'estatico') {
      this.fallback();
    } else if (next !== this.level) {
      void this.replaceModel(next);
    } else if (this.level === 'alto' || this.elapsed >= 5000) {
      this.resetSamples();
    }
  }

  resetSamples() {
    this.previousTime = undefined;
    this.frames = [];
    this.elapsed = 0;
  }

  syncClock() {
    gsap.ticker.remove(this.tick);
    this.resetSamples();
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
