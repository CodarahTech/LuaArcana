export function Hero() {
  return (
    <section id="hero" className="hero" aria-labelledby="hero-titulo">
      <img
        className="hero-poster"
        src="/hero-1024.webp"
        srcSet="/hero-640.webp 640w, /hero-1024.webp 1024w, /hero-1600.webp 1600w"
        sizes="100vw"
        width={1600}
        height={900}
        fetchPriority="high"
        alt=""
      />
      <div className="hero-content">
        <h1 id="hero-titulo">Lua Arcana</h1>
        <p>Incensos e incensários</p>
        <p>Acenda uma intenção.</p>
        <a href="#manifesto">Conheça a Lua Arcana</a>
      </div>
    </section>
  );
}
