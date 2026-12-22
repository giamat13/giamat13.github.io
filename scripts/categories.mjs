// Automatic categories from repo topics, name, description and language.
// Manual fixes go in ../categories.json: "add"/"remove" adjust the automatic result, "repos" replaces it.
const RULES = {
  games: /\bgames?\b|\bsim\b|simulator|puzzle|arcade|trivia|racer|snake|tetris|\b2048\b|pong|chess|parkour|rock paper|\bcatch/,
  garmin: /garmin|connect iq|monkey ?c/,
  minecraft: /minecraft|\bmc\b|datapack|resource ?packs?|totems?\b|fabric mod/,
  claude: /claude|\bskills?\b|\bmods?\b(?=.*claude)|\bmcp\b/,
  ai: /\bai\b|ollama|\bllm\b|language model|semantle/,
  pc: /windows|desktop|\bpc\b|\bcmd\b|\bbat\b|\bram\b|chrome|extension|vs ?code|gamepad|xbox|screen ?(time|shot)|auto ?(mouse|updat)|yt ?dlp|py2exe/,
  study: /learn|homework|school|study|education|explain|kids?\b|periodic|english|tanakh|timetable|solar system|\bpi calc/,
  hp: /harry ?potter|hogwarts|marauders|wizard|muggle|\bhp\b/,
  '3d': /3d[ -]?print|chess set|\bstl\b|glb\b|3d ?paint|onshape|globe/,
};
const WEB = /\bcalc|converter|transcri|generator|builder|planner|translat|encrypt|password|editor|manager|\btools?\b|forecast|\brain\b|deals|stats|tracker|visualizer|recipe/;
// the GitHub topic that stands for each category; a repo carrying it is always in that category
export const TOPICS = { games: 'game', garmin: 'garmin', minecraft: 'minecraft', claude: 'claude', ai: 'ai', pc: 'pc-tool', study: 'education', hp: 'harry-potter', '3d': '3d', web: 'web-tool' };
export function categorize(project, overrides = {}, add = {}, remove = {}) {
  const { name } = project, plus = add[name] || [];
  let found = (overrides[name] || detect(project)).filter((c) => !remove[name]?.includes(c));
  found = [...new Set([...found, ...plus])];
  if (found.length > 1) found = found.filter((c) => c !== 'other' || plus.includes(c));
  return found.length ? found : ['other'];
}
function detect({ name, description = '', language = '', topics = [] }) {
  // "-", "_" and camelCase become spaces so names match word rules
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ');
  const text = `${topics.join(' ').replace(/-/g, ' ')} ${name} ${words} ${description} ${language}`.toLowerCase();
  const found = Object.keys(RULES).filter((c) => RULES[c].test(text));
  // "web" = a utility that runs in the browser; a live site alone is not enough (a game is not a tool)
  if (/^(html|javascript|typescript|css)$/i.test(language) && WEB.test(text) && !found.some((c) => ['games', 'garmin', 'minecraft', 'claude', 'pc'].includes(c))) found.push('web');
  for (const [c, topic] of Object.entries(TOPICS)) if (topics.includes(topic) && !found.includes(c)) found.push(c);
  return found.length ? found : ['other'];
}
