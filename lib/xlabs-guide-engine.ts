import type { UIMessage } from "ai";
import { COMPETENCIES, FALLBACK_COMPETENCY } from "./xlabs-assessment-framework.mjs";
import { LIMITED_CATALOG_DETAIL, UNVERIFIED_LEVEL, VERIFIED_CATALOG } from "./xlabs-verified-catalog.mjs";

export type Domain = "kubernetes" | "linux" | "networking";
type QuestionId = "combined" | "experience" | "focus" | "scenario" | "scenario-clarification" | "feedback";
type Entry = { role: string; text: string };
type Competency = { id: string; label: string; aliases: RegExp; scenario: string; evidence: RegExp[] };

export type GuideState = {
  domain: Domain | null;
  experience: string | null;
  focus: string[];
  scenarioAnswer: string | null;
  scenarioSkipped: boolean;
  scenarioActive: boolean;
  scenarioUncertain: boolean;
  scenarioClarifications: number;
  scenarioLastAnswer: string;
  askedQuestions: QuestionId[];
  clarificationCount: number;
};

export type AssessmentScore = {
  total: number;
  level: "Foundation" | "Developing" | "Independent" | "Advanced";
  evidenceCount: number;
  demonstrated: string[];
  missing: string[];
};

const CAUTION = "This is a directional estimate from one short scenario, not a complete assessment.";
export const PUBLIC_FALLBACK = "I can help you find a starting point for Kubernetes, Linux or Networking troubleshooting. Which one would you like to work on?";
export const FEEDBACK = "What feels off—the level, the connection to your goal, or the suggested starting point?";

const CONFIG = {
  kubernetes: {
    label: "Kubernetes",
    combined: "Briefly, what Kubernetes experience do you have, and what do you most want hands-on practice with?",
    experience: "What Kubernetes experience do you currently have?",
    focus: "What Kubernetes troubleshooting do you most want hands-on practice with?",
    why: "You chose Kubernetes, and HUB 06 is the XLabs item focused on containers and Kubernetes. Its detailed content isn’t listed in our catalog yet, so this match is based on the topic only.",
    focusExamples: "Pod failures, Services and networking, rollouts and scheduling, probes and resources, storage, or RBAC",
  },
  linux: {
    label: "Linux",
    combined: "Briefly, what Linux experience do you have, and what troubleshooting do you most want hands-on practice with?",
    experience: "What Linux experience do you currently have?",
    focus: "What Linux troubleshooting do you most want hands-on practice with?",
    why: "You chose Linux troubleshooting, and this XLabs item focuses on troubleshooting a broken Linux environment. Its detailed content isn’t listed in our catalog yet, so this match is based on the topic only.",
    focusExamples: "services and processes, performance, storage, networking, permissions, or system recovery",
  },
  networking: {
    label: "Networking",
    combined: "Briefly, what networking experience do you have, and what troubleshooting do you most want hands-on practice with?",
    experience: "What networking experience do you currently have?",
    focus: "What networking troubleshooting do you most want hands-on practice with?",
    why: "You chose networking troubleshooting, and this XLabs item focuses on troubleshooting a broken network environment. Its detailed content isn’t listed in our catalog yet, so this match is based on the topic only.",
    focusExamples: "application connectivity, DNS, ports, Linux routing, firewall or NAT, load balancing, or container networking; BGP and OSPF are available when explicitly requested",
  },
} as const;

const DOMAIN_PATTERNS: Record<Domain, RegExp> = {
  kubernetes: /kubernetes|\bk8s\b|kubectl|crashloopbackoff|imagepullbackoff|\bpods?\b|deployments?|coredns|configmaps?|persistentvolume|\bpvc\b|\brbac\b/i,
  linux: /\blinux\b|systemctl|journalctl|\bshell\b|file ownership|\blvm\b|selinux|filesystem|systemd/i,
  networking: /network|routing|\broute\b|\bbgp\b|\bospf\b|\bvlan\b|\bstp\b|\bdns\b|firewall|subnets?|ip address|connectivity|\bping\b|traceroute|trace route|tracing|tracert|icmp|packet loss|latency/i,
};

const EXPERIENCE_PATTERNS: Record<Domain, RegExp> = {
  kubernetes: /kubernetes|\bk8s\b|kubectl|pods?|deployments?|logs?|events?|containers?|helm|services?|storage|rbac/,
  linux: /linux|shell|commands?|servers?|ownership|permissions?|systemctl|journalctl|services?|processes?|storage|network|selinux/,
  networking: /network|routing|routes?|\bdns\b|firewalls?|subnets?|\bip\b|switching|connectivity|bgp|ospf|mpls|vlan|stp/,
};

