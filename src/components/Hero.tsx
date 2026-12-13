import Link from "next/link";
import { ArrowIcon } from "./Icons";
import { Decrypt } from "./Decrypt";
import { Rich } from "./Rich";
import { emphasis } from "@/lib/emphasis";
import { hero } from "@/content/home";
import { brandStory, element, site } from "@/content/site";

export function Hero() {
  return (
    <section
      className="hero"
      id="top"
      aria-label="Introduction"
      data-stage="hero"
    >
      <div className="wrap hero__inner">
        <p
          className="mono rise shiny"
          style={{ "--d": 0 } as React.CSSProperties}
        >
          {hero.eyebrow}
        </p>
        <h1>
          {hero.headline.map((line, i) => (
            <span
              key={line}
              className="rise"
              style={{ "--d": i + 1 } as React.CSSProperties}
            >
              {emphasis(line).map((part, j) =>
                part.strong ? (
                  <em key={j}>
                    <Decrypt text={part.text} />
                  </em>
                ) : (
                  part.text
                ),
              )}
            </span>
          ))}
        </h1>
        <p
          className="hero__lede rise"
          style={{ "--d": 4 } as React.CSSProperties}
        >
          <Rich text={hero.lede} />
        </p>
        <div
          className="hero__ctas rise"
          style={{ "--d": 5 } as React.CSSProperties}
        >
          <a
            className="btn btn--primary"
            href={site.callUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Book a call
            <ArrowIcon />
          </a>
          <Link className="btn btn--ghost" href="/#work">
            See our work
          </Link>
        </div>
        <div
          className="hero__meta mono rise"
          style={{ "--d": 6 } as React.CSSProperties}
        >
          <span>
            {element.symbol} · {element.number} · {brandStory.short}
          </span>
          <span>{site.coordinates}</span>
          <span className="hero__hint">{hero.hint}</span>
        </div>
      </div>
    </section>
  );
}
