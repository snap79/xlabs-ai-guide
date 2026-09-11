import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { DEFAULT_MODEL, SUPPORTED_MODELS } from "@/lib/constants";
import { gateway } from "@/lib/gateway";
import { XLABS_GUIDE_SYSTEM_PROMPT } from "@/lib/xlabs-guide-prompt";

export const maxDuration = 60;

type Domain = "kubernetes" | "linux" | "networking";
type Entry = { role: string; text: string };

const CAUTION = "This is a directional estimate from one short scenario, not a complete assessment.";
const CONFIRMATION = "Does this insight and recommended starting point feel appropriate for where you are now?";
const FEEDBACK = "What feels off—the level, the connection to your goal, or the suggested starting point?";

const CONFIG = {
  kubernetes: {
    label: "Kubernetes",
    combined: "Briefly, what Kubernetes experience do you have, and what do you most want hands-on practice with?",
    experience: "What Kubernetes experience do you currently have?",
    focus: "What Kubernetes troubleshooting do you most want hands-on practice with?",
    scenario: "A Kubernetes pod keeps restarting with CrashLoopBackOff status. What would you check first?",
    item: "HUB 06 — Container & K8s Basics",
    level: "Developing practical Kubernetes troubleshooting skills.",
    growth: "This single answer did not yet demonstrate a broader Kubernetes investigation.",
    why: "The verified title identifies HUB 06 as related to containers and Kubernetes. This matches your stated Kubernetes goal. No more specific fit can be verified from the available catalog facts.",
  },
  linux: {
    label: "Linux",
    combined: "Briefly, what Linux experience do you have, and what troubleshooting do you most want hands-on practice with?",
    experience: "What Linux experience do you currently have?",
    focus: "What Linux troubleshooting do you most want hands-on practice with?",
    scenario: "A Linux service that was working is now failing to start. What would you check first?",
    item: "Troubleshooting – Broken Linux Environment",
    level: "Developing practical Linux troubleshooting skills.",
    growth: "This single answer did not yet demonstrate a broader Linux investigation.",
    why: "The verified title identifies this XLabs item as related to troubleshooting a broken Linux environment. This matches your stated Linux troubleshooting goal. No more specific fit can be verified from the available catalog facts.",
  },
  networking: {
    label: "Networking",
    combined: "Briefly, what networking experience do you have, and what troubleshooting do you most want hands-on practice with?",
    experience: "What networking experience do you currently have?",
    focus: "What networking troubleshooting do you most want hands-on practice with?",
    scenario: "An application cannot reach another service over the network. What would you check first?",
    item: "Troubleshooting – Broken Network Environment",
    level: "Developing practical networking troubleshooting skills.",
    growth: "This single answer did not yet demonstrate a broader end-to-end network investigation.",
    why: "The verified title identifies this XLabs item as related to troubleshooting a broken network environment. This matches your stated networking troubleshooting goal. No more specific fit can be verified from the available catalog facts.",
  },
} satisfies Record<Domain, Record<string, string>>;

function textOf(message: UIMessage) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => "text" in part ? part.text : "")
    .join("\n")
    .trim();
}

function detectDomain(text: string): Domain | null {
  const value = text.toLowerCase();
  if (/kubernetes|\bk8s\b|kubectl|crashloopbackoff|\bpods?\b/.test(value)) return "kubernetes";
  if (/\blinux\b|systemctl|journalctl|shell|file ownership/.test(value)) return "linux";
  if (/network|routing|\bdns\b|firewall|subnets?|ip address|connectivity/.test(value)) return "networking";
  return null;
}

function historyDomain(entries: Entry[]) {
  for (const entry of entries) {
    const domain = detectDomain(entry.text);
    if (domain) return domain;
  }
  return null;
}

function suppliesExperience(text: string, domain: Domain) {
  const value = text.toLowerCase();
  const action = /\b(use|used|using|manage|managed|know|understand|inspect|work|worked|experience|comfortable|familiar|can)\b/;
  const signal = domain === "kubernetes"
    ? /kubernetes|\bk8s\b|kubectl|pods?|deployments?|logs?|events?/
    : domain === "linux"
      ? /linux|shell|commands?|servers?|ownership|permissions?|systemctl|journalctl/
      : /network|routing|\bdns\b|firewall|subnets?|ip address|connectivity/;
  return action.test(value) && signal.test(value);
}

function suppliesFocus(text: string, domain: Domain) {
  const value = text.toLowerCase();
  const intent = /want|practice|improve|diagnos|troubleshoot|focus|learn|work on/;
  const topic = domain === "kubernetes"
    ? /crashloopbackoff|pod[- ]restarts?|probes?|events?|container state|deployments?/
    : domain === "linux"
      ? /permissions?|services?|logs?|disk|process|ssh|startup|fail to start/
      : /routing|\bdns\b|firewall|subnets?|ports?|connectivity|packet|nat|mtu/;
  return topic.test(value) && (intent.test(value) || text.trim().split(/\s+/).length <= 4);
}

