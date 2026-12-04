import { extractEstimatedBracketFromHtml } from '../lib/archidekt-bracket-html.mjs';

const deckId = process.argv[2] || '9576428';
const api = await fetch(`https://archidekt.com/api/decks/${deckId}/`).then((response) => response.json());
const html = await fetch(`https://archidekt.com/decks/${deckId}/`).then((response) => response.text());

console.log({
  deckId,
  name: api.name,
  edhBracket: api.edhBracket,
  scrapedBracket: extractEstimatedBracketFromHtml(html),
  commander: api.cards?.filter((card) => (card.categories || []).some((cat) => String(cat).toLowerCase().includes('commander')))?.[0]?.card?.oracleCard?.name,
});