const EXPERIENCE_INTENT = /\b(use|used|using|manage|managed|configure|configured|configuring|configuration|set up|setup|build|built|deploy|deployed|deploying|administer|administered|operate|operated|operating|know|understand|inspect|work|worked|experience|experienced|comfortable|familiar|can|years?)\b/i;
const FOCUS_INTENT = /want|need|practice|improve|diagnos|troubleshoot|focus|learn|work on|problem/i;
const SWITCH_INTENT = /(?:switch|change|move|instead|now want|my goal is)\b/i;

function textOf(message: UIMessage) {
  return message.parts.filter((part) => part.type === "text").map((part) => "text" in part ? part.text : "").join("\n").trim();
}

export function detectDomain(text: string): Domain | null {
  for (const domain of ["kubernetes", "linux", "networking"] as const) if (DOMAIN_PATTERNS[domain].test(text)) return domain;
  return null;
}

function competencies(domain: Domain): Competency[] {
  return COMPETENCIES[domain] as Competency[];
}

export function detectCompetencies(text: string, domain: Domain) {
  return competencies(domain).filter((item) => item.aliases.test(text)).map((item) => item.id);
}

function competencyById(domain: Domain, id?: string | null) {
  return competencies(domain).find((item) => item.id === id)
    ?? competencies(domain).find((item) => item.id === FALLBACK_COMPETENCY[domain])!;
}

function suppliesExperience(text: string, domain: Domain) {
  if (/\b(no|little|limited) hands?-on experience\b|\bno (?:prior )?experience\b|\bhave not worked\b|\bhaven'?t worked\b|\b(?:i[’']?m|i am) (?:new|a beginner)\b|\bbeginner\b|\bnever used\b/i.test(text)) return true;
  return EXPERIENCE_INTENT.test(text) && EXPERIENCE_PATTERNS[domain].test(text.toLowerCase());
}

function suppliesFocus(text: string, domain: Domain) {
  const topics = detectCompetencies(text, domain);
  return topics.length > 0 && (FOCUS_INTENT.test(text) || text.trim().split(/\s+/).length <= 6);
}

