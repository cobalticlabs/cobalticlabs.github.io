import { ArrowIcon } from "./Icons";
import { auditOffer } from "@/content/home";
import { site } from "@/content/site";

export function AuditOffer() {
  return (
    <section className="wrap" id="audit" aria-labelledby="audit-title">
      <div className="offer" data-reveal="">
        <div className="offer__text">
          <p className="mono offer__kicker">{auditOffer.kicker}</p>
          <h2 id="audit-title">{auditOffer.title}</h2>
          <p>{auditOffer.body}</p>
        </div>
        <div className="offer__side">
          <ul>
            {auditOffer.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <a
            className="btn btn--primary"
            href={site.callUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-goatcounter-click="audit-cta"
          >
            {auditOffer.cta}
            <ArrowIcon />
          </a>
        </div>
      </div>
    </section>
  );
}
