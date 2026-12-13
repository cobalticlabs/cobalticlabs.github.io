import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ArrowIcon } from "@/components/Icons";
import { SplitWords } from "@/components/SplitWords";
import { services } from "@/content/home";
import { absoluteUrl, site } from "@/content/site";
import { work } from "@/content/work";

const RELATED_KINDS: Record<string, string[]> = {
  websites: ["Web"],
  "mobile-apps": ["Mobile"],
  "ai-automation": ["AI"],
};

function getService(slug: string) {
  return services.find((s) => s.slug === slug);
}

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};
  const url = absoluteUrl(`/services/${service.slug}/`);
  const title = `${service.page.title} in Lahore`;
  return {
    title,
    description: service.page.lede,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description: service.page.lede,
      url,
      images: [{ url: absoluteUrl("/og.png"), width: 1200, height: 630 }],
    },
  };
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();
  const page = service.page;
  const kinds = RELATED_KINDS[service.slug] ?? [];
  const related = work.filter((p) => kinds.includes(p.kind));
  const others = services.filter((s) => s.slug !== service.slug);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: page.title,
      description: page.lede,
      areaServed: "Worldwide",
      provider: { "@id": absoluteUrl("/#organization") },
      url: absoluteUrl(`/services/${service.slug}/`),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <Header />
      <main className="wrap page service-page">
        <Link href="/#services" className="page__back">
          ← All services
        </Link>
        <p className="mono">Service · {service.title}</p>
        <h1 data-split="">
          <SplitWords text={page.title} />
        </h1>
        <p className="page__lede">{page.lede}</p>
        <div className="tags">
          {service.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>

        <section className="svc__block" aria-labelledby="svc-offers">
          <h2 id="svc-offers">What we do</h2>
          <div className="svc__offers">
            {page.offers.map((offer) => (
              <article key={offer.title} className="svc__offer">
                <h3>{offer.title}</h3>
                <p>{offer.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="svc__block" aria-labelledby="svc-for">
          <h2 id="svc-for">Who it&apos;s for</h2>
          <ul className="svc__for">
            {page.forWho.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {related.length > 0 && (
          <section className="svc__block" aria-labelledby="svc-work">
            <h2 id="svc-work">Related work</h2>
            <ul className="svc__work">
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={`/work/${p.slug}/` as Route}>
                    <b>{p.name}</b>
                    <span>{p.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="svc__block" aria-labelledby="svc-faq">
          <h2 id="svc-faq">Questions</h2>
          <div className="faq">
            {page.faqs.map((item) => (
              <details key={item.question} className="faq__item">
                <summary>
                  {item.question}
                  <span className="faq__icon" aria-hidden="true" />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <nav className="page__next" aria-label="Next steps">
          <a
            className="btn btn--primary"
            href={site.callUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Book a free 30-minute call
            <ArrowIcon />
          </a>
          {others.map((s) => (
            <Link
              key={s.slug}
              href={`/services/${s.slug}/` as Route}
              className="page__next-link"
            >
              {s.title} →
            </Link>
          ))}
        </nav>
      </main>
      <Footer />
    </>
  );
}
