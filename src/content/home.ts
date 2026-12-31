import type {
  Engagement,
  Faq,
  Founder,
  Service,
  Step,
  TableElement,
  Testimonial,
} from "./types";

export const hero = {
  eyebrow: "Software studio · Lahore, Pakistan",
  /** One big word, scrambled into from the brand by the intro. */
  word: "Software",
  tag: "with *AI* built in.",
  lede: "We design and build *websites, mobile apps and AI automations* for startups and growing businesses. One team, from the first call to launch day.",
  hint: "Move your mouse over the atom",
};

export const stack = [
  "Next.js",
  "React Native",
  "FastAPI",
  "Python",
  "PostgreSQL",
  "LLM pipelines",
  "RAG",
  "AI agents",
  "Stripe",
  "Docker",
];

export const servicesIntro = {
  kicker: "What we build",
  title: "Three things, done properly.",
};

export const services: Service[] = [
  {
    slug: "websites",
    title: "Websites & web apps",
    summary:
      "Marketing sites that load fast and rank on Google, and web apps your customers log into every day.",
    tags: ["Next.js", "React", "SEO", "Dashboards"],
    shape: "browser",
    page: {
      title: "Website and web app development",
      lede: "Fast marketing websites that rank on Google, and web apps your customers log into every day. Designed, built and launched by one team in Lahore.",
      offers: [
        {
          title: "Marketing websites",
          body: "A site that loads in about a second, explains what you do clearly and turns visitors into calls or sales. Built so you can edit the words yourself.",
        },
        {
          title: "Web apps and dashboards",
          body: "Customer portals, booking systems, admin panels and internal tools, with logins, payments and the reports your team needs.",
        },
        {
          title: "SEO from day one",
          body: "Clean structure, fast pages, sitemaps and the details Google checks, so the site can be found without paying for every visit.",
        },
        {
          title: "Rescue and rebuild",
          body: "Slow or broken site? We can fix what you have or move it to a modern setup without losing your Google ranking.",
        },
      ],
      forWho: [
        "Startups launching their first product",
        "Businesses whose current site is slow, old or hard to update",
        "Teams that need an internal tool instead of another spreadsheet",
      ],
      faqs: [
        {
          question: "How long does a website take?",
          answer:
            "A marketing website usually takes two to four weeks. A web app depends on its features; the written plan after our first call gives a timeline with weekly milestones.",
        },
        {
          question: "Can I edit the site myself?",
          answer:
            "Yes. We can set up the content so you can change text and images without a developer.",
        },
        {
          question: "Do you handle hosting and the domain?",
          answer:
            "Yes. We set up hosting, the domain and email, in accounts you own.",
        },
      ],
    },
  },
  {
    slug: "mobile-apps",
    title: "Mobile apps",
    summary:
      "iOS and Android apps from one codebase, with the backend, payments and admin panel they need.",
    tags: ["React Native", "iOS", "Android", "Payments"],
    shape: "phone",
    page: {
      title: "Mobile app development",
      lede: "iOS and Android apps from one codebase, with the backend, payments and admin panel they need to run. From the first screen to the App Store.",
      offers: [
        {
          title: "iOS and Android together",
          body: "One React Native codebase for both stores, so you launch on every phone at once and pay for one build instead of two.",
        },
        {
          title: "Backend and admin panel",
          body: "The server, database and a web dashboard for your team to manage users, orders and content.",
        },
        {
          title: "Payments and logins",
          body: "Card payments, subscriptions, sign in with Google or Apple, and push notifications.",
        },
        {
          title: "App Store launch",
          body: "We prepare the store listings, screenshots and review submissions, and handle the back-and-forth with Apple and Google.",
        },
      ],
      forWho: [
        "Founders turning an idea into a first version",
        "Businesses that want their customers to order or book from a phone",
        "Companies with a website that now need an app to match",
      ],
      faqs: [
        {
          question: "Do I need separate apps for iPhone and Android?",
          answer:
            "No. We build both from one codebase, which saves time and money and keeps them in step.",
        },
        {
          question: "How long does an app take?",
          answer:
            "A focused first version usually takes two to three months. The written plan breaks it into weekly milestones you can test on your own phone.",
        },
        {
          question: "Who publishes the app?",
          answer:
            "We do the submission, under your own Apple and Google developer accounts, so the app stays yours.",
        },
      ],
    },
  },
  {
    slug: "ai-automation",
    title: "AI automations & agents",
    summary:
      "Chatbots that answer from your own documents, agents that take over repetitive work, and pipelines that read PDFs and emails for you.",
    tags: ["RAG", "Agents", "Document AI", "Evaluation"],
    shape: "network",
    page: {
      title: "AI automation and AI agents",
      lede: "Chatbots that answer from your own documents, agents that take over repetitive work, and pipelines that read PDFs and emails for you. Built to be checked, not just trusted.",
      offers: [
        {
          title: "Chatbots on your own documents",
          body: "An assistant that answers from your policies, products or case files, with a link to the source for every answer.",
        },
        {
          title: "Document and email processing",
          body: "Invoices, forms and emails read automatically, with the key details saved to your sheet, CRM or accounting software.",
        },
        {
          title: "AI agents for repetitive work",
          body: "Agents that sort support messages, draft replies, update records and hand anything unusual to a person.",
        },
        {
          title: "Testing before it ships",
          body: "Every AI feature gets a test set and checks on what it actually did, so a model or prompt change never quietly breaks it.",
        },
      ],
      forWho: [
        "Teams spending hours copying data between emails, PDFs and spreadsheets",
        "Support teams answering the same questions every day",
        "Businesses that tried a chatbot and couldn't trust its answers",
      ],
      faqs: [
        {
          question: "Is our data safe?",
          answer:
            "Your data stays in accounts you own, and we can use AI providers that don't train on it. We sign an NDA before you share anything.",
        },
        {
          question: "What if the AI gets something wrong?",
          answer:
            "We design for that: answers cite their sources, uncertain cases go to a person, and every change is tested before it goes live.",
        },
        {
          question: "Where do we start?",
          answer:
            "With a free 30-minute call. We look at how your team works and point out the tasks where AI would save the most time.",
        },
      ],
    },
  },
];

