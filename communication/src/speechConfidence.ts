// Un score absent ou invalide ne doit jamais devenir un faux pourcentage.
export function readSpeechConfidence(json: string): number | null {
  try {
    const result = JSON.parse(json);
    const score: unknown = result?.NBest?.[0]?.Confidence;
    return typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 1
      ? Math.round(score * 100) : null;
  } catch {
    return null;
  }
}
