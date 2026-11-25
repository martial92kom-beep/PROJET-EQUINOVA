type Language = 'fr' | 'en';
import {correctBuildingNames,isFrenchFindingQuestion,type AutomaticBuildingOptions} from './buildingSuggestions.ts';

// Corrections limitées. Des confusions observées sont normalisées seulement
// lorsque le terme constitue la destination d'une question de localisation.
// Les phrases multiples, URL et nombres décimaux ne sont pas repunctués.
export function formatTranscript(raw: string, language: Language, options:AutomaticBuildingOptions={}): string {
  let text = raw.trim();
  if (!text || /(?:https?:\/\/|www\.)/i.test(text)) return text;
  if (language === 'fr') {
    text = text.replace(/^(où|ou|comment|pourquoi|quand)\.(?:\s*)(?=(?:se\s+trouv(?:e|ent)|est|sont|aller|puis-je|peut-on)\b)/iu, '$1 ');
    text = text.replace(/^ou(?=\s+(?:se\s+trouv(?:e|ent)|est|sont)\b)/iu, 'Où');
  } else {
    text = text.replace(/^(where|what|when|why|how)\.(?:\s*)(?=(?:is|are|can|do|does|to)\b)/iu, '$1 ');
  }
  text = correctBuildingNames(text,language,options);
  if(options.provisional)return text;
  // Une seule phrase : ne pas fusionner les phrases dictées séparément.
  const body = text.replace(/[.?!]+\s*$/u, '').trim();
  if (/[.?!]/u.test(body)) return text;
  const question = language === 'fr'
    ? /^(?:où\s+(?:se\s+trouv(?:e|ent)|est|sont|puis-je|peut-on)|comment\s+(?:aller|faire|puis-je|peut-on|obtenir|accéder)|(?:pourquoi|quand)\s+(?:est|sont|le|la|les|puis-je|peut-on)|est-ce\s+qu['’e]|(?:quel|quelle|quels|quelles)\s+(?:est|sont)|combien\s+(?:coûte|coûtent|de))\b/iu.test(body)
    : /^(?:(?:where|what|when|why)\s+(?:is|are|can|do|does)|how\s+(?:can|do|does|to|much|many)|(?:can|could|should|may)\s+(?:i|we|you))\b/iu.test(body);
  if (question||language==='fr'&&isFrenchFindingQuestion(body)) return body.charAt(0).toUpperCase() + body.slice(1) + (language === 'fr' ? ' ?' : '?');
  return text;
}
