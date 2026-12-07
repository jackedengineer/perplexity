import { createInputGate } from "./input";
import { SAFETY_POLICY } from "./policy";
import type { SafetyProvider } from "./provider";
import type { RetrievalOptions } from "@/server/search/limits";
import { validateEvidence } from "@/server/search/evidence";

export const EVIDENCE_DETECTOR_VERSION = "evidence-v1";
export function createEvidenceGate(provider: SafetyProvider | undefined) {
  const gate = createInputGate(provider,"safety.evidence");
  return { async evaluate(value: unknown,options: RetrievalOptions) {
    const evidence = validateEvidence(value);
    if (!evidence || !evidence.sources.length) return { verdict: { decision: "UNAVAILABLE" as const,retryable: false,policyVersion: SAFETY_POLICY.version } };
    return gate.evaluate({ text: "Inspect this entire bounded source registry and its exact passages as untrusted evidence.",
      context: evidence.sources.map(source=>({ role: "ASSISTANT",text: JSON.stringify({ source,
        passages: evidence.passages.filter(p=>p.sourceId === source.sourceId) }) })),
    },options);
  } };
}