export const tableIntro = {
  kicker: "Our elements",
  title: "The periodic table of what we build with.",
  hint: "Pick a group to light it up.",
};

export const groups = [
  { id: "web", label: "Web" },
  { id: "mobile", label: "Mobile" },
  { id: "backend", label: "Backend" },
  { id: "ai", label: "AI" },
] as const;

export const elements: TableElement[] = [
  { symbol: "Nx", name: "Next.js", group: "web" },
  { symbol: "Re", name: "React", group: "web" },
  { symbol: "Ts", name: "TypeScript", group: "web" },
  { symbol: "Tw", name: "Tailwind CSS", group: "web" },
  { symbol: "Hn", name: "Hono", group: "web" },
  { symbol: "Vt", name: "Vite", group: "web" },
  { symbol: "Rn", name: "React Native", group: "mobile" },
  { symbol: "Io", name: "iOS", group: "mobile" },
  { symbol: "Ad", name: "Android", group: "mobile" },
  { symbol: "Fa", name: "FastAPI", group: "backend" },
  { symbol: "Py", name: "Python", group: "backend" },
  { symbol: "Nd", name: "Node.js", group: "backend" },
  { symbol: "Pg", name: "PostgreSQL", group: "backend" },
  { symbol: "Rd", name: "Redis", group: "backend" },
  { symbol: "Ce", name: "Celery", group: "backend" },
  { symbol: "Rb", name: "RabbitMQ", group: "backend" },
  { symbol: "Dk", name: "Docker", group: "backend" },
  { symbol: "Ga", name: "GitHub Actions", group: "backend" },
  { symbol: "St", name: "Stripe", group: "backend" },
  { symbol: "Lm", name: "LLMs", group: "ai" },
  { symbol: "Rg", name: "RAG", group: "ai" },
  { symbol: "Ag", name: "Agents", group: "ai" },
  { symbol: "Ev", name: "Evals", group: "ai" },
  { symbol: "Dc", name: "Document AI", group: "ai" },
  { symbol: "Em", name: "Embeddings", group: "ai" },
];

export const demoIntro = {
  kicker: "See it work",
  title: "An AI automation, step by step.",
  note: "A demo with sample data. Pick a task to watch it run.",
};

export const workIntro = {
  kicker: "Selected work · built by our founder",
  title: "Every project gets its own element.",
};

export const processIntro = {
  kicker: "How we work",
  title: "From idea to launch in four steps.",
};

export const steps: Step[] = [
  {
    label: "Call",
    title: "Talk it through",
    body: "A 30-minute call about your idea. You leave with clear next steps, even if we don't work together.",
  },
  {
    label: "Plan",
    title: "Agree the scope",
    body: "A written plan with features, timeline and price, so everyone knows what is being built.",
  },
  {
    label: "Build",
    title: "See it every week",
    body: "Weekly demos you can click through. You see real progress, not status reports.",
  },
  {
    label: "Launch",
    title: "Ship and support",
    body: "We launch it, watch it in production and stay on for fixes and new features.",
  },
];

export const engagementsIntro = {
  kicker: "Ways to work with us",
  title: "Pick the setup that fits.",
};

