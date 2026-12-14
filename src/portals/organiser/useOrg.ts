import { useStore } from '@/store/store';

export function useOrg() {
  const id = useStore((s) => s.persona.organiserId);
  return useStore((s) => s.organisers.find((o) => o.id === id));
}