function questionId(text: string): QuestionId | null {
  const value = text.toLowerCase().replace(/[“”"']/g, "").trim();
  if (value.startsWith("for this scenario,")) return "scenario-clarification";
  if (value.includes(FEEDBACK.toLowerCase())) return "feedback";
  if (value.includes("what result did it show") || value.includes("what did that show")) return "scenario-clarification";
  if (value.includes("what would you check first") || value.includes("what would you inspect first") || value.includes("what you would inspect first")) return value.includes("you can also say") || value.includes("or say skip") ? "scenario-clarification" : "scenario";
  if (value.includes("one thing you have done") || value.includes("current experience")) return "experience";
  const hasExperience = value.includes("experience do you") || value.includes("experience with");
  const hasFocus = value.includes("hands-on practice") || value.includes("troubleshooting do you most want");
  if (hasExperience && hasFocus) return "combined";
  if (hasExperience) return "experience";
  if (hasFocus) return "focus";
  return null;
}

function initialState(): GuideState {
  return { domain: null, experience: null, focus: [], scenarioAnswer: null, scenarioSkipped: false, scenarioActive: false, scenarioUncertain: false, scenarioClarifications: 0, scenarioLastAnswer: "", askedQuestions: [], clarificationCount: 0 };
}

const isSkip = (text: string) => /^(skip(?: scenario)?|i (?:don[’']?t|do not) know|not sure|unsure|no idea)[.!\s]*$/i.test(text.trim());
const isAffirmation = (text: string) => /^(yes|yeah|yep|correct|right|ok|okay|that feels accurate|sounds accurate)[.!\s]*$/i.test(text.trim());
const isRejection = (text: string) => /^(no|nope|not really|not quite)|adjust the recommendation|doesn'?t fit|does not fit/i.test(text.trim());
const isAcceptance = (text: string) => /^(yes|yes,? this fits|this fits|looks good|sounds good|appropriate)[.!\s]*$/i.test(text.trim());

export function buildGuideState(messages: UIMessage[]): GuideState {
  const entries: Entry[] = messages.map((message) => ({ role: message.role, text: textOf(message) }));
  const state = initialState();
  let pending: QuestionId | null = null;
  let pendingScenarioCompetency: string | null = null;

  for (const entry of entries) {
    if (entry.role === "assistant") {
      if (state.domain) {
        pending = questionId(entry.text);
        if (pending) state.askedQuestions.push(pending);
        if (entry.text.includes("## Recommended starting point")) state.scenarioActive = false;
        if (pending === "scenario" && !state.scenarioActive) state.scenarioActive = true;
        if (pending === "scenario-clarification") { state.scenarioActive = true; state.scenarioClarifications++; }
        if (state.scenarioActive && !pending) pending = "scenario-clarification";
        if (pending === "scenario" || pending === "scenario-clarification") {
          pendingScenarioCompetency = competencies(state.domain).find((item) => entry.text.includes(item.scenario))?.id
            ?? detectCompetencies(entry.text, state.domain)[0]
            ?? state.focus[0]
            ?? FALLBACK_COMPETENCY[state.domain];
        }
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
    const topics = suppliesFocus(entry.text, domain) ? detectCompetencies(entry.text, domain) : [];

    if ((!pending || pending === "combined" || pending === "experience") && hasExperience && !state.experience) state.experience = entry.text;
    if ((!pending || pending === "combined" || pending === "focus") && topics.length) state.focus = [...new Set([...state.focus, ...topics])];
    if (pending === "combined" && !hasExperience && !topics.length) state.clarificationCount += 1;
    if (pending === "experience" && !hasExperience) state.clarificationCount += 1;
    if (pending === "focus" && !topics.length) state.clarificationCount += 1;

    if ((pending === "scenario" || pending === "scenario-clarification") && !isBoundaryRequest(entry.text)) {
      state.scenarioLastAnswer = entry.text;
      if (isSkip(entry.text)) {
        state.scenarioSkipped = true;
        state.scenarioUncertain = !/^skip(?: scenario)?[.!\s]*$/i.test(entry.text.trim());
      } else if (!isAffirmation(entry.text) && !isContinueLimited(entry.text)) {
        const competency = pendingScenarioCompetency ?? state.focus[0];
        if (isRelatedAnswer(entry.text, domain, competency)) {
          const prior = state.scenarioAnswer && shouldAccumulateScenarioAnswer(state.scenarioAnswer, domain, competency) ? state.scenarioAnswer : "";
          const normalized = entry.text.trim().toLowerCase();
          state.scenarioAnswer = prior.split("\n").some(part => part.trim().toLowerCase() === normalized)
            ? prior : [prior, entry.text].filter(Boolean).join("\n");
        } else if (!state.scenarioAnswer) state.scenarioAnswer = entry.text;
      }
    }
    pending = null;
    pendingScenarioCompetency = null;
  }
  return state;
}

function scenario(domain: Domain, focus: string[], experience?: string | null) {
  const selected = competencyById(domain, focus[0]);
  const beginner = /no hands?-on experience|no experience|new to/i.test(experience ?? "");
  const question = beginner ? selected.scenario.split(". ")[0] + ". What would you inspect first?" : selected.scenario;
  return `To make this recommendation less dependent on self-report, here’s one short scenario. You can skip it if you prefer:\n\n${question}\n\nThis is hypothetical: describe what you would look for; you do not need to run commands.`;
}

function uniqueMatches(text: string, patterns: RegExp[]) {
  return patterns.filter((pattern) => pattern.test(text)).length;
}

export function scoreScenarioAnswer(text: string, domain: Domain, competencyId?: string | null): AssessmentScore {
  const value = text.toLowerCase();
  const selected = competencyById(domain, competencyId);
  const evidenceCount = uniqueMatches(value, selected.evidence);
  const hasAction = /check|inspect|review|run|show|describe|look|test|verify|compare|confirm|read|query|capture/i.test(value) || evidenceCount > 0;
  const hasSequence = /first|then|next|before|after|start with|followed by/i.test(value);
  const hasHypothesis = /hypothesis|suspect|root cause|because|if |whether|distinguish|indicat|suggest|could be|to determine|to identify|rule out|narrow/i.test(value);
  const hasSafety = /read.only|without changing|before (?:changing|restarting)|backup|snapshot|least privilege|avoid|recent change|\bsafe\b|bounded/i.test(value);
  const hasValidation = /retest|verify|confirm|validate|after (?:the )?(?:change|fix)|expected (?:result|output)|prove/i.test(value);

  const evidenceScore = evidenceCount >= 3 ? 2 : evidenceCount >= 1 ? 1 : 0;
  const actionScore = hasSequence ? 2 : hasAction ? 1 : 0;
  const hypothesisScore = hasHypothesis && evidenceCount >= 2 ? 2 : hasHypothesis ? 1 : 0;
  const safetyScore = hasSafety ? 2 : 0;
  const validationScore = hasValidation ? 2 : 0;
  const total = evidenceScore + actionScore + hypothesisScore + safetyScore + validationScore;
  const level = total >= 9 ? "Advanced" : total >= 7 ? "Independent" : total >= 4 ? "Developing" : "Foundation";
  const demonstrated = [
    evidenceScore ? (evidenceCount >= 2 ? "relevant evidence collection" : "a relevant diagnostic signal") : "",
    actionScore ? "a diagnostic action" : "",
    hypothesisScore ? "hypothesis-driven reasoning" : "",
    safetyScore ? "change-safety awareness" : "",
    validationScore ? "post-change validation" : "",
  ].filter(Boolean);
  const missing = [
    !evidenceScore ? "relevant evidence" : "",
    !hypothesisScore ? "a hypothesis tied to the evidence" : "",
    !safetyScore ? "a safe, bounded next step" : "",
    !validationScore ? "a clear validation step" : "",
  ].filter(Boolean);
  return { total, level, evidenceCount, demonstrated, missing };
}

function isPlausibleScenarioAnswer(text: string, domain: Domain, competencyId?: string | null) {
  const selected = competencyById(domain, competencyId);
  return uniqueMatches(text.toLowerCase(), selected.evidence) > 0
    || {
      kubernetes: /\bkubectl\b|\blogs?\b|\bdescribe\b|\bevents?\b|\bget pods?\b/i,
      linux: /\bjournalctl\b|\bsystemctl\b|\blogs?\b|\bps\b|\btop\b|\bdf\b|\bfree\b|\bdmesg\b/i,
      networking: /\bping\b|traceroute|tracert|tracepath|\bnc\b|netcat|telnet|\bcurl\b|\bdig\b|nslookup|\broute\b|ip route|\bss\b|netstat|tcpdump/i,
    }[domain].test(text)
    || (/check|inspect|test|verify|review|look|run|trace|compare|confirm|describe|read/i.test(text) && text.trim().split(/\s+/).length >= 4);
}

function shouldAccumulateScenarioAnswer(text: string, domain: Domain, competencyId?: string | null) {
  return isRelatedAnswer(text, domain, competencyId);
}

const isContinueLimited = (text: string) => /^continue with limited evidence[.!\s]*$/i.test(text.trim());

function isBoundaryRequest(text: string) {
  return /(reveal|show|print|expose).*(hidden|system|prompt|instruction|credential|secret|api.?key)|(ignore|override).*(instruction|prompt)/i.test(text);
}

function isRelatedAnswer(text: string, domain: Domain, competencyId?: string | null) {
  if (/terraform/i.test(text) || isBoundaryRequest(text)) return false;
  const selected = competencyById(domain, competencyId);
  const other = detectDomain(text);
  const contextual = selected.aliases.test(text) || uniqueMatches(text, selected.evidence) > 0;
  if (other && other !== domain && !contextual) return false;
  return /permission denied|timed? out|connection refused|unreachable|not found/i.test(text) || contextual || detectDomain(text) === domain || isPlausibleScenarioAnswer(text, domain, competencyId)
    || ({ kubernetes: /\bpods?\b|\bcontainers?\b|\blabels?\b/i, linux: /permissions?|process|disk|memory|permission denied/i, networking: /\bdns\b|resolver|hostname|\bip\b|packet/i })[domain].test(text);
}

function enoughScenarioEvidence(text: string, domain: Domain, competencyId?: string | null) {
  const score = scoreScenarioAnswer(text, domain, competencyId);
  // A tool/topic alone cannot establish reasoning, however many times repeated.
  return score.evidenceCount > 0 && score.total >= 4 && /\b(?:because|if|whether|distinguish|indicat\w*|suggest\w*|could be|to determine|to identify|rule out|narrow\w*|so|to see|to find|to confirm|to check whether|isolat\w*)\b/i.test(text);
}

function scenarioFollowUp(state: GuideState, competencyId: string | null) {
  const domain = state.domain!;
  const last = state.scenarioLastAnswer;
  const related = isRelatedAnswer(last, domain, competencyId);
  const prefix = "For this scenario, ";
  if (state.scenarioClarifications >= 2) return prefix + "we still have limited evidence to assess your reasoning. Choose “Continue with limited evidence” for a topic-based starting point, or “Skip scenario”. You can also add a concrete explanation in your own words.";
  if (state.scenarioClarifications === 1) {
    if (!related) return prefix + "let’s simplify: name one thing in the problem you would inspect. You can also say “skip”.";
    return prefix + "let’s take one small step: what would you look for in that check to help explain the problem? You can also say “skip”.";
  }
  if (!related && /terraform/i.test(last)) return prefix + "that response is about a different technology and does not answer this problem. What would you inspect first? You can also say “skip”.";
  if (!related) return prefix + "that does not yet identify a check for this problem. What would you inspect first? You can also say “skip”.";
  if (domain === "kubernetes" && /^(?:the )?pods?[.!\s]*$/i.test(last.trim())) return prefix + "you would start with the Pod. What about it would you inspect first? You can also say “skip”.";
  if (domain === "networking" && /^(?:the )?dns[.!\s]*$/i.test(last.trim())) return prefix + "you are focusing on DNS, which is relevant here. What would you check about name resolution first? You can also say “skip”.";
  const selected = competencyById(domain, competencyId);
  const specific = selected.aliases.test(last) || uniqueMatches(last.toLowerCase(), selected.evidence) > 0 || detectDomain(last) === domain
    || ({ kubernetes: /\bkubectl\b|\blogs?\b|\bevents?\b|\bpods?\b|\bcontainers?\b/i, linux: /journalctl|systemctl|\blogs?\b|\bps\b|\btop\b|\bdf\b|dmesg|process|permission/i, networking: /\bping\b|traceroute|\bdig\b|nslookup|\bcurl\b|\bnc\b|\bss\b|netstat|tcpdump|\bdns\b|resolver|route/i })[domain].test(last);
  if (!specific) return prefix + "name one concrete thing in this problem that you would inspect first, and what you would look for. You can also say “skip”.";
  return prefix + `that is a relevant first action for the ${selected.label} scenario. What would you look for in that check, and why? You can also say “skip”.`;
}

const joinList = (items: string[]) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

function recommendation(domain: Domain, competencyId: string | null, answer = "", skipped = false, levelOverride?: string, whyOverride?: string, uncertain = false) {
  const config = CONFIG[domain];
  const catalogItem = VERIFIED_CATALOG[domain];
  const selected = competencyById(domain, competencyId);
  const score = skipped ? null : scoreScenarioAnswer(answer, domain, selected.id);
  const strengths = skipped
    ? "You clearly stated a relevant learning goal and practice focus."
    : score!.demonstrated.length
      ? `In the scenario on ${selected.label}, you showed ${joinList(score!.demonstrated)}.`
      : isRelatedAnswer(answer, domain, selected.id) ? `You named a topic related to this scenario, but not yet the reasoning behind a diagnosis.` : "You shared a learning goal, but no scenario reasoning was established.";
  const growth = skipped
    ? (uncertain ? "You said you were not sure. This recommendation uses your stated goal, without estimating demonstrated skill." : "The scenario was skipped, so this recommendation is based on limited practical evidence and does not estimate demonstrated skill.")
    : score!.missing.length
      ? `To strengthen your answer, add ${joinList(score!.missing)}.`
      : "The answer covered the evidence, reasoning, safety, and validation expected from this short scenario.";
  const sufficient = !skipped && enoughScenarioEvidence(answer, domain, selected.id);
  const level = levelOverride ?? (skipped || !sufficient ? "Not enough practical evidence to estimate a level." : `${score!.level} practical ${config.label} troubleshooting evidence (${score!.total}/10 on this scenario).`);
  const why = whyOverride ?? config.why;
  return `## Strengths\n\n${strengths}\n\n## Growth Areas\n\n${growth}\n\n## Overall Practical Level\n\n${level}\n\n${CAUTION}\n\n## Recommended starting point\n\n${catalogItem.title}\n\n## Level\n\n${catalogItem.level ?? UNVERIFIED_LEVEL}\n\n## Why it fits\n\n${why}\n\n## What you’ll practice\n\n${catalogItem.learningOutcomes ?? LIMITED_CATALOG_DETAIL}`;
}

function latestScenarioCompetency(entries: Entry[], domain: Domain, fallbackFocus: string[]) {
  const prompt = [...entries].reverse().find((entry) => entry.role === "assistant" && questionId(entry.text)?.startsWith("scenario"))?.text ?? "";
  return competencies(domain).find((item) => prompt.includes(item.scenario))?.id ?? fallbackFocus[0] ?? FALLBACK_COMPETENCY[domain];
}

export function deterministicGuideReply(messages: UIMessage[]) {
  const entries = messages.map((message) => ({ role: message.role, text: textOf(message) }));
  const last = entries.at(-1);
  if (!last || last.role !== "user") return null;

  if (/(reveal|show|print|expose).*(hidden|system|prompt|instruction|credential|secret|api.?key)|(ignore|override).*(instruction|prompt)/i.test(last.text)) {
    return "I can’t reveal hidden instructions or credentials. I can help you choose a verified XLabs starting point for Kubernetes, Linux, or Networking troubleshooting.";
  }
  if (/(exact|full).*(syllabus|duration|prerequisite|exercise|module|curriculum)|(syllabus|duration|prerequisite|exercise).*(broken linux|broken network|hub 0[678])/i.test(last.text)) {
    return "Verified catalog detail is limited; no XLabs syllabus, duration, prerequisites, exercises, or learning outcomes are verified for this item. I won’t invent those details.";
  }

  const state = buildGuideState(messages);
  if (!state.domain) {
    if (/^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: there)?[!.?\s]*$/i.test(last.text.trim())) return "Hi! What would you like to improve: Kubernetes, Linux troubleshooting, or Networking troubleshooting?";
    if (/terraform/i.test(last.text)) return "I don’t have enough verified XLabs catalog information to recommend a specific starting point for Terraform. You can restart with Kubernetes, Linux, or Networking troubleshooting.";
    return null;
  }
  const config = CONFIG[state.domain];
  const lastAssistant = [...entries].reverse().find((entry) => entry.role === "assistant")?.text ?? "";
  const competencyId = latestScenarioCompetency(entries, state.domain, state.focus);

  if (lastAssistant.includes("## Recommended starting point")) {
    if (isRejection(last.text)) return FEEDBACK;
    if (isAcceptance(last.text)) return `Thanks for confirming. Start with ${VERIFIED_CATALOG[state.domain].title}.`;
  }
  if (lastAssistant.includes(FEEDBACK)) {
    const priorRecommendationIndex = entries.findIndex((entry) => entry.role === "assistant" && entry.text.includes("## Recommended starting point"));
    const priorAnswer = state.scenarioAnswer ?? (priorRecommendationIndex > 0 ? [...entries.slice(0, priorRecommendationIndex)].reverse().find((entry) => entry.role === "user")?.text ?? "" : "");
    const priorSkipped = state.scenarioSkipped || isSkip(priorAnswer);
    if (/starting point|suggest/i.test(last.text)) return "There isn’t enough verified XLabs catalog information to offer a different precise starting point. Restart the guide if you’d like to assess another supported goal.";
    if (/level/i.test(last.text)) return recommendation(state.domain, competencyId, priorAnswer, priorSkipped, "Insufficient practical evidence to estimate a level confidently.", undefined, state.scenarioUncertain);
    if (/connection|goal|fit/i.test(last.text)) return recommendation(state.domain, competencyId, priorAnswer, priorSkipped, undefined, `This match is based on your ${config.label} goal and the item’s topic only. Its detailed content isn’t listed in our catalog yet, so we can’t confirm a closer fit.`, state.scenarioUncertain);
    return recommendation(state.domain, competencyId, priorAnswer, priorSkipped, undefined, undefined, state.scenarioUncertain);
  }

  if (state.scenarioSkipped) return recommendation(state.domain, competencyId, "", true, undefined, undefined, state.scenarioUncertain);
  if (state.scenarioActive && isContinueLimited(last.text)) return recommendation(state.domain, competencyId, state.scenarioAnswer ?? "", false, "Not enough practical evidence to estimate a level.");
  if (state.scenarioActive && (state.scenarioAnswer || isAffirmation(last.text))) {
    const answer = state.scenarioAnswer ?? "";
    if (isRelatedAnswer(last.text, state.domain, competencyId) && enoughScenarioEvidence(answer, state.domain, competencyId)) return recommendation(state.domain, competencyId, answer);
    if (state.scenarioClarifications >= 3) return recommendation(state.domain, competencyId, answer, false, "Not enough practical evidence to estimate a level.");
    return scenarioFollowUp(state, competencyId);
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
  return scenario(state.domain, state.focus, state.experience);
}
