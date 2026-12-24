/** The same animal names and silhouettes are used by the directory and scene labels. */
export const species: Record<string, string> = {
  futwar: 'Whale shark', game: 'Hammerhead shark', spotify: 'Sea turtle', rag: 'Manatee',
  gas: 'Manta ray', kaggle: 'Jellyfish', ds310project2: 'Sailfish', lineup: 'Ocean sunfish',
  shotmake: 'Bluefin tuna', purchase: 'Squid', allstar: 'Mahi-mahi', letterboxd: 'Octopus',
  skillissue: 'Lionfish', moneyball: 'Butterflyfish', archetypes: 'Cowfish',
  singapore: 'Napoleon wrasse', nbawins: 'Triggerfish', macropad: 'Clownfish', engineering: 'Sardine school',
  aisafety: 'Pufferfish', kotc: 'King crab', goldgamer: 'Golden seahorse',
};

/** Restrained skin colours, independent of each project's chart accent. */
export const speciesColors: Record<string, string> = {
  futwar: '#8cbdce', game: '#a3c1c6', spotify: '#b3c79a', rag: '#abb7b5',
  gas: '#9fb9cf', kaggle: '#c7b9db', ds310project2: '#84b5cd', lineup: '#c0d3d8',
  shotmake: '#91b4cc', purchase: '#c7a697', allstar: '#b8c97e', letterboxd: '#cdaea6',
  skillissue: '#d2b29d', moneyball: '#d9cd83', archetypes: '#b3c898',
  singapore: '#79bfb9', nbawins: '#afc3b6', macropad: '#e5ad78', engineering: '#bacfd3',
  aisafety: '#cdbf98', kotc: '#d9917a', goldgamer: '#dcb46a',
};

const fish = 'M8 25Q21 7 43 21L56 12 51 25 56 38 43 29Q21 44 8 25Z';
const outlines: Record<string, string> = {
  futwar: 'M4 25Q13 15 35 20L39 10 44 20 51 23 60 12 56 25 60 38 50 29 43 30 33 39 35 30Q14 34 4 25Z',
  game: 'M8 13L16 13 18 20Q34 18 43 23L59 12 52 25 59 40 43 29 31 31 19 36 23 29 18 28 16 37 8 37 11 25Z',
  gas: 'M7 12Q18 19 29 17L33 20 37 17Q48 19 59 12L49 35 35 29 33 48 30 29 17 35Z',
  spotify: 'M19 17Q29 10 42 19L51 15 57 20 53 26 46 25 46 36 38 31 25 34 14 42 11 37 18 29 10 23Z',
  rag: 'M7 23Q6 11 25 13 41 13 47 24L59 20Q63 27 57 32L45 29Q34 39 21 33L17 42 12 38 13 30Q5 30 7 23Z',
  kaggle: 'M14 25Q14 5 32 5 50 5 50 25L43 29 41 26 39 45 35 39 36 28 29 28 28 46 24 41 25 27 21 30Z',
  ds310project2: 'M3 25L20 22 29 5 40 10 44 23 51 25 61 13 56 27 61 39 48 29 29 31 20 27Z',
  lineup: 'M10 27Q12 9 33 12L39 1 43 17 48 21 47 31 41 36 36 49 30 37Q13 41 10 27Z',
  shotmake: 'M4 26Q12 15 27 16L31 10 36 18 45 23 51 24 61 11 56 26 61 41 51 28 44 29 35 34 31 41 27 33Q11 35 4 26Z',
  allstar: 'M7 29L7 18Q22 7 37 14L45 22 52 24 61 17 57 27 61 36 51 30 38 33 23 35 12 33Z',
  purchase: 'M28 6L41 12 45 24 39 27 44 36 55 40 58 36 58 43 48 45 36 32 38 44 33 49 30 44 31 30 25 43 20 46 16 42 22 38 27 27 21 24Z',
  letterboxd: 'M32 3Q45 3 45 16Q45 24 40 28L45 34Q50 40 57 37Q55 45 46 42L39 34 39 45Q39 50 35 49L33 37 31 37 29 49Q25 50 25 45L25 34 18 42Q9 45 7 37Q14 40 19 34L24 28Q19 24 19 16Q19 3 32 3Z',
  skillissue: 'M9 26L16 17 20 4 25 14 31 2 35 15 42 6 43 21 56 17 53 27 58 36 42 32 35 44 31 33 20 42 21 31Z',
  moneyball: 'M7 27L18 23Q21 5 35 8 47 12 43 24L56 17 54 35 43 29Q35 47 22 39L17 30Z',
  archetypes: 'M10 16L19 17 25 10 24 19 40 19 45 25 56 19 55 34 43 30 18 34 9 29 4 22 10 23Z',
  singapore: 'M6 25Q11 12 20 13L23 7 33 11 41 20 48 23 58 17 57 34 45 31Q25 43 13 32L6 31Z',
  nbawins: 'M8 26L22 10 37 10 45 22 57 15 54 27 58 38 43 31 25 40Z',
  macropad: 'M8 25Q12 15 23 14L29 7 36 15 44 21 55 16 57 34 44 29 35 35 28 40 23 33Q12 34 8 25Z',
  aisafety: 'M9 26Q9 11 27 10Q41 10 46 20L57 14 54 26 57 38 46 32Q41 42 27 42Q9 41 9 26ZM24 10L26 5 29 10ZM33 10L36 6 37 11ZM18 13L18 8 22 11ZM24 42L26 47 29 42ZM33 42L36 46 37 41Z',
  kotc: 'M22 28Q22 19 32 19Q42 19 42 28Q42 37 32 37Q22 37 22 28ZM23 25L12 18L5 25L7 26L12 21L23 28ZM22 29L10 28L4 35L6 36L11 31L22 32ZM23 33L13 37L9 45L11 45L15 40L24 36ZM27 21L23 13L18 9L20 6L26 9L25 13L29 20ZM41 25L52 18L59 25L57 26L52 21L41 28ZM42 29L54 28L60 35L58 36L53 31L42 32ZM41 33L51 37L55 45L53 45L49 40L40 36ZM37 21L41 13L46 9L44 6L38 9L39 13L35 20Z',
  goldgamer: 'M27 5L29 2 31 4Q35 4 37 8L47 10Q49 11 47 12.5L37 13Q35 15 33 16Q39 21 37 29Q35 35 32 38Q30 42 31 45Q33 48 36 46.5Q38 44.5 36 43Q34.5 42.5 34 44Q33 41.5 35.5 40.5Q39.5 40.5 39 44.5Q38 49 33 49Q28.5 48 28.5 43Q29 38 28 36Q24 35 22.5 32Q22 29.5 25 29Q25 24 26 20Q26.5 17 28 15Q25 12 25.5 9Q26 6 27 5Z',
  engineering: 'M4 15L13 9 25 14 30 8 29 20 23 17 12 21ZM25 29L35 23 47 28 53 21 52 35 46 31 35 36ZM4 38L13 33 25 38 29 32 29 45 24 42 13 46Z',
};

export function animalIcon(id: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 52');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', outlines[id] ?? fish);
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}
