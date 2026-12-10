import { useRef } from 'react';
import { useCursor } from '../hooks/useCursor';
import { useMotion } from '../hooks/useMotion';
import { MoonRing } from '../components/MoonRing/MoonRing';
import { Loader } from '../sections/Loader/Loader.tsx';
import { Hero } from '../sections/Hero/Hero.tsx';
import { Manifesto } from '../sections/Manifesto/Manifesto.tsx';
import { Rituais } from '../sections/Rituais/Rituais.tsx';
import { Vitrine } from '../sections/Vitrine/Vitrine.tsx';
import { Tarot } from '../sections/Tarot/Tarot.tsx';
import { Cristais } from '../sections/Cristais/Cristais.tsx';
import { Marquee } from '../sections/Marquee/Marquee.tsx';
import { Cta } from '../sections/Cta/Cta.tsx';

export function App() {
  const main = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  useMotion(main);
  useCursor(cursor);

  return (
    <>
      <Loader />
      <header>
        <nav id="menu-principal" className="site-nav" aria-label="Principal">
          <a href="#topo">Lua Arcana</a>
          <a href="#rituais">Rituais</a>
          <a href="#produtos">Produtos</a>
          <a href="#tarot">Tarot</a>
          <a href="#cristais">Cristais</a>
          <a href="#catalogo">Catálogo</a>
        </nav>
      </header>
      <main id="topo" ref={main}>
        <Hero />
        <Manifesto />
        <Rituais />
        <Vitrine />
        <Tarot />
        <Cristais />
        <Marquee />
        <Cta />
      </main>
      <div ref={cursor} className="pointer-ring" aria-hidden="true">
        <MoonRing />
      </div>
    </>
  );
}
