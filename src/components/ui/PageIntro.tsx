interface PageIntroProps {
  eyebrow: string;
  title: string;
  description: string;
}

export default function PageIntro({ eyebrow, title, description }: PageIntroProps) {
  return (
    <div className="page-intro">
      <span className="section-eyebrow">{eyebrow}</span>
      <h2 className="page-title">{title}</h2>
      <p className="page-description">{description}</p>
    </div>
  );
}