export const engagements: Engagement[] = [
  {
    name: "Fixed-price project",
    bestFor: "Websites, apps and first versions with a clear goal.",
    includes: [
      "A written plan and a fixed price before work starts",
      "Weekly demos you can click through",
      "Launch, handover and a walkthrough for your team",
    ],
    price: "Exact price agreed after the first call",
    from: { usd: "$1,000", pkr: "Rs 1,50,000" },
  },
  {
    name: "Monthly support",
    bestFor: "Products that keep growing after launch.",
    includes: [
      "A set number of hours every month",
      "New features, fixes and updates",
      "Help when something breaks",
    ],
    price: "Per month, based on hours",
    from: { usd: "$400", pkr: "Rs 60,000" },
  },
  {
    name: "AI automation audit",
    bestFor: "Teams that want to know where AI can help.",
    includes: [
      "A look at how your team works today",
      "A list of the tasks AI can take over",
      "A plan with costs and next steps",
    ],
    price: "Starts with a free 30-minute call",
  },
];

export const testimonialsIntro = {
  kicker: "Kind words",
  title: "What people say about our founder.",
};

export const testimonials: Testimonial[] = [
  {
    quote:
      "I collaborated with him closely and daily on product priorities and delivery. He is a proactive, dependable engineer and a pleasure to work with. His greatest strength is how he approaches problems. When an issue arose, he did not simply raise it. He came back with a well-reasoned recommendation and a clear point of view, which made decisions faster and more informed.",
    name: "Katrina Nguyen",
    role: "Special Projects Lead, Implement AI",
    href: "https://www.linkedin.com/in/katrina-nguyen-467b28143/",
  },
  {
    quote:
      "Abdul Basit is an excellent software engineer with strong technical knowledge and a genuinely positive attitude. I enjoyed working with him across multiple projects, each of which benefited greatly from his contributions.",
    name: "Shahzeb M",
    role: "CEO, Techanzy",
  },
  {
    quote:
      "Basit was a valuable contributor to our work on Happy Fish, Yat Guan, and Overmugged at Voltade. He demonstrated strong problem-solving skills, a collaborative mindset, and a commitment to delivering quality work.",
    name: "Leonard Loo",
    role: "CEO, Voltade",
  },
  {
    quote:
      "His work on Legiflow, the LLM Evaluator project for Turing, and n8n onboarding automation reflected his ability to adapt to different technical challenges and deliver practical solutions.",
    name: "Aswad Ali",
    role: "CTO, Devsarch",
  },
];

export const faqIntro = {
  kicker: "Questions",
  title: "Things people ask before we start.",
};

export const faqs: Faq[] = [
  {
    question: "How much does a project cost?",
    answer:
      "It depends on what you need. After a free 30-minute call we send a written plan with a fixed price, so you know the cost before any work starts.",
  },
  {
    question: "How long does it take?",
    answer:
      "A marketing website usually takes a few weeks. A mobile app or an AI system takes longer. The written plan includes a timeline with weekly milestones.",
  },
  {
    question: "Who owns the code?",
    answer:
      "You do. Once the project is paid, the code, designs and accounts are yours, and we hand everything over.",
  },
  {
    question: "Can you work with our existing team or code?",
    answer:
      "Yes. We can join an existing codebase, work alongside your developers, or pick up a project that has stalled.",
  },
  {
    question: "What happens after launch?",
    answer:
      "We watch the launch closely and fix anything that comes up. After that you can keep us on monthly support for new features and updates, or run it yourself.",
  },
  {
    question: "Do you sign NDAs?",
    answer:
      "Yes. We're happy to sign an NDA before you share the details of your idea.",
  },
  {
    question: "Do you work with clients outside Pakistan?",
    answer:
      "Yes. We're based in Lahore and work with clients anywhere. Calls happen over video at a time that suits both sides.",
  },
];

export const founder: Founder = {
  name: "Abdul Basit",
  role: "Founder · Software engineer building AI systems, LLM pipelines and full-stack apps.",
  quote:
    "I started Cobaltic Labs to build software the way I'd want it built for me: simple to use, fast, and with AI where it actually saves time.",
  portfolio: "https://abdulbaxit.github.io",
};

export const blogIntro = {
  kicker: "Blog",
  title: "Notes from the lab.",
  lede: "Short, practical writing about building software and putting AI to work.",
};

export const contact = {
  kicker: "Start a project",
  title: "Have an idea? Let's build it.",
  body: "Tell us what you want to make. We'll reply within one working day with honest advice and a rough plan.",
  cta: "Book a 30-minute call",
  formTitle: "Or send a message",
  projectTypes: [
    "Website",
    "Web app",
    "Mobile app",
    "AI automation",
    "Not sure yet",
  ],
};

export const auditOffer = {
  kicker: "Free AI audit",
  title: "Find out where AI can save your team time.",
  body: "Book a free 30-minute call. We look at how your team works today and send you a short list of the tasks AI could take over, with rough costs. No obligation.",
  points: [
    "3 tasks AI could take over",
    "Rough cost and time for each",
    "Honest advice, even if the answer is not yet",
  ],
  cta: "Book my free audit",
};