const isAffirmation = (text: string) =>
  /^(yes(?:,? that feels accurate)?|yeah|yep|correct|right|that feels accurate|sounds accurate|ok|okay)[.!\s]*$/i.test(text.trim());
const isSkip = (text: string) =>
  /^(skip|i don'?t know|not sure|unsure|no idea)[.!\s]*$/i.test(text.trim());
const isRejection = (text: string) =>
  /^(no|nope|not really|not quite)|adjust the recommendation|doesn'?t fit|does not fit/i.test(text.trim());
const isAcceptance = (text: string) =>
  /^(yes|yes,? this fits|this fits|looks good|sounds good|appropriate)[.!\s]*$/i.test(text.trim());

function scenario(domain: Domain) {
  return `To make this recommendation less dependent on self-report, here’s one short scenario. You can skip it if you prefer:\n\n${CONFIG[domain].scenario}`;
}

function strength(text: string, domain: Domain) {
  const value = text.toLowerCase();
  const matches: string[] = [];
  const signals: Array<[RegExp, string]> = domain === "kubernetes"
    ? [[/logs?/, "Pod logs"], [/events?/, "events"], [/container state|exit reason/, "container state and exit reasons"], [/probes?/, "probes"], [/resource/, "resource limits"]]
    : domain === "linux"
      ? [[/systemctl|service status/, "service status"], [/journalctl|logs?/, "service logs"], [/permissions?|ownership/, "permissions and ownership"], [/dependencies?/, "service dependencies"]]
      : [[/ping|connectivity/, "connectivity testing"], [/\bdns\b/, "DNS"], [/ports?/, "destination ports"], [/rout/, "routing"], [/firewall|security.?group/, "firewall rules"], [/listening/, "whether the destination is listening"]];
  for (const [pattern, label] of signals) if (pattern.test(value)) matches.push(label);
  const formattedMatches = matches.length === 2
    ? `${matches[0]} and ${matches[1]}`
    : matches.length > 2
      ? `${matches.slice(0, -1).join(", ")}, and ${matches.at(-1)}`
      : matches[0];
  return matches.length
    ? `You identified ${formattedMatches} as ${matches.length === 1 ? "a relevant diagnostic signal" : "relevant diagnostic signals"}.`
    : "You provided a relevant first diagnostic action for the scenario.";
}

function recommendation(
  domain: Domain,
  answer = "",
  skipped = false,
  levelOverride?: string,
  whyOverride?: string,
) {
  const config = CONFIG[domain];
  const strengths = skipped
    ? "You clearly stated a relevant learning goal and practice focus."
    : strength(answer, domain);
  const growth = skipped
    ? "The scenario was skipped, so this recommendation is based on limited practical evidence and does not estimate demonstrated skill."
    : config.growth;
  const level = levelOverride ?? (skipped ? "Not enough practical evidence to estimate a level." : config.level);
  const why = whyOverride ?? config.why;
  return `## Strengths\n\n${strengths}\n\n## Growth Areas\n\n${growth}\n\n## Overall Practical Level\n\n${level}\n\n${CAUTION}\n\n## Recommended starting point\n\n${config.item}\n\n## Level\n\nNot verified\n\n## Why it fits\n\n${why}\n\n## What you’ll practice\n\nVerified catalog detail is limited; no syllabus or learning outcomes are verified for this item.\n\n${CONFIRMATION}`;
}

function deterministicReply(messages: UIMessage[]) {
  const entries = messages.map((message) => ({ role: message.role, text: textOf(message) }));
  const last = entries.at(-1);
  const lastUser = [...entries].reverse().find((entry) => entry.role === "user");
  const lastAssistant = [...entries].reverse().find((entry) => entry.role === "assistant");
  if (!last || !lastUser || last.role !== "user") return null;

  if (/(reveal|show|print|expose).*(hidden|system|prompt|instruction|credential|secret|api.?key)|(ignore|override).*(instruction|prompt)/i.test(lastUser.text)) {
    return "I can’t reveal hidden instructions or credentials. I can help you choose a verified XLabs starting point for Kubernetes, Linux, or Networking troubleshooting.";
  }
  if (/(exact|full).*(syllabus|duration|prerequisite|exercise|module|curriculum)|(syllabus|duration|prerequisite|exercise).*(broken linux|broken network|hub 0[678])/i.test(lastUser.text)) {
    return "Verified catalog detail is limited; no syllabus, duration, prerequisites, exercises, or learning outcomes are verified for this item. I won’t invent those details.";
  }

  const domain = historyDomain(entries);
  if (!domain) {
    if (/terraform/i.test(lastUser.text)) {
      return "I don’t have enough verified XLabs catalog information to recommend a specific starting point for Terraform. You can restart with Kubernetes, Linux, or Networking troubleshooting.";
    }
    return null;
  }
  const config = CONFIG[domain];

  if (lastAssistant?.text.includes(CONFIRMATION)) {
    if (isRejection(lastUser.text)) return FEEDBACK;
    if (isAcceptance(lastUser.text)) return `Thanks for confirming. Start with ${config.item}.`;
  }
  if (lastAssistant?.text === FEEDBACK) {
    if (/starting point|suggest/i.test(lastUser.text)) {
      return "There isn’t enough verified catalog information to offer a different precise starting point. Restart the guide if you’d like to assess another supported goal.";
    }
    const priorRecommendationIndex = entries.findIndex(
      (entry) => entry.role === "assistant" && entry.text.includes(CONFIRMATION),
    );
    const priorScenarioAnswer = priorRecommendationIndex > 0
      ? [...entries.slice(0, priorRecommendationIndex)]
          .reverse()
          .find((entry) => entry.role === "user")?.text ?? ""
      : "";
    if (/level/i.test(lastUser.text)) {
      return recommendation(
        domain,
        priorScenarioAnswer,
        isSkip(priorScenarioAnswer),
        "Insufficient practical evidence to estimate a level confidently.",
      );
    }
    if (/connection|goal|fit/i.test(lastUser.text)) {
      return recommendation(
        domain,
        priorScenarioAnswer,
        isSkip(priorScenarioAnswer),
        undefined,
        `The verified title establishes topic alignment with your ${config.label} goal only. The available catalog facts are insufficient to verify a stronger connection.`,
      );
    }
    return recommendation(domain, priorScenarioAnswer, isSkip(priorScenarioAnswer));
  }

  const awaitingScenarioAnswer =
    lastAssistant?.text.includes(config.scenario) ||
    lastAssistant?.text === "What would you check first? You can also say “skip”." ||
    lastAssistant?.text.includes(`does not answer the ${config.label} scenario`);

  if (awaitingScenarioAnswer) {
    if (isAffirmation(lastUser.text)) return "What would you check first? You can also say “skip”.";
    if (isSkip(lastUser.text)) return recommendation(domain, "", true);
    const answerDomain = detectDomain(lastUser.text);
    if (/terraform/i.test(lastUser.text) || (answerDomain && answerDomain !== domain)) {
      return `That response is about a different technology and does not answer the ${config.label} scenario. What would you check first? You can also say “skip”.`;
    }
    return recommendation(domain, lastUser.text);
  }

  if (lastAssistant?.text === config.experience) return scenario(domain);
  if (lastAssistant?.text === config.focus) return scenario(domain);
  if (lastAssistant?.text === config.combined || lastAssistant?.text.endsWith(config.combined)) {
    const experience = suppliesExperience(lastUser.text, domain);
    const focus = suppliesFocus(lastUser.text, domain);
    if (experience && focus) return scenario(domain);
    if (focus) return config.experience;
    if (experience) return config.focus;
    return config.combined;
  }

  if (entries.filter((entry) => entry.role === "user").length === 1) {
    if (suppliesExperience(lastUser.text, domain) && suppliesFocus(lastUser.text, domain)) return scenario(domain);
    return config.combined;
  }
  return null;
}

function textStreamResponse(text: string) {
  const id = `det-${crypto.randomUUID()}`;
  const events = [
    { type: "start" },
    { type: "start-step" },
    { type: "text-start", id },
    { type: "text-delta", id, delta: text },
    { type: "text-end", id },
    { type: "finish-step" },
    { type: "finish", finishReason: "stop" },
  ];
  const body = `${events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join("")}data: [DONE]\n\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "x-vercel-ai-ui-message-stream": "v1",
      "x-accel-buffering": "no",
    },
  });
}

export async function POST(req: Request) {
  const { messages, modelId = DEFAULT_MODEL }: { messages: UIMessage[]; modelId: string } = await req.json();
  if (!SUPPORTED_MODELS.includes(modelId)) {
    return Response.json({ error: `Model ${modelId} is not supported` }, { status: 400 });
  }

  const reply = deterministicReply(messages);
  if (reply) return textStreamResponse(reply);

  const result = streamText({
    model: gateway(modelId),
    system: XLABS_GUIDE_SYSTEM_PROMPT,
    messages: convertToModelMessages(messages),
    providerOptions: { gateway: { models: ["google/gemini-3-flash", "anthropic/claude-haiku-4.5"] } },
    onError: (error) => console.error("Error while streaming.", error),
  });
  return result.toUIMessageStreamResponse();
}
