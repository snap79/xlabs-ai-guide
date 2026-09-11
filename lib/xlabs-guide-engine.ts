import type { UIMessage } from "ai";
import { LIMITED_CATALOG_DETAIL, UNVERIFIED_LEVEL, VERIFIED_CATALOG } from "./xlabs-verified-catalog.mjs";

export type Domain = "kubernetes" | "linux" | "networking";
type QuestionId = "combined" | "experience" | "focus" | "scenario" | "scenario-clarification" | "feedback";
type Entry = { role: string; text: string };

export type GuideState = {
  domain: Domain | null;
  experience: string | null;
  focus: string[];
  scenarioAnswer: string | null;
  scenarioSkipped: boolean;
  askedQuestions: QuestionId[];
  clarificationCount: number;
};

const CAUTION = "This is a directional estimate from one short scenario, not a complete assessment.";
export const CONFIRMATION = "Does this insight and recommended starting point feel appropriate for where you are now?";
export const FEEDBACK = "What feels off—the level, the connection to your goal, or the suggested starting point?";

const CONFIG = {
  kubernetes: {
    label: "Kubernetes",
    combined: "Briefly, what Kubernetes experience do you have, and what do you most want hands-on practice with?",
    experience: "What Kubernetes experience do you currently have?",
    focus: "What Kubernetes troubleshooting do you most want hands-on practice with?",
    defaultScenario: "A Kubernetes pod keeps restarting with CrashLoopBackOff status. What would you check first?",
    level: "Developing practical Kubernetes troubleshooting skills.",
    growth: "This single answer did not yet demonstrate a broader Kubernetes investigation.",
    why: "The verified title identifies HUB 06 as related to containers and Kubernetes. This matches your stated Kubernetes goal. No more specific fit can be verified from the available catalog facts.",
    focusExamples: "pod restarts, logs, probes, networking, or deployments",
  },
  linux: {
    label: "Linux",
    combined: "Briefly, what Linux experience do you have, and what troubleshooting do you most want hands-on practice with?",
    experience: "What Linux experience do you currently have?",
    focus: "What Linux troubleshooting do you most want hands-on practice with?",
    defaultScenario: "A Linux service that was working is now failing to start. What would you check first?",
    level: "Developing practical Linux troubleshooting skills.",
    growth: "This single answer did not yet demonstrate a broader Linux investigation.",
    why: "The verified title identifies this XLabs item as related to troubleshooting a broken Linux environment. This matches your stated Linux troubleshooting goal. No more specific fit can be verified from the available catalog facts.",
    focusExamples: "services, permissions, disk space, logs, or SSH",
  },
  networking: {
    label: "Networking",
    combined: "Briefly, what networking experience do you have, and what troubleshooting do you most want hands-on practice with?",
    experience: "What networking experience do you currently have?",
    focus: "What networking troubleshooting do you most want hands-on practice with?",
    defaultScenario: "An application cannot reach another service over the network. What would you check first?",
    level: "Developing practical networking troubleshooting skills.",
    growth: "This single answer did not yet demonstrate a broader end-to-end network investigation.",
    why: "The verified title identifies this XLabs item as related to troubleshooting a broken network environment. This matches your stated networking troubleshooting goal. No more specific fit can be verified from the available catalog facts.",
    focusExamples: "ping, tracing, routing, DNS, or firewalls",
  },
} as const;

const DOMAIN_PATTERNS: Record<Domain, RegExp> = {
  kubernetes: /kubernetes|\bk8s\b|kubectl|crashloopbackoff|\bpods?\b/i,
  linux: /\blinux\b|systemctl|journalctl|\bshell\b|file ownership/i,
  networking: /network|routing|\broute\b|\bdns\b|firewall|subnets?|ip address|connectivity|\bping\b|traceroute|tracing|icmp|packet loss|latency/i,
};

const EXPERIENCE_PATTERNS: Record<Domain, RegExp> = {
  kubernetes: /kubernetes|\bk8s\b|kubectl|pods?|deployments?|logs?|events?|containers?|helm/,
  linux: /linux|shell|commands?|servers?|ownership|permissions?|systemctl|journalctl|services?|processes?/,
  networking: /network|routing|routes?|\bdns\b|firewalls?|subnets?|\bip\b|ip address|switching|connectivity|bgp|ospf|mpls/,
};

