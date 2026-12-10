type SectionProps = { id: string; title: string };

export function Section({ id, title }: SectionProps) {
  return (
    <section id={id} aria-labelledby={id + '-titulo'} className="section">
      <h2 id={id + '-titulo'}>{title}</h2>
    </section>
  );
}
