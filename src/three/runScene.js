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
  profile;
  pendingProfile;
  resizePending = true;
  rendered = false;
  lastRender = -Infinity;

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
    this.profile = this.content.initialProfile;
    this.unsubscribeProfile = this.content.subscribeProfile?.(this.queueProfile);
    this.observer = new globalThis.ResizeObserver(this.onResize);
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.style.cssText = 'display:block;width:100%;height:100%';
    this.observer.observe(options.host);
    this.canvas.addEventListener('webglcontextlost', this.contextLost);
    options.signal.addEventListener('abort', this.dispose, { once: true });
    void this.replaceModel(this.level);
  }

  queueProfile = (profile) => {
    this.pendingProfile = profile;
    if (this.profile?.still) {
      this.syncClock();
    }
  };

  onResize = () => {
    if (!this.profile) {
      this.resize();
      return;
    }
    this.resizePending = true;
    if (this.profile.still) {
      this.syncClock();
    }
  };

  resize() {
    const { clientWidth, clientHeight } = this.options.host;
    if (clientWidth && clientHeight) {
      const maxDpr = this.profile?.dpr ?? profiles[this.level].dpr;
      this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, maxDpr));
      this.renderer.setSize(clientWidth, clientHeight, false);
      if (!this.profile) {
        this.canvas.dataset.tier = this.level;
      }
      this.content.camera.aspect = clientWidth / clientHeight;
      this.content.camera.updateProjectionMatrix();
    }
  }

  contextLost = (event) => {
    event.preventDefault();
    this.fallback();
  };

  fallback() {
    if (this.disposed) {
      return;
    }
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
      if (!this.profile) {
        this.resize();
      }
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
    const next = this.pendingProfile ?? this.profile;
    if (!next) {
      this.renderFrame(undefined);
      return;
    }
    const now = globalThis.performance.now();
    if (next.fps && !next.still && now - this.lastRender < 1000 / next.fps) {
      return;
    }
    try {
      this.renderFrame(next);
      this.lastRender = now;
    } catch {
      this.fallback();
    }
  };

  renderFrame(next) {
    if (this.pendingProfile) {
      this.profile = next;
      this.pendingProfile = undefined;
      this.content.applyProfile(next);
      this.resizePending = true;
    }
    if (next && this.resizePending) {
      this.resize();
      this.resizePending = false;
    }
    if (!this.rendered) {
      this.content.prepareFirstRender?.();
    }
    this.content.beforeRender?.(next?.still ?? false);
    this.renderer.render(this.content.scene, this.content.camera);
    if (this.disposed) {
      return;
    }
    if (next) {
      this.canvas.dataset.tier = next.label;
    }
    if (!this.canvas.isConnected) {
      this.options.host.append(this.canvas);
    }
    if (!this.rendered) {
      this.rendered = true;
      this.content.onFirstRender?.();
    }
    if (next?.still) {
      this.syncClock();
    }
  }

  syncClock() {
    gsap.ticker.remove(this.tick);
    const needsFrame = !this.profile?.still || this.resizePending || this.pendingProfile;
    if (this.visible && this.model && !this.disposed && needsFrame) {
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
    this.unsubscribeProfile?.();
    this.options.signal.removeEventListener('abort', this.dispose);
    this.canvas.removeEventListener('webglcontextlost', this.contextLost);
    this.content.disposeBeforeScene?.();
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
      if (next && this.profile) {
        this.resizePending = true;
      }
      this.syncClock();
    }
  }
}

export function runScene(options, adapter) {
  return new Runtime(options, adapter);
}
