import Link from "next/link";
import { ArrowIcon } from "./Icons";
import { Decrypt } from "./Decrypt";
import { Rich } from "./Rich";
import { emphasis } from "@/lib/emphasis";
import { hero } from "@/content/home";
import { brandStory, element, site } from "@/content/site";

const tag = emphasis(hero.tag);

export function Hero() {
  return (
    <section
      className="hero"
      id="top"
      aria-label="Introduction"
      data-stage="hero"
    >
      <div className="wrap hero__inner">
        <div className="hero__focus" data-stage-focus="" aria-hidden="true" />
        <h1 className="hero__title">
          <span className="sr-only">
            {hero.word} {tag.map((part) => part.text).join("")}
          </span>
          <span className="hero__word bigword" aria-hidden="true">
            {[...hero.word.toUpperCase()].map((letter, i) => (
              <span key={i} className="bigword__l">
                {letter}
              </span>
            ))}
          </span>
        </h1>
        <div className="hero__row">
          <div className="hero__copy">
            <p
              className="mono rise shiny"
              style={{ "--d": 0 } as React.CSSProperties}
            >
              {hero.eyebrow}
            </p>
            <p
              className="hero__tag rise"
              style={{ "--d": 1 } as React.CSSProperties}
              aria-hidden="true"
            >
              {tag.map((part, i) =>
                part.strong ? (
                  <em key={i}>
                    <Decrypt text={part.text} />
                  </em>
                ) : (
                  part.text
                ),
              )}
            </p>
            <p
              className="hero__lede rise"
              style={{ "--d": 2 } as React.CSSProperties}
            >
              <Rich text={hero.lede} />
            </p>
          </div>
          <div
            className="hero__ctas rise"
            style={{ "--d": 3 } as React.CSSProperties}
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
        </div>
        <div
          className="hero__meta mono rise"
          style={{ "--d": 4 } as React.CSSProperties}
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