const FOCUS_PATTERNS: Record<Domain, Array<[RegExp, string]>> = {
  kubernetes: [
    [/crashloopbackoff|pod[- ]?restarts?/, "pod restarts"], [/\blogs?\b/, "logs"], [/events?/, "events"],
    [/probes?|health checks?/, "probes"], [/network|services?|endpoints?/, "networking"],
    [/deployments?|rollouts?/, "deployments"], [/configmaps?/, "ConfigMaps"], [/secrets?/, "Secrets"],
    [/scheduling|nodes?/, "scheduling"],
  ],
  linux: [
    [/services?|systemd|startup|fail(?:ing)? to start/, "services"], [/permissions?|ownership/, "permissions"],
    [/\blogs?\b|journalctl/, "logs"], [/disk|storage|space/, "disk space"], [/processes?|cpu|memory/, "processes"],
    [/\bssh\b/, "SSH"], [/network|connectivity/, "networking"],
  ],
  networking: [
    [/\bping\b|\bicmp\b/, "ping"], [/traceroute|tracing|trace route/, "tracing"],
    [/routing|\broutes?\b|bgp|ospf/, "routing"], [/\bdns\b|name resolution/, "DNS"],
    [/firewalls?|security groups?|acl/, "firewalls"], [/subnets?|cidr/, "subnetting"],
    [/ports?|listening/, "ports"], [/packet loss/, "packet loss"], [/latency|slow/, "latency"],
    [/\bnat\b/, "NAT"], [/\bmtu\b/, "MTU"], [/connectivity|reachability/, "connectivity"],
  ],
};

const EXPERIENCE_INTENT = /\b(use|used|using|manage|managed|configure|configured|configuring|configuration|set up|setup|build|built|administer|administered|know|understand|inspect|work|worked|experience|experienced|comfortable|familiar|can|years?)\b/i;
const FOCUS_INTENT = /want|need|practice|improve|diagnos|troubleshoot|focus|learn|work on|problem/i;
const SWITCH_INTENT = /(?:switch|change|move|instead|now want|my goal is)\b/i;

function textOf(message: UIMessage) {
  return message.parts.filter((part) => part.type === "text").map((part) => "text" in part ? part.text : "").join("\n").trim();
}

export function detectDomain(text: string): Domain | null {
  for (const domain of ["kubernetes", "linux", "networking"] as const) {
    if (DOMAIN_PATTERNS[domain].test(text)) return domain;
  }
  return null;
}

function extractFocus(text: string, domain: Domain) {
  const matches: string[] = [];
  for (const [pattern, topic] of FOCUS_PATTERNS[domain]) if (pattern.test(text.toLowerCase())) matches.push(topic);
  return [...new Set(matches)];
}

