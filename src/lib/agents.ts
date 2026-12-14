import type { Agent, Attribution } from '@/data/types';

export function agentValidFor(agent: Agent | undefined, organiserId: string) {
  return (
    !!agent &&
    agent.status === 'active' &&
    (agent.platformLevel || agent.organiserLinks.some((l) => l.organiserId === organiserId && l.status === 'approved'))
  );
}

/** Attribution from a shared link lasts 30 days */
export function freshAttribution(a?: Attribution) {
  if (!a) return undefined;
  return Date.now() - new Date(a.at).getTime() < 30 * 86400_000 ? a : undefined;
}
