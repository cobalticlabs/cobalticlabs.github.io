import { analytics } from "@/content/site";

export function Analytics() {
  if (!analytics.goatCounter) return null;
  return (
    <script
      data-goatcounter={`https://${analytics.goatCounter}.goatcounter.com/count`}
      async
      src="https://gc.zgo.at/count.js"
    />
  );
}