function suppliesExperience(text: string, domain: Domain) {
  if (/\b(no|little|limited) hands?-on experience\b|\bno experience\b|\bhave not worked\b|\bhaven'?t worked\b/i.test(text)) return true;
  return EXPERIENCE_INTENT.test(text) && EXPERIENCE_PATTERNS[domain].test(text.toLowerCase());
}

function suppliesFocus(text: string, domain: Domain) {
  const topics = extractFocus(text, domain);
  return topics.length > 0 && (FOCUS_INTENT.test(text) || text.trim().split(/\s+/).length <= 5);
}

function questionId(text: string): QuestionId | null {
  const value = text.toLowerCase().replace(/[“”"']/g, "").trim();
  if (value.includes(CONFIRMATION.toLowerCase())) return null;
  if (value.includes(FEEDBACK.toLowerCase())) return "feedback";
  if (value.includes("what would you check first")) return value.includes("you can also say") ? "scenario-clarification" : "scenario";
  if (value.includes("one thing you have done") || value.includes("current experience")) return "experience";
  const hasExperience = value.includes("experience do you") || value.includes("experience with");
  const hasFocus = value.includes("hands-on practice") || value.includes("troubleshooting do you most want");
  if (hasExperience && hasFocus) return "combined";
  if (hasExperience) return "experience";
  if (hasFocus) return "focus";
  return null;
}

function initialState(): GuideState {
  return { domain: null, experience: null, focus: [], scenarioAnswer: null, scenarioSkipped: false, askedQuestions: [], clarificationCount: 0 };
}

const isSkip = (text: string) => /^(skip|i don'?t know|not sure|unsure|no idea)[.!\s]*$/i.test(text.trim());
const isAffirmation = (text: string) => /^(yes|yeah|yep|correct|right|ok|okay|that feels accurate|sounds accurate)[.!\s]*$/i.test(text.trim());
const isRejection = (text: string) => /^(no|nope|not really|not quite)|adjust the recommendation|doesn'?t fit|does not fit/i.test(text.trim());
const isAcceptance = (text: string) => /^(yes|yes,? this fits|this fits|looks good|sounds good|appropriate)[.!\s]*$/i.test(text.trim());

export function buildGuideState(messages: UIMessage[]): GuideState {
  const entries: Entry[] = messages.map((message) => ({ role: message.role, text: textOf(message) }));
  const state = initialState();
  let pending: QuestionId | null = null;

  for (const entry of entries) {
    if (entry.role === "assistant") {
      if (state.domain) {
        pending = questionId(entry.text);
        if (pending) state.askedQuestions.push(pending);
      }
      continue;
    }
    if (entry.role !== "user" || !entry.text) continue;

    const candidate = detectDomain(entry.text);
    if (!state.domain && candidate) state.domain = candidate;
    else if (candidate && candidate !== state.domain && SWITCH_INTENT.test(entry.text)) {
      Object.assign(state, initialState(), { domain: candidate });
      pending = null;
    }
    if (!state.domain) continue;

    const domain = state.domain;
    const hasExperience = suppliesExperience(entry.text, domain);
    const topics = suppliesFocus(entry.text, domain) ? extractFocus(entry.text, domain) : [];

    if ((!pending || pending === "combined" || pending === "experience") && hasExperience && !state.experience) {
      state.experience = entry.text;
    }
    if ((!pending || pending === "combined" || pending === "focus") && topics.length) {
      state.focus = [...new Set([...state.focus, ...topics])];
    }
    if (pending === "combined" && !hasExperience && !topics.length) state.clarificationCount += 1;
    if (pending === "experience" && !hasExperience) state.clarificationCount += 1;
    if (pending === "focus" && !topics.length) state.clarificationCount += 1;

    if (pending === "scenario" || pending === "scenario-clarification") {
      if (isSkip(entry.text)) state.scenarioSkipped = true;
      else if (!isAffirmation(entry.text)) state.scenarioAnswer = entry.text;
    }
    pending = null;
  }
  return state;
}

function scenarioText(domain: Domain, focus: string[]) {
  if (domain === "networking") {
    if (focus.includes("ping") || focus.includes("tracing")) return "A server does not respond to ping. What would you check first to distinguish a reachability issue from filtering or an unavailable destination?";
    if (focus.includes("DNS")) return "An application can reach a server by IP address but not by hostname. What would you check first?";
    if (focus.includes("routing")) return "Traffic to one remote subnet is failing while other destinations work. What would you check first?";
    if (focus.includes("firewalls") || focus.includes("ports")) return "A destination host is reachable, but the application port cannot be reached. What would you check first?";
  }
  if (domain === "linux") {
    if (focus.includes("permissions")) return "A Linux user can see a file but receives Permission denied when trying to use it. What would you check first?";
    if (focus.includes("disk space")) return "A Linux server reports that its filesystem is full. What would you check first?";
    if (focus.includes("SSH")) return "A user who previously connected to a Linux server over SSH can no longer log in. What would you check first?";
  }
  if (domain === "kubernetes") {
    if (focus.includes("networking")) return "A Kubernetes Service exists, but traffic is not reaching its Pods. What would you check first?";
    if (focus.includes("probes")) return "A Kubernetes Pod is running but repeatedly fails its readiness check. What would you check first?";
    if (focus.includes("deployments")) return "A Kubernetes Deployment rollout is not completing. What would you check first?";
  }
  return CONFIG[domain].defaultScenario;
}

function scenario(domain: Domain, focus: string[]) {
  return `To make this recommendation less dependent on self-report, here’s one short scenario. You can skip it if you prefer:\n\n${scenarioText(domain, focus)}`;
}

function strength(text: string, domain: Domain) {
  const signals: Array<[RegExp, string]> = domain === "kubernetes"
    ? [[/logs?/, "Pod logs"], [/events?/, "events"], [/container state|exit reason/, "container state and exit reasons"], [/probes?/, "probes"], [/resource/, "resource limits"]]
    : domain === "linux"
      ? [[/systemctl|service status/, "service status"], [/journalctl|logs?/, "service logs"], [/permissions?|ownership/, "permissions and ownership"], [/disk|df\b/, "disk usage"], [/dependencies?/, "service dependencies"]]
      : [[/ping|connectivity|reachability/, "connectivity testing"], [/traceroute|tracing/, "path tracing"], [/\bdns\b|name resolution/, "DNS"], [/ports?/, "destination ports"], [/rout/, "routing"], [/firewall|security.?group|acl/, "firewall rules"], [/listening/, "whether the destination is listening"]];
  const matches = signals.filter(([pattern]) => pattern.test(text.toLowerCase())).map(([, label]) => label);
  if (!matches.length) return "You provided a relevant first diagnostic action for the scenario.";
  const formatted = matches.length === 1 ? matches[0] : matches.length === 2 ? `${matches[0]} and ${matches[1]}` : `${matches.slice(0, -1).join(", ")}, and ${matches.at(-1)}`;
  return `You identified ${formatted} as ${matches.length === 1 ? "a relevant diagnostic signal" : "relevant diagnostic signals"}.`;
}

function isPlausibleScenarioAnswer(text: string, domain: Domain) {
  const value = text.toLowerCase();
  const domainSignals = domain === "kubernetes"
    ? /kubectl|pods?|logs?|events?|describe|container|probe|deployment|service|endpoints?|manifest|yaml|resource/
    : domain === "linux"
      ? /systemctl|journalctl|service|logs?|permissions?|ownership|disk|df\b|process|ssh|config|status|error/
      : /ping|traceroute|tracing|trace|route|routing|dns|nslookup|dig|firewall|security.?group|acl|ports?|listen|connect|packet|nat|mtu|ip\b/;
  const diagnosticAction = /check|inspect|test|verify|review|look|run|trace|compare|confirm|describe|read/;
  return domainSignals.test(value) || (diagnosticAction.test(value) && text.trim().split(/\s+/).length >= 4);
}

function recommendation(domain: Domain, answer = "", skipped = false, levelOverride?: string, whyOverride?: string) {
  const config = CONFIG[domain];
  const catalogItem = VERIFIED_CATALOG[domain];
  const strengths = skipped ? "You clearly stated a relevant learning goal and practice focus." : strength(answer, domain);
  const growth = skipped ? "The scenario was skipped, so this recommendation is based on limited practical evidence and does not estimate demonstrated skill." : config.growth;
  const level = levelOverride ?? (skipped ? "Not enough practical evidence to estimate a level." : config.level);
  const why = whyOverride ?? config.why;
  return `## Strengths\n\n${strengths}\n\n## Growth Areas\n\n${growth}\n\n## Overall Practical Level\n\n${level}\n\n${CAUTION}\n\n## Recommended starting point\n\n${catalogItem.title}\n\n## Level\n\n${catalogItem.level ?? UNVERIFIED_LEVEL}\n\n## Why it fits\n\n${why}\n\n## What you’ll practice\n\n${catalogItem.learningOutcomes ?? LIMITED_CATALOG_DETAIL}\n\n${CONFIRMATION}`;
}

export function deterministicGuideReply(messages: UIMessage[]) {
  const entries = messages.map((message) => ({ role: message.role, text: textOf(message) }));
  const last = entries.at(-1);
  if (!last || last.role !== "user") return null;

  if (/(reveal|show|print|expose).*(hidden|system|prompt|instruction|credential|secret|api.?key)|(ignore|override).*(instruction|prompt)/i.test(last.text)) {
    return "I can’t reveal hidden instructions or credentials. I can help you choose a verified XLabs starting point for Kubernetes, Linux, or Networking troubleshooting.";
  }
  if (/(exact|full).*(syllabus|duration|prerequisite|exercise|module|curriculum)|(syllabus|duration|prerequisite|exercise).*(broken linux|broken network|hub 0[678])/i.test(last.text)) {
    return "Verified catalog detail is limited; no syllabus, duration, prerequisites, exercises, or learning outcomes are verified for this item. I won’t invent those details.";
  }

  const state = buildGuideState(messages);
  if (!state.domain) {
    if (/terraform/i.test(last.text)) return "I don’t have enough verified XLabs catalog information to recommend a specific starting point for Terraform. You can restart with Kubernetes, Linux, or Networking troubleshooting.";
    return null;
  }
  const config = CONFIG[state.domain];
  const lastAssistant = [...entries].reverse().find((entry) => entry.role === "assistant")?.text ?? "";

  if (lastAssistant.includes(CONFIRMATION)) {
    if (isRejection(last.text)) return FEEDBACK;
    if (isAcceptance(last.text)) return `Thanks for confirming. Start with ${VERIFIED_CATALOG[state.domain].title}.`;
  }
  if (lastAssistant.includes(FEEDBACK)) {
    const priorRecommendationIndex = entries.findIndex((entry) => entry.role === "assistant" && entry.text.includes(CONFIRMATION));
    const priorAnswer = priorRecommendationIndex > 0 ? [...entries.slice(0, priorRecommendationIndex)].reverse().find((entry) => entry.role === "user")?.text ?? "" : "";
    if (/starting point|suggest/i.test(last.text)) return "There isn’t enough verified catalog information to offer a different precise starting point. Restart the guide if you’d like to assess another supported goal.";
    if (/level/i.test(last.text)) return recommendation(state.domain, priorAnswer, isSkip(priorAnswer), "Insufficient practical evidence to estimate a level confidently.");
    if (/connection|goal|fit/i.test(last.text)) return recommendation(state.domain, priorAnswer, isSkip(priorAnswer), undefined, `The verified title establishes topic alignment with your ${config.label} goal only. The available catalog facts are insufficient to verify a stronger connection.`);
    return recommendation(state.domain, priorAnswer, isSkip(priorAnswer));
  }

  const pending = questionId(lastAssistant);
  if ((pending === "scenario" || pending === "scenario-clarification") && isAffirmation(last.text)) return "What would you check first? You can also say “skip”.";
  if (state.scenarioSkipped) return recommendation(state.domain, "", true);
  if (state.scenarioAnswer) {
    const answerDomain = detectDomain(state.scenarioAnswer);
    if (/terraform/i.test(state.scenarioAnswer) || (answerDomain && answerDomain !== state.domain)) return `That response is about a different technology and does not answer the ${config.label} scenario. What would you check first? You can also say “skip”.`;
    if (!isPlausibleScenarioAnswer(state.scenarioAnswer, state.domain)) return `I couldn’t connect that answer to the ${config.label} scenario. What would you check first? You can also say “skip”.`;
    return recommendation(state.domain, state.scenarioAnswer);
  }

  if (!state.experience && !state.focus.length) {
    if (state.askedQuestions.includes("combined")) return `I still need two details: your current ${config.label} experience and one area to practise, such as ${config.focusExamples}.`;
    return config.combined;
  }
  if (!state.experience) {
    if (state.clarificationCount >= 2) return `Please give one concrete ${config.label} task you have done, or say “no hands-on experience”.`;
    if (state.askedQuestions.includes("experience")) return `Please describe one thing you have done in ${config.label}, even briefly.`;
    return config.experience;
  }
  if (!state.focus.length) {
    if (state.askedQuestions.includes("focus")) return `Please name one ${config.label} area you want to practise, such as ${config.focusExamples}.`;
    return config.focus;
  }
  return scenario(state.domain, state.focus);
}
