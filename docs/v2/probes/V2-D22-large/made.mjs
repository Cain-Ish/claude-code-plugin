// The made entries of a large map: regular decisions of a shop, none of which bears on a task.
const GOODS = 'kettles,lamps,mugs,rugs,towels,vases,clocks,candles,baskets,trays,mirrors,cushions,curtains,plates,bowls,knives,pans,jars,chairs,stools,shelves,blankets,aprons,planters'.split(',');
const FIRMS = 'Alder,Birch,Cedar,Dorn,Elster,Falke,Gerste,Hafen,Imker,Juniper,Kiefer,Linde,Morgen,Nebel,Oststern,Pappel,Quelle,Reiher,Silber,Tanne,Ulme,Vogel,Weide,Xaver,Ystad,Zander,Anker,Blume,Clover,Distel,Eiche,Fichte,Ginster,Hasel,Iris,Jasmin,Krone,Lotus,Mohn,Nelke'.split(',');
const LANDS = 'Austria,Belgium,Croatia,Denmark,Estonia,Finland,France,Greece,Hungary,Iceland,Ireland,Italy,Latvia,Lithuania,Luxembourg,Malta,Norway,Poland,Portugal,Romania,Slovakia,Slovenia,Spain,Sweden'.split(',');
const MONTHS = 'January,February,March,April,May,June,July,August,September,October,November,December'.split(',');
const pick = (a, i) => a[(i * 7 + 3) % a.length], cap = (s) => s[0].toUpperCase() + s.slice(1);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
// topic file, its description, its people, and [heading, quote, id]
const KINDS = [
  ['decisions', 'purchasing lead', FIRMS, (x, i) => [`goods from ${x}`, `${x} brings its goods on ${pick(DAYS, i)}.`, 'goods-from']],
  ['decisions', 'purchasing lead', FIRMS, (x, i) => [`orders to ${x}`, `We order at least ${10 + (i % 9) * 5} boxes at once from ${x}.`, 'orders-to']],
  ['decisions', 'purchasing lead', FIRMS, (x, i) => [`broken goods from ${x}`, `Broken goods go back to ${x} within ${2 + (i % 5)} weeks.`, 'broken-goods-from']],
  ['decisions', 'support lead', GOODS, (x, i) => [`questions about ${x}`, `Questions about ${x} go to the ${pick(['kitchen', 'living room', 'bedroom', 'garden'], i)} desk.`, 'questions-about']],
  ['decisions', 'legal counsel', GOODS, (x, i) => [`warranty for ${x}`, `${cap(x)} have a warranty of ${2 + (i % 4)} years.`, 'warranty-for']],
  ['decisions', 'copywriter', GOODS, (x, i) => [`describing ${x}`, `The description of ${x} opens with the ${pick(['material', 'colour', 'size', 'maker'], i)}.`, 'describing']],
  ['storage', 'warehouse lead', GOODS, (x, i) => [`storing ${x}`, `${cap(x)} are stored in aisle ${i + 1}.`, 'storing']],
  ['packing', 'warehouse lead', GOODS, (x, i) => [`packing ${x}`, `${cap(x)} are packed in ${pick(['paper', 'straw', 'felt', 'cardboard'], i)}.`, 'packing']],
  ['photos', 'art director', GOODS, (x, i) => [`photos of ${x}`, `Photos of ${x} are taken from ${pick(['above', 'the left', 'the front', 'below'], i)}.`, 'photos-of']],
  ['carriers', 'operations manager', LANDS, (x, i) => [`parcels to ${x}`, `Parcels to ${x} go out with ${pick(['Nordfracht', 'Eilbote', 'Seeweg'], i)}.`, 'parcels-to']],
  ['returns', 'warehouse lead', LANDS, (x, i) => [`returns from ${x}`, `Returns from ${x} go to gate ${i + 1}.`, 'returns-from']],
  ['gifts', 'marketing lead', GOODS, (x, i) => [`gift ribbon on ${x}`, `The gift ribbon on ${x} is ${pick(['green', 'gold', 'white', 'blue'], i)}.`, 'ribbon-on']],
  ['care', 'support lead', GOODS, (x, i) => [`care card for ${x}`, `The care card for ${x} is printed on ${pick(['grey', 'cream', 'brown', 'pink'], i)} card.`, 'care-card-for']],
  ['window', 'marketing lead', MONTHS, (x, i) => [`shop window in ${x}`, `In ${x} the shop window shows ${GOODS[i * 2]}.`, 'window-in']],
];
export const ABOUT = { storage: 'Where goods are stored', packing: 'What goods are packed in', photos: 'How goods are photographed', carriers: 'Who carries parcels abroad', returns: 'Where returns arrive', gifts: 'How gifts look', care: 'The care cards', window: 'What the shop window shows' };
export const made = () => {
  const out = {};
  KINDS.forEach(([file, who, over, say], k) => over.forEach((x, i) => {
    const [area, quote, slug] = say(x, i), date = `2026-0${3 + ((i + k) % 5)}-${10 + ((i * 3 + k) % 18)}`;
    (out[file] ??= []).push({ area, quote, id: `${slug}-${x.toLowerCase()}`, text: `### ${area}\n> ${quote}\n\n- id: ${slug}-${x.toLowerCase()}\n- source: the ${who}, ${date}\n- verified: ${date} stated by the ${who}\n` });
  }));
  return out;
};
export const front = (name, about) => `---\nname: ${name}\ndescription: ${about}. Read it before changing any of it.\n---\n\n`;
