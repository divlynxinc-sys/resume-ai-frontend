export function uniqueSkills(skills: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const value of skills) {
    if (typeof value !== "string") continue;
    const skill = value.trim();
    const key = skill.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(skill);
  }
  return unique;
}
