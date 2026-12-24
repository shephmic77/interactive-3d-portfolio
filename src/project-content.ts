
import realmPlanner from './assets/realm-planner.webp';
import realmGawain from './assets/realm-gawain-idle.webp';
import realmGawainCombat from './assets/realm-gawain-combat.webp';
import realmGawainAbility from './assets/realm-gawain-ability.webp';
import aiSafetyCoverage from './assets/aisafety-coverage-heatmap.webp';
import aiSafetyBreadth from './assets/aisafety-breadth-trends.webp';
import kotcAttack from './assets/kotc-three-attack.jpg';
import kotcDunk from './assets/kotc-three-dunk.jpg';
import kotcSheet from './assets/kotc-chimp-animation-sheet.jpg';

export type Category = 'Data Science & ML' | 'Software & AI' | 'Hardware' | 'Engineering';
export type Project = {
  id: string;
  name: string;
  category: Category;
  description: string;
  tools: string[];
  link?: string;
  status?: string;
  color: string;
};



export type Chart=
  |{kind:'gallery';title:string;images:{src:string;alt:string;caption:string}[];note:string}
  |{kind:'image';title:string;src:string;alt:string;note:string}
  |{kind:'board';title:string;pieces:{row:number;col:number;label:string;side:'ally'|'enemy'}[];note:string}
  |{kind:'bars';title:string;items:{label:string;value:number;text:string}[];max:number;note?:string}
  |{kind:'prob';title:string;groups:{heading:string;items:{label:string;value:number}[]}[];note?:string}
  |{kind:'gauge';title:string;value:number;max:number;text:string;label:string;sub:string}
  |{kind:'stack';title:string;segments:{label:string;value:number}[];chips:{label:string;value:string}[];note?:string}
  |{kind:'steps';title:string;steps:string[];note?:string}
  |{kind:'matrix';title:string;rows:string[];cols:string[];note?:string}
  |{kind:'keys';title:string;knob:string;keys:string[];note?:string}
  |{kind:'shelf';title:string;items:string[];note?:string}
  |{kind:'contrast';title:string;from:{heading:string;items:string[]};to:{heading:string;items:string[]};note?:string}
  |{kind:'cards';title:string;items:{title:string;text:string}[];note?:string}
  |{kind:'chat';title:string;items:string[];note?:string};
export type Fact={label:string;value:string};
export type Step={title:string;text:string};
export type Term={term:string;text:string};
export type FileNote={path:string;text:string};

export type ProjectDetails={
  kicker?:string;                       
  tagline:string;
  overview:string[];                    
  question?:string;
  data:string[];
  stats?:Fact[];
  tools?:string[];                      
  method?:Step[];
  details?:Term[];
  chart:Chart;                          
  extra?:Chart;                         
  findings:string[];
  limits?:string[];
  learned?:string[];
  next?:string[];
  files?:FileNote[];
  credit?:string;
  repoNote?:string;                     
  titles?:Partial<Record<'overview'|'method'|'results'|'limits',string>>;
  tabs?:Partial<Record<'overview'|'method'|'results'|'limits',string>>;
  graphics?:Partial<Record<'overview'|'method'|'results',Chart[]>>;
  labels?:Partial<Record<'question'|'data'|'method'|'details'|'findings'|'limits'|'learned'|'next'|'files',string>>;
};

const git = 'https://github.com/shephmic77/';
export const projects: Project[] = [
  { id:'game', name:'For the Realm', category:'Software & AI', description:'A medieval fantasy roguelike autobattler. Recruit heroes, combine house synergies and equipment, and test your team through a run toward the Green Chapel.', tools:['Godot 4.7','GDScript','Python','JSON'], link:git+'For-The-Realm', status:'Playable prototype · In development', color:'#98c8de' },
  { id:'shotmake', name:'NBA Shot Make Probability Model', category:'Data Science & ML', description:'Predicts NBA shot make probability and measures how much players score above expectation from the field.', tools:['Python','Gradient boosting','NBA shot logs'], link:git+'nba-shot-make-model', color:'#a7c9f1' },
  { id:'futwar', name:'FutWAR', category:'Data Science & ML', description:'Football Wins Above Replacement: a soccer value metric for player valuation, league strength and tactical analysis, with a public player-explorer prototype.', tools:['Python','Sports analytics','Statistical modeling'], link:git+'FutWAR', status:'In progress', color:'#eb7d56' },
  { id:'lineup', name:'Lineup Impact Explorer', category:'Software & AI', description:'An interactive dashboard for comparing how NBA player combinations score, defend, and rebound.', tools:['Django REST Framework','PostgreSQL','Angular'], link:git+'nba-lineup-explorer', color:'#c0dfed' },
  { id:'allstar', name:'NBA All-Star Prediction', category:'Data Science & ML', description:'Explores NBA All-Star prediction, potential snubs, model disagreements and the limits of box-score statistics.', tools:['Python','Machine learning','Basketball'], link:git+'nba-all-star-prediction', color:'#b8c7f9' },
  { id:'moneyball', name:'NBA Moneyball', category:'Data Science & ML', description:'Uses machine learning to compare player production with salary, find underpaid and overpaid players, and look for market inefficiencies.', tools:['Python','Regression','Basketball'], link:git+'nba-moneyball', color:'#ffcf7d' },
  { id:'archetypes', name:'NBA Player Archetypes', category:'Data Science & ML', description:'Uses K-Means clustering to move from the five traditional positions to data-driven player archetypes.', tools:['Python','Clustering','Basketball'], link:git+'nba-player-archetypes', color:'#8dd9d1' },
  { id:'purchase', name:'Online Purchase Prediction', category:'Data Science & ML', description:'STAT 380 final project: predicting online purchase intention and finding shopper segments with logistic regression, KNN and K-means in R.', tools:['R','Classification','Clustering'], link:git+'online-purchase-prediction', color:'#b0a5ff' },
  { id:'letterboxd', name:'Letterboxd Analyzer', category:'Data Science & ML', description:'An interactive Streamlit app for analyzing Letterboxd viewing habits, ratings and movie taste.', tools:['Python','Data analysis','Movies'], link:git+'letterboxd-analyzer', color:'#ff9cab' },
  { id:'kaggle', name:'DS 310 Kaggle Regression', category:'Data Science & ML', description:'Regression for a Penn State Kaggle competition with feature engineering, weighted ridge regression and model ensembles. Ranked 1st on the private leaderboard.', tools:['Python','Ensemble methods','Regression'], link:git+'DS-310-Project-1', color:'#a8e2a8' },
  { id:'ds310project2', name:'DS 310 Stock Classification', category:'Data Science & ML', description:'Predicts whether a stock should be bought at the start of the year from financial data, using tree ensembles and the pretrained TabICL classifier. 3rd on the private leaderboard; public ROC AUC 0.73972.', tools:['Python','LightGBM','CatBoost','TabICL'], link:git+'DS-310-Project-2', status:'Kaggle · 3rd private', color:'#9fc6e8' },
  { id:'nbawins', name:'NBA Team Winning Factors', category:'Data Science & ML', description:'STAT 184 group project in R: do player age, three-point attempt rate and pace factor explain how many regular-season games NBA teams win?', tools:['R','Data wrangling','Basketball'], link:git+'nba-team-winning-factors', status:'Group project', color:'#e9b3e0' },
  { id:'singapore', name:'Singapore Development Model', category:'Data Science & ML', description:'SODA 308 research project in R comparing Singapore’s development model with ten other economies on state intervention, economic performance, living standards and social outcomes.', tools:['R','Panel regression','Public data'], link:git+'singapore-development-model', status:'Research in progress', color:'#ef6f6c' },
  { id:'rag', name:'Basketball RAG Assistant', category:'Software & AI', description:'An end-to-end basketball RAG application using FastAPI, PostgreSQL/pgvector, Ollama and Docker.', tools:['Python','FastAPI','PostgreSQL','Docker'], link:git+'basketball-rag-assistant', color:'#80daef' },
  { id:'gas', name:'Geospatial Agentic Services', category:'Software & AI', description:'Contributions to NOAA flood alerts and travel hazard assessment agents for geospatial workflows.', tools:['Python','Agents','Geospatial data'], link:git+'GIBD-GAS-Contributions', color:'#99f2d5' },
  { id:'spotify', name:'Spotify Playlist Curator', category:'Software & AI', description:'A personal Python app that rebuilds a messy Spotify playlist collection from the music you already have, with transparent rule-based scoring and approval before anything is written.', tools:['Python','Spotify Web API','SQLite','Streamlit'], link:git+'spotify-playlist-curator', status:'Release 1.0.0', color:'#c4de7c' },
  { id:'skillissue', name:'Skill Issue', category:'Software & AI', description:'HackPSU Fall 2026 team project: a 2v2 split-screen shooter where two phones control one shared character, one to move and one to aim. I built the shared character, combat systems, main map and noir art direction.', tools:['Godot 4.7','GDScript','Expo / React Native','Next.js'], link:git+'SkillIssue', status:'Hackathon · team of five', color:'#d6d9e0' },
  { id:'macropad', name:'Pluto12 Macropad', category:'Hardware', description:'Custom QMK firmware and Windows shortcuts for the Penn State IEEE Pluto12 macropad: 11 buttons, a volume knob, media controls and app launchers.', tools:['Firmware','Hardware','Customization'], link:git+'pluto12-macropad', color:'#ffbd86' },
  { id:'engineering', name:'Engineering Portfolio', category:'Engineering', description:'A collection of earlier CAD and mechanical-design work, including a Formula SAE nose cone, bearing, carabiner, Zen Garden table, and 3D-printed mechanisms.', tools:['CAD','SolidWorks','Fusion 360','3D printing'], status:'Collection', color:'#d9c2a4' },
  { id:'aisafety', name:'AI Safety Transparency', category:'Data Science & ML', description:'DS 320 team project: combines frontier AI labs’ safety reports with the MIT AI Risk Repository, Epoch AI model data and independent evaluations to compare which risks each company reports, with a searchable demo website.', tools:['Python','NLP','Embeddings','GitHub Pages'], link:git+'AI-Safety-Transparency', status:'Team project · DS 320', color:'#9fd3c7' },
  { id:'kotc', name:'King of the Court', category:'Software & AI', description:'An original basketball roguelike with anthropomorphic animal athletes, built in Godot. The current prototype is a 3v3 half-court chimp scrimmage played to 11.', tools:['Godot 4.7','GDScript','Blender'], link:git+'King-Of-The-Court', status:'Early prototype · In development', color:'#e8955a' },
  { id:'goldgamer', name:'Golden Gamer', category:'Software & AI', description:'A local Python and SQLite app with a Chrome extension that tracks progress toward a Gold rank in MapTap, Krillion and PokéChess, comparing results only against real benchmark data.', tools:['Python 3.13','SQLite','JavaScript','Chrome extension'], link:git+'Golden-Gamer', status:'Working release', color:'#eab98f' },
];

export const engineeringWorks = [
  'Project TARMO · RC car chassis',
  'Formula SAE nose cone',
  'Ball bearing CAD model',
  '3D-printed carabiner',
  'Zen Garden table',
  'Functional geared clock',
  'Tolerance-testing mechanism',
  'Multi-material 3D-printing experiments',
];

/** Book pages, keyed by project id. Wording is condensed from each repository's README; numbers are quoted exactly. */
export const projectDetails: Record<string, ProjectDetails> = {
  game: {
    kicker:'Game development · Playable prototype',
    tagline:'Recruit rival houses. Build a team. Face the Green Chapel.',
    overview:[
      'For the Realm is a medieval fantasy roguelike autobattler built in Godot. You recruit heroes from rival houses, arrange them on a board, and combine their traits, equipment, and abilities into a team that can survive a run.',
      'The battles play out automatically. Your decisions happen around them. Spend gold on a stronger board now, reroll for another copy of a key hero, buy experience, or save for later. Positioning and equipment change what your team can do once the fight starts.',
      'The project also includes tools for developing the game. A Python simulator tests rules and balance in batches. A separate Godot Chapel Planner lets you edit encounter teams and watch them fight saved player boards.',
      'Development is ongoing. The current repository contains the playable prototype, shared content data, simulation scripts, art, tests, and design notes.',
      'The game has reached a playable prototype stage. Current development notes focus on making established teams face meaningful decisions later in a run, while keeping the Green Chapel as the harder final challenge.',
    ],
    question:'How can recruitment, house synergies, equipment, and positioning create interesting decisions before an automatic battle?',
    data:[
      'The playable Godot prototype supports recruitment, a bench, drag-and-drop placement, item crafting, synergies, and live battles with speed controls.',
      'The current handoff describes six playable houses. Shared JSON files define units, traits, equipment, and encounters.',
      'The Chapel Planner has five saved encounter drafts, tested against two saved player runs and alternative formations.',
    ],
    stats:[{label:'Engine',value:'Godot 4.7'},{label:'Playable houses',value:'6'},{label:'Chapel drafts',value:'5'},{label:'Status',value:'In development'}],
    tools:['Godot 4.7','GDScript','Python 3.10+','Shared JSON content','Seeded simulations'],
    labels:{question:'Design goal',data:'What is in the project',method:'Building and testing',details:'How the systems connect',findings:'Current prototype',limits:'Still in development',files:'Explore the repository'},
    tabs:{results:'Gameplay & progress'},
    graphics:{
      overview:[
        {kind:'gallery',title:'Current character art · Gawain',images:[
          {src:realmGawain,alt:'Gawain in a moss-green cloak and banded armor, standing with a hand axe and a wooden kite shield.',caption:'Idle'},
          {src:realmGawainCombat,alt:'Gawain crouched in a combat stance, raising his wooden kite shield.',caption:'Combat stance'},
          {src:realmGawainAbility,alt:'Gawain swinging his axe in a wide golden arc.',caption:'Ability'},
        ],note:'Frames from Gawain’s current in-game sprite sheets.'},
        {kind:'cards',title:'Your choices between battles',items:[
        {title:'Recruit',text:'Buy a hero from the shop, keep them on the bench, or put them straight onto the board.'},
        {title:'Build',text:'Look for heroes whose house and class traits work together. Give equipment to the units that can use it.'},
        {title:'Spend or save',text:'Balance a stronger team now against rerolls, experience, and gold for later decisions.'},
      ]}],
      method:[{kind:'steps',title:'The development loop',steps:[
        'Edit heroes, traits, items, or encounters in JSON',
        'Check rules and balance with simulations',
        'Play and inspect the battle in Godot',
        'Record the board, seed, and outcome',
        'Change one variable and replay',
      ],note:'The main game and Python prototype use shared content. The standalone Chapel Planner keeps its own drafts.'}],
      results:[
        {kind:'image',title:'Green Chapel Tactics Table',src:realmPlanner,alt:'Godot Chapel Planner with an eight by eight battle board, matchup controls on the left, and a unit editor on the right.',note:'Planner preview from the project. The upper board edits the Chapel team and the lower board holds a saved opponent. This image shows an earlier draft; the benchmark figures describe the later recorded rerun.'},
        {kind:'cards',title:'Current progress · December 4, 2026',items:[
          {title:'Playable now',text:'Recruitment, a bench, placement, crafting, synergies, and automatic battles are available in the Godot prototype.'},
          {title:'Testing tools in place',text:'The Chapel Planner can edit teams, replay fights, and run batches against saved opponents. The Python simulator supports rule and balance analysis.'},
          {title:'Encounters under refinement',text:'Five Chapel drafts have recorded matchup tests. Formation changes are being used to examine difficulty and counterplay.'},
          {title:'Next development priorities',text:'Broader playtests, clearer shop and bench layouts, better explanations after fights, and review of support and item interactions remain open in the current handoff.'},
        ]},
        {kind:'board',title:'Planning on an 8 × 8 board',pieces:[
          {row:1,col:3,label:'Opponent',side:'enemy'},
          {row:2,col:2,label:'Opponent',side:'enemy'},
          {row:4,col:2,label:'Frontline',side:'ally'},
          {row:4,col:4,label:'Frontline',side:'ally'},
          {row:6,col:3,label:'Support',side:'ally'},
          {row:7,col:5,label:'Ranged',side:'ally'},
        ],note:'Illustrative formation. Your units start in the bottom four rows. Move or swap them before a fight to change who meets the opponent first.'},
        {kind:'steps',title:'Turning a component into a build decision',steps:[
          'Inspect a component and its possible combinations',
          'Drag it onto another component',
          'Read the crafting preview',
          'Equip the completed item on a hero',
        ],note:'This illustrates the crafting controls. The effect depends on the actual item and hero you choose.'},
      ],
    },
    method:[
      {title:'Define the content',text:'Units, traits, items, and encounters are stored in JSON. The main Godot game and Python prototype read shared content data so balance values can be edited together.'},
      {title:'Build the playable loop',text:'Buy heroes from the shop, place them from the bench, combine items, inspect active synergies, and start the fight. Hover information explains units, shop cards, and equipment.'},
      {title:'Simulate the rules',text:'The Python prototype runs combat and full-run simulations. Separate random streams cover shops, events, enemies, and combat so recorded seeds help reproduce a situation.'},
      {title:'Draft Chapel encounters',text:'The separate Godot planner lets you move units, change stars and equipment, watch a matchup, and test each draft against two saved opponents.'},
      {title:'Tune one decision at a time',text:'The handoff records seeds, boards, results, and alternatives. Its tuning process changes one variable, replays the fight, and decides whether to keep or revise the change.'},
    ],
    details:[
      {term:'Team building',text:'House and class traits reward combinations of heroes. Equipment and board placement give the same roster different ways to approach a fight.'},
      {term:'Items and upgrades',text:'Drag components together to craft equipment. Matching copies can upgrade a hero, while gold spent on experience changes the team-building options available during a run.'},
      {term:'A visible battle',text:'Fights run on an 8×8 board. The prototype exposes unit information, synergy tiers, status effects, and a combat log so the player can inspect what happened.'},
      {term:'Planner drafts',text:'The Chapel Planner saves its own drafted teams. Moving a successful draft into the playable game is a separate development step.'},
      {term:'Two simulation implementations',text:'Python and Godot estimates can differ. The Chapel results shown here come from the recorded Godot planner benchmark.'},
      {term:'Reading a synergy',text:'The synergy panel shows the effect at each tier, the currently active tier, and which units have that trait. It highlights heroes on the board and bench so you can see what a recruit would add.'},
      {term:'Reading the next fight',text:'The planning interface includes the upcoming encounter, board, shop, bench, equipment tray, and unit information. These are the tools for deciding whether to change the team before committing to battle.'},
      {term:'Watching and reviewing',text:'Battle speed can cycle through 1×, 2×, and 4×. The combat log and status indicators help explain who acted and which effects were active.'},
    ],
    chart:{kind:'steps',title:'From recruitment to the next battle',steps:[
      'Recruit heroes and manage gold',
      'Arrange the board and bench',
      'Choose equipment and activate synergies',
      'Watch the automatic battle',
      'Review the outcome and adapt the team',
    ],note:'To play, import game/godot/project.godot in Godot 4.7 and press F5. Keep the full repository folder together.'},
    extra:{kind:'bars',title:'Recorded Chapel draft win rates',max:100,items:[
      {label:'Against original formations',value:77.5,text:'310 / 400 · 77.5%'},
      {label:'Against counter formations',value:64,text:'256 / 400 · 64%'},
    ],note:'December 4, 2026 handoff. Five Chapel drafts, two saved player runs, and 40 fights per opponent per formation. These are Chapel wins in individual fights. They do not estimate the chance of clearing a whole run.'},
    findings:[
      'The repository brings the playable game, content data, analysis scripts, and design history together. Its prototype supports the planning and battle loop while development continues.',
      'The five Chapel drafts use eight 3-star units and 12 completed items each. The recorded tuning uses equipment, synergies, and positioning to create difficulty.',
      'Changing the saved opponents to counter formations reduced the Chapel drafts’ overall win rate from 77.5% to 64%. That result shows how much the formation can matter in these particular matchups.',
      'Each Chapel fight emphasizes a different team idea. The current drafts explore control and damage windows for Vossmere, inventions for Calmbrook, durable bruisers for Ursell, class coverage for Elkwood, and sustained healing for Leonhart.',
      'The latest handoff calls out a balance concern from playtesting. An opening can feel risky when spending greedily, but an established board can become too comfortable later in the campaign. More varied player boards and clearer scouting are part of the next testing work.',
    ],
    limits:[
      'This is a work-in-progress prototype. Balance, presentation, and parts of the campaign are still being developed.',
      'Two winning player runs are a narrow benchmark. More board styles and human playtests are needed to judge how the encounters feel across different runs.',
      'The Chapel Planner is a separate sandbox. Its results and saved teams should be checked against the main game before being applied there.',
      'Some older prototype guides describe earlier roster and campaign versions. The current handoff records newer decisions and remaining questions.',
    ],
    next:[
      'Test a wider variety of player boards and track campaign clears separately from Chapel clears.',
      'Improve the readability of the shop, bench, upcoming threat, and post-fight explanation.',
      'Review support abilities and item interactions across the Godot and Python implementations.',
    ],
    learned:[
      'A strong team can win for several reasons at once. Replaying a saved board while changing one formation or item helps isolate which decision affected the matchup.',
      'A balance number needs context. The opponent, equipment, stars, positions, and seed batch all matter when comparing results.',
    ],
    files:[
      {path:'game/godot/project.godot',text:'Import this project into Godot 4.7 to play the current prototype.'},
      {path:'game/data/',text:'Shared units, traits, items, encounter definitions, and tuning values.'},
      {path:'game/autobattler/ · game/scripts/',text:'Python simulation and scripts for combat, run, and equipment analysis.'},
      {path:'chapel-planner/',text:'Standalone Godot tool for editing Chapel teams and testing saved matchups.'},
      {path:'game/godot/tests/ · game/tests/',text:'Godot test scenes and Python rule checks included in the repository.'},
      {path:'docs/AutoBattler-Claude-Handoff.txt',text:'Recorded design decisions, Chapel benchmarks, and open development questions.'},
    ],
    repoNote:'The game remains in development. The GitHub repository currently requires access.',
  },
  futwar: {
    kicker:'Under construction · active research',
    tagline:'A soccer value metric inspired by baseball’s WAR.',
    overview:[
      'FutWAR is a research prototype that tries to estimate how much a soccer player contributes compared with a defensible replacement, in the spirit of WAR in baseball.',
      'League strength and tactical fit are deliberately kept as separate questions. The project is open about what is decided and what is not: no final formula, coefficients, replacement pool or expected-points conversion has been approved yet.',
    ],
    question:'How much does a player contribute compared with a defensible replacement, while keeping league strength and tactical fit as separate questions?',
    data:[
      'Men’s domestic football in Europe’s Big Five leagues, 2017–18 to 2024–25.',
      'An initial player-season source has been audited, match and standings references assembled, and metric coverage explored by position.',
      'Sources differ in definitions, coverage and reuse terms, so a data-source register tracks them.',
      'Raw source archives, credentials and local databases stay out of the repository. The player explorer and its cited source-derived material are public, with source links, image credits and limitations.',
    ],
    stats:[{label:'Seasons',value:'2017–2025'},{label:'Leagues',value:'Big Five'},{label:'Views',value:'6'},{label:'Status',value:'In progress'}],
    tools:['Python','PostgreSQL / SQL','Docker Compose','Notebooks'],
    method:[
      {title:'Per-90 contribution',text:'Estimate a player’s contribution per 90 minutes first, then across the playing time observed. An expected-points reading is sought only after validation.'},
      {title:'Choose a replacement',text:'Compare against three candidates: a same-position average across the five leagues, a selected league’s average, and a team-accessible option informed by historical resources and budgets.'},
      {title:'Two position views',text:'Each comparison runs position-locked and flexible-position: six views to compare, not six chosen formulas.'},
      {title:'Roles from evidence',text:'Positions and tactics are studied without inferring a played role from broad labels or formation alone.'},
      {title:'Test with event states',text:'Bounded event-state experiments check whether match context improves outcome prediction.'},
    ],
    details:[
      {term:'Secondary position',text:'Counts only with at least five appearances and at least 10% of a player’s appearances in that position.'},
      {term:'Goalkeepers',text:'Included, with role-appropriate measurement and a separate validation path.'},
      {term:'Event-state experiments',text:'They do not assign credit to individual actions or measure player value.'},
      {term:'COVID-era seasons',text:'In scope for inspection. Omitting them or adding context is undecided; they are not to be adjusted or excluded without discussion.'},
    ],
    titles:{results:'Where it stands'},
    chart:{kind:'matrix',title:'Three replacement baselines × two position views',rows:['Same-position average, five leagues','A selected league’s average','A team-accessible option'],cols:['Position-locked','Flexible position'],note:'Six views to compare, not six candidate formulas.'},
    findings:[
      'No final WAR formula, coefficients, replacement pool or expected-league-points conversion has been approved.',
      'Event-state experiments suggest event context can improve outcome prediction in limited samples. That does not establish action-to-player credit or player value.',
      'The data are not complete or fully harmonised across sources.',
      'StatsBomb has been dropped from consideration. Impect Open Data (Bundesliga 2023–24) is a possible later-season event sample, pending a review of its terms and a coverage and quality audit.',
      'Formula experiments are paused until the data foundation has been reviewed against its readiness gates.',
      'A public player-explorer prototype is live at futwar.vercel.app. It is a research prototype, not a finished WAR product.',
    ],
    limits:[
      'Source definitions, coverage and terms vary.',
      'Event-state results come from limited samples.',
      'Earlier proposals in the linked documents remain proposals unless marked as an owner decision.',
      'The possible Impect event sample still needs a terms review and a coverage and quality audit.',
    ],
    labels:{next:'Open research questions'},
    next:['Team-budget feasibility','League adjustment','Cross-position comparability','Player credit','Uncertainty'],
    files:[
      {path:'docs/',text:'research plan, provenance, decisions and methods'},
      {path:'data/',text:'source manifests, aliases and reviewed metadata'},
      {path:'notebooks/ · scripts/',text:'exploratory notebooks, audits and experiments'},
      {path:'sql/',text:'PostgreSQL schema and analysis queries'},
      {path:'profile/ · reports/ · tests/',text:'player-explorer prototype, reviewed findings, automated checks'},
    ],
  },

  allstar: {
    kicker:'Five development versions · final analysis',
    tagline:'Can basic stats predict the All-Star team, and what do the misses reveal?',
    overview:[
      'A personal project asking whether conventional NBA box-score statistics can predict who becomes an All-Star, flag possible snubs and show where box scores run out.',
      'It was inspired by Michael Lewis’s article on Shane Battier, “The No-Stats All-Star”: defensive positioning, communication, off-ball movement and screening matter, yet barely show up in the numbers.',
    ],
    question:'Can basic NBA player statistics predict who becomes an All-Star, and what do the disagreements between the model and the real selections say about the statistics?',
    data:[
      'Started with the 2023 season, then expanded to player-seasons from 2015 to 2025: about 3,800 observations.',
      'Points, assists, rebounds, steals, blocks, minutes, shooting percentages and All-Star status.',
      'Later experiments added True Shooting Percentage and team wins.',
    ],
    stats:[{label:'Seasons',value:'2015–2025'},{label:'Rows',value:'≈ 3,800'},{label:'Versions',value:'5'},{label:'Models',value:'Forest + logistic'}],
    tools:['Python','Random Forest','Logistic regression','Jupyter'],
    method:[
      {title:'Prototype',text:'Version 1 is a single-season prototype.'},
      {title:'Scale up',text:'Version 2 is a multi-season Random Forest on 2015–2025.'},
      {title:'Make it visible',text:'Versions 3 and 4 add All-Star visuals, then a custom player score and probability visuals.'},
      {title:'Study the probabilities',text:'Later versions focus on the probability given to each player, which separates a near miss from a player the model strongly favoured.'},
      {title:'Add context',text:'Version 5 adds True Shooting Percentage and team wins.'},
    ],
    details:[
      {term:'Probability, not verdict',text:'A probability shows how closely a player-season matches patterns learned from past All-Stars. It does not say who deserved selection.'},
      {term:'The Steve Nash test',text:'Nash’s two MVPs made him a benchmark. Tuning the model toward assists, efficiency and winning to fit him was recognised as steering it toward an expected answer: a benchmark can turn into a target.'},
      {term:'Era effects',text:'Pace, scoring, three-point shooting and roles change what an All-Star profile looks like. Using 2015–2025 helped but did not solve it.'},
    ],
    titles:{results:'The disagreements'},
    chart:{kind:'prob',title:'Model probability of selection, ten player-seasons',groups:[
      {heading:'Not selected',items:[{label:'Westbrook 2021',value:98.8},{label:'Sabonis 2024',value:94.0},{label:'A. Davis 2023',value:90.8},{label:'Harden 2023',value:85.4},{label:'T. Young 2023',value:85.1},{label:'J. Butler 2023',value:48.8}]},
      {heading:'Selected',items:[{label:'Wiggins 2022',value:2.4},{label:'D. Green 2022',value:3.6},{label:'Horford 2018',value:5.5},{label:'Conley 2021',value:5.8}]},
    ],note:'Saved results listed in the repository README.'},
    findings:[
      'High-probability non-All-Stars such as Westbrook, Sabonis, Harden and Young produced large measurable totals, which the model rewards strongly. The selection process includes factors it cannot see.',
      'Low-probability All-Stars such as Green, Horford and Conley offered value that scoring and rebounding totals do not capture. A low probability may reflect a data limitation, not a player limitation.',
      'The README leads with these disagreements rather than a headline accuracy.',
      'The main lesson: the variables available to a model decide what it can recognise, and a disagreement can be more informative than a correct prediction.',
    ],
    limits:[
      'Relies heavily on season-level conventional statistics.',
      'The All-Star label also depends on voting, conference competition, roster construction, injuries, team context, narrative and timing.',
      'The final experiment hit data-merging and missing-value problems that shrank the usable sample, so it stays in the development history instead of being treated as the final reliable model.',
      'Not an objective ranking of who deserved selection.',
    ],
    next:[
      'Add player tracking, shot location, spatial and defensive tracking, lineup and possession data.',
      'Add era-adjusted statistics and more advanced efficiency and impact metrics.',
      'Separate two questions: who will be selected, and who provides All-Star-level value.',
    ],
    files:[
      {path:'final-analysis/',text:'the analysis notebook and cleaned 2015–2025 data'},
      {path:'development/',text:'version 1 to 5 notebooks'},
      {path:'data/',text:'cleaned 2023 and 2015–2025 data, team stats'},
      {path:'portfolio/',text:'project case study (PDF)'},
    ],
  },

  moneyball: {
    kicker:'V1 regression → final reconstruction',
    tagline:'Can production predict salary, and do the gaps point to bargains?',
    overview:[
      'A personal analytics project inspired by the Moneyball idea of finding value the market may underprice. It asks whether a player’s production can be translated into an estimated salary.',
      'The interesting part is the gap: how far a player’s actual salary sits from what similar production predicts.',
    ],
    question:'Can NBA player production be translated into an estimated market salary, and can the gap between predicted and actual salary reveal potential bargains?',
    data:[
      '2023–24 basic statistics and 2023–24 advanced statistics, as two CSV files.',
      '2023–24 salary data, retrieved by the final script.',
      'Twelve model features: PTS, AST, TRB, STL, BLK, MP, TS%, BPM, VORP, WS, WS/48 and Age.',
    ],
    stats:[{label:'RMSE (V1)',value:'≈ $6.63M'},{label:'R² (V1)',value:'≈ 0.588'},{label:'Season',value:'2023–24'},{label:'Features',value:'12'}],
    tools:['Python','Linear regression','pandas','Jupyter'],
    method:[
      {title:'V1: salary regression',text:'Combine basic and advanced stats, merge in salaries, train a multiple linear regression, then rank players by potential under- and over-payment.'},
      {title:'V2: value score',text:'A side experiment built on VORP per $1 million of salary, also testing contract information and physical attributes. Useful as a second way to think about efficiency, but it did not replace the regression.'},
      {title:'Final reconstruction',text:'Combines both paths: traded-player duplicates removed, one profile per player, and names normalised before matching salaries.'},
      {title:'Evaluate',text:'Test on a held-out set, then retrain on the full matched dataset.'},
      {title:'Read the gap',text:'Predicted minus actual salary, with VORP per $1M as a second lens. The script exports four valuation tables.'},
    ],
    details:[
      {term:'RMSE',text:'Root mean squared error: a typical miss, in dollars. V1 is about $6.63 million.'},
      {term:'R²',text:'The share of salary variation the model explains. V1 is about 0.588.'},
      {term:'VORP',text:'Value over replacement player, used here per $1 million of salary.'},
      {term:'The gap',text:'Predicted minus actual salary: how unusual a salary looks next to similar production.'},
    ],
    titles:{results:'The fit'},
    chart:{kind:'gauge',title:'How well the V1 salary model fits',value:0.588,max:1,text:'0.588',label:'R²',sub:'RMSE ≈ $6.63 million'},
    extra:{kind:'contrast',title:'What goes in, what comes out',from:{heading:'Twelve inputs',items:['PTS','AST','TRB','STL','BLK','MP','TS%','BPM','VORP','WS','WS/48','Age']},to:{heading:'Outputs',items:['Predicted salary','Gap vs actual','VORP per $1M']},note:'Final-model features as listed in the README.'},
    findings:[
      'V1 regression: RMSE about $6.63 million and R² about 0.588.',
      'The strongest model-identified bargains in V1 were Tyrese Maxey, Desmond Bane, Tyrese Haliburton, Cam Thomas, Alperen Sengun and Eric Gordon. These are model outputs, not evidence that the contracts were mispriced.',
      'The final reconstruction’s saved outputs sit in the final/ folder; the README does not restate its metrics.',
    ],
    limits:[
      'Salary is not determined by production alone.',
      'Not captured: rookie-scale and maximum-contract rules, contract timing, age and projected development, injury history, positional scarcity, free-agent market conditions, team needs, reputation, negotiation leverage and playoff performance.',
      'Defensive and off-ball impact are not fully captured.',
      'Read a gap as “unusual versus similar production”, not true economic value.',
    ],
    labels:{learned:'What it taught'},
    learned:[
      'Acquiring and merging data, cleaning names and handling traded-player duplicates.',
      'Feature selection and regression evaluation with RMSE and R².',
      'Separating statistical prediction from real-world valuation.',
      'Building a reproducible workflow.',
    ],
    next:[
      'Multi-season salary models, with contract-year and contract-length features.',
      'Age curves, rookie and max-contract indicators, position and role information.',
      'Defensive impact, lineup, shot-location and tracking data.',
      'Nonlinear, regularised and tree-based models, compared with one another.',
    ],
    files:[
      {path:'data/',text:'the two 2023–24 CSV files'},
      {path:'development/',text:'v1 salary regression, v2 value-score experiment'},
      {path:'final/',text:'the final script, saved outputs, requirements'},
      {path:'portfolio/',text:'portfolio material'},
    ],
  },

  archetypes: {
    kicker:'Complete',
    tagline:'Do players fall into statistical archetypes beyond the five positions?',
    overview:[
      'Basketball positions are five labels. This project lets the statistics speak instead: group players by how they actually play and see which roles appear.',
      'It began as “Death of PF”, an idea about the changing role of the power forward, and widened into unsupervised clustering.',
    ],
    question:'Could players’ statistics reveal different types of players on their own, rather than the traditional positions?',
    data:[
      '2023–24 NBA regular-season player statistics (final version).',
      'Development history: 2024–25 data through nba_api was tried first, then a Kaggle 2023–24 dataset.',
      'Ten statistical features covering scoring, shooting, playmaking, rebounding, defense and playing time.',
    ],
    stats:[{label:'Clusters',value:'10'},{label:'Features',value:'10'},{label:'Season',value:'2023–24'},{label:'Status',value:'Complete'}],
    tools:['Python','pandas','NumPy','scikit-learn','Jupyter'],
    method:[
      {title:'Load and clean',text:'Load the 2023–24 player statistics and clean the records.'},
      {title:'Tidy the sample',text:'Handle players who appeared for several teams and remove extremely small samples.'},
      {title:'Select and standardise',text:'Ten features, standardised, because K-Means is distance-based and larger-scale features would otherwise dominate.'},
      {title:'Cluster',text:'K-Means with no target label: similar profiles group together.'},
      {title:'Read and name',text:'Examine each cluster’s centre and members, then give it a basketball name. The names are interpretation.'},
    ],
    details:[
      {term:'Why K-Means',text:'The goal was not to predict positions like Point Guard or Center, but to let similar profiles group and interpret them afterward.'},
      {term:'Why 10 clusters',text:'The final model uses 10. They give useful separation but are not the only possible solution; no selection metric is reported.'},
      {term:'Development vs final',text:'development/ keeps abandoned ideas and experiments. final/ is a cleaned reconstruction made for reproducibility.'},
    ],
    titles:{results:'The result'},
    chart:{kind:'contrast',title:'From five positions to ten clusters',from:{heading:'Traditional positions',items:['PG','SG','SF','PF','C']},to:{heading:'K-Means clusters',items:['1','2','3','4','5','6','7','8','9','10']},note:'Each cluster name is the author’s interpretation.'},
    findings:[
      'The final model uses 10 clusters.',
      'The main lesson: the data you have decides which roles a model can recognise.',
      'Defensive positioning, spacing and basketball IQ are hard to capture with box-score statistics.',
      'Cluster centres and each player’s archetype are saved as CSV files in final/.',
    ],
    limits:[
      'Changing the features can change the clusters.',
      'K-Means needs the number of clusters chosen in advance.',
      'Box-score statistics miss many contributions.',
      'Role profiles change over time (era effects).',
      'The archetype names are the author’s own; not every player fits one label perfectly.',
    ],
    next:[
      'Use multiple seasons and era-specific clustering.',
      'Add tracking, shot-location, defensive-matchup, play-type and lineup data.',
      'Ask the era question: what type of player would this statistical profile be in a different NBA era?',
    ],
    files:[
      {path:'data/',text:'project datasets'},
      {path:'development/',text:'v0 “Death of PF” and v1 clustering tests'},
      {path:'final/',text:'final script, archetype table, standardised cluster centres'},
      {path:'portfolio/',text:'case study and presentation material'},
    ],
  },

  purchase: {
    kicker:'STAT 380 final project',
    tagline:'Can browsing behaviour predict whether a session ends in a purchase?',
    overview:[
      'A Penn State STAT 380 project on online shopping behaviour. It uses supervised classification (will this session end in a purchase?) and unsupervised clustering (what kinds of session exist?).',
      'The two halves are kept apart: the purchase outcome is removed before the clustering, and only looked at once the segments are final.',
    ],
    question:'Can browsing behaviour predict whether a session ends in a purchase, and are there distinct behavioural groups among sessions when the outcome is ignored?',
    data:[
      'UCI Online Shoppers Purchasing Intention dataset, imported by the R Markdown file straight from the UCI Machine Learning Repository.',
      '12,330 sessions, 17 predictors and the outcome Revenue, which records whether a session ended in a purchase.',
      'About 15.5% of sessions ended in a purchase, an imbalance considered during evaluation.',
    ],
    stats:[{label:'Sessions',value:'12,330'},{label:'Test AUC',value:'0.91'},{label:'Threshold',value:'0.12'},{label:'Purchases',value:'≈ 15.5%'}],
    tools:['R','R Markdown','tidyverse','ggplot2','Logistic regression','KNN','K-means'],
    method:[
      {title:'Explore and check',text:'Exploratory analysis, visualisation, data-quality checks and preprocessing.'},
      {title:'Split',text:'Stratified training, validation and test sets, with a fixed random seed of 380.'},
      {title:'Compare models',text:'Logistic regression with a threshold chosen on the validation set, against K-nearest neighbours tuned with 10-fold cross-validation.'},
      {title:'Tune the threshold',text:'The final model is logistic regression with a 0.12 probability threshold, which favours catching buyers because purchases are the minority class.'},
      {title:'Segment',text:'K-means on the standardised quantitative predictors, with Revenue left out, ending with four segments.'},
    ],
    details:[
      {term:'Sensitivity',text:'The share of real purchases the model catches: 86.8%.'},
      {term:'Specificity',text:'The share of non-purchase sessions correctly left alone: 76.9%.'},
      {term:'Precision',text:'Of the sessions flagged as purchases, how many really were: 40.8%.'},
      {term:'AUC',text:'How well the model ranks buying sessions above others, from 0.5 (chance) to 1: here 0.91.'},
      {term:'Preprocessing',text:'Categorical variables are factors for logistic regression and one-hot encoded for KNN; numeric predictors for distance-based methods are standardised with training-data values.'},
    ],
    titles:{results:'The final model'},
    chart:{kind:'bars',title:'Final model on the held-out test set',max:100,items:[
      {label:'Accuracy',value:78.4,text:'78.4%'},{label:'Sensitivity',value:86.8,text:'86.8%'},{label:'Specificity',value:76.9,text:'76.9%'},
      {label:'Balanced accuracy',value:81.8,text:'81.8%'},{label:'Precision',value:40.8,text:'40.8%'},{label:'AUC (0–1 scale)',value:91,text:'0.91'},
    ]},
    extra:{kind:'cards',title:'Four shopper segments',items:[
      {title:'Quick-exit sessions',text:'High bounce and exit rates'},
      {title:'Special-day visitors',text:'Unusually high SpecialDay values'},
      {title:'Intensive product browsers',text:'High page counts and browsing durations'},
      {title:'Typical sessions',text:'The largest group, close to the overall average'},
    ]},
    findings:[
      'Browsing behaviour supports purchase prediction: test AUC 0.91.',
      'The 0.12 threshold favours catching buyers over precision. Sensitivity is high, but precision is only 40.8%.',
      'Sessions fall into four behavioural types, one of them the largest and closest to average.',
      'Purchase outcomes were examined only after the clusters were finalised. The groups describe sessions, not established customer types.',
    ],
    limits:[
      'Only about 15.5% of sessions end in a purchase and precision is 40.8%, so most sessions flagged as likely purchases do not convert.',
      'Segment sizes and purchase rates by segment (report Tables 15 and 17) come from a single k-means solution with k = 4; the report notes that k-means is sensitive to skew and outliers and has no uniquely correct k.',
      'The analysis notes flag a preprocessing issue in the KNN cross-validation.',
      'Package versions are not locked and the remote input is not pinned, and a session-level academic analysis does not show future or live performance.',
    ],
    files:[
      {path:'analysis/',text:'the reproducible R Markdown analysis'},
      {path:'assignment/',text:'the original project instructions'},
      {path:'report/',text:'the submitted report (PDF)'},
      {path:'scripts/ · docs/',text:'package setup, rendering, reproduction notes and verification'},
    ],
  },

  letterboxd: {
    kicker:'Streamlit app',
    tagline:'A Letterboxd export turned into a portrait of how you watch films.',
    overview:[
      'A personal data science project built on the author’s own Letterboxd history. Upload a standard Letterboxd ZIP export and the app cleans it, explores ratings and viewing habits, and fits a simple rating model.',
      'One design choice runs through it: watching and rating are separate. An unrated film still counts as watched, but is never read as zero stars.',
    ],
    question:'What does a personal Letterboxd history say about rating behaviour, taste and viewing patterns?',
    data:[
      'A standard Letterboxd ZIP export containing ratings.csv, diary.csv and watched.csv (when available).',
      'Ratings use Letterboxd’s 0.5 to 5 star scale.',
      'Unrated films stay in viewing counts, monthly activity and heatmaps, but are left out of average and median ratings, distributions, rating trends and model training.',
    ],
    tools:['Python','Streamlit','pandas','NumPy','Matplotlib','scikit-learn'],
    // data/v2 export in the repo: watched.csv 712 rows; diary.csv 250 entries, all rated, mean 3.20, median 3.5.
    stats:[{label:'Films watched',value:'712'},{label:'Diary entries',value:'250'},{label:'Mean rating',value:'3.20 / 5'},{label:'Median rating',value:'3.5 / 5'}],
    method:[
      {title:'Upload and clean',text:'The app cleans and combines the files from the export.'},
      {title:'Summarise',text:'Total films watched, diary entries, average rating and median rating.'},
      {title:'Explore',text:'Rating distribution, rolling average, monthly activity, release decades, a year-by-month heatmap, weekdays and movie age.'},
      {title:'Predict',text:'A Ridge regression is trained on rated films with a train/test split, with a predicted-vs-actual plot, a prediction table and model coefficients.'},
    ],
    details:[
      {term:'Model features',text:'Month watched, day of week, release year, movie age at viewing, and days since the previous film.'},
      {term:'Movie age',text:'Watch year minus release year, grouped into ranges and compared by average rating.'},
      {term:'Metrics',text:'Mean absolute error, root mean squared error and R² on the test split.'},
      {term:'Run it',text:'pip install -r requirements.txt, then python -m streamlit run app.py, and upload the ZIP.'},
    ],
    titles:{results:'The dashboard'},
    chart:{kind:'cards',title:'What the dashboard shows',items:[
      {title:'Viewing summary',text:'Films, diary entries, average and median'},
      {title:'Rating distribution',text:'Each star level, 0.5 to 5'},
      {title:'Rolling average',text:'Adjustable window'},
      {title:'Monthly activity',text:'Films watched per month'},
      {title:'Release decades',text:'Counts and average rating'},
      {title:'Viewing heatmap',text:'Year by month'},
      {title:'Day of week',text:'Rating and volume by weekday'},
      {title:'Movie age',text:'Rating by age at viewing'},
    ],note:'Built with Streamlit.'},
    findings:[
      'The rating model is an exploratory baseline, not a finished predictor or recommender.',
      'It reports MAE, RMSE and R², but the README states no values.',
      'It uses only temporal and release-year information, which on their own have limited ability to explain whether a film will be liked.',
    ],
    limits:[
      'No genre, director, cast, runtime, language, country or production information yet.',
      'Depends on the structure of Letterboxd’s CSV export; a format change could need loader changes.',
      'Public deployment is future work.',
    ],
    labels:{learned:'How it changed'},
    learned:[
      'An early version treated unrated films as zero stars, which distorted averages, distributions, trends and training. A later revision separated unrated viewing from rated analysis.',
      'Other fixes: the rating scale corrected to 0.5–5, the rolling-rating calculation updated and unrated films excluded from training.',
    ],
    next:[
      'Add genre, director and cast; bring in external movie metadata.',
      'Compare several models and engineer features from movie characteristics.',
      'Build a personalised recommendation system.',
      'More interactive controls, a better dashboard and a public deployment.',
    ],
    files:[
      {path:'app.py',text:'the Streamlit app'},
      {path:'data/',text:'two exports, from different development stages'},
      {path:'docs/',text:'development history'},
      {path:'portfolio/',text:'portfolio material'},
    ],
  },

  kaggle: {
    kicker:'Penn State DS 310 · Fall 2026',
    tagline:'A regression and ensemble-modelling competition.',
    overview:[
      'A regression competition on Kaggle for Penn State’s DS 310. The work starts with ridge regression and then compares other models, with smaller changes to the features, training weights and model blends.',
      'The final entry finished 1st (Team 9) on the private leaderboard.',
    ],
    question:'Predict the target values for a Kaggle competition, starting from ridge regression and improving through features, weights and blends.',
    data:[
      '242 training rows, 200 test rows and 64 supplied predictor columns.',
      'Files: training features and targets, test features and a sample submission. The sample submission is never used as target labels.',
    ],
    stats:[{label:'Private MSE',value:'2058.85'},{label:'Private rank',value:'1st'},{label:'Public MSE',value:'2930.80'},{label:'Train rows',value:'242'}],
    tools:['Python','NumPy','pandas','SciPy','scikit-learn','Jupyter'],
    method:[
      {title:'Check and scale',text:'Data checks and feature scaling.'},
      {title:'Start with ridge',text:'Ridge regression on all 64 columns as the baseline.'},
      {title:'Weighted ridge',text:'Add powers of features, separate penalties for feature groups and training weights.'},
      {title:'Try other models',text:'PCA regression, SVR, splines and shallow trees, plus stacking and size-limited prediction adjustments.'},
      {title:'Blend',text:'The final model combines predictions with fixed weights, some of them negative. The notebook holds the full recipe.'},
    ],
    details:[
      {term:'Public vs private',text:'Kaggle scores a public and a private sample. They use different evaluation samples and are not directly comparable.'},
      {term:'Local validation',text:'The five-fold MSE for the final recipe was 3483.96, which differs from the public score.'},
      {term:'Reproducible',text:'The notebook (Python 3.12) rebuilds the submission, checks the 200 row IDs, and matched the scored file within 0.000001.'},
    ],
    titles:{results:'The scores'},
    chart:{kind:'bars',title:'Public leaderboard MSE, lower is better',max:3300,items:[
      {label:'Ridge, all 64 columns',value:3190.60,text:'3190.60'},{label:'Weighted ridge + features',value:3051.87,text:'3051.87'},
      {label:'Reference blend',value:3013.40,text:'3013.40'},{label:'Feature-penalty blend',value:2965.97,text:'2965.97'},
      {label:'Residual-weight blend',value:2959.83,text:'2959.83'},{label:'Earlier signed blend',value:2942.52,text:'2942.52'},
      {label:'Final signed blend',value:2930.80,text:'2930.80'},
    ],note:'Bars start at zero, so the steady gains look small; every step is listed.'},
    extra:{kind:'bars',title:'Same recipe, three different scores',max:3600,items:[
      {label:'Local five-fold',value:3483.96,text:'3483.96'},{label:'Public',value:2930.80,text:'2930.80'},{label:'Private',value:2058.85,text:'2058.85'},
    ],note:'The samples differ, so the gap is not a like-for-like change.'},
    findings:[
      'Public MSE fell from 3190.60 (plain ridge) to 2930.80 (final signed blend).',
      'Final private MSE 2058.85, rank 1 (Team 9), taken from the leaderboard.',
      'A larger model did not always perform better, and weighted ridge was a useful starting point.',
      'Careful feature penalties and training weights helped more than adding models without a clear reason.',
      'Some changes improved local results but did worse on Kaggle.',
    ],
    limits:[
      'Public scores were checked many times during the search, so the public result is not a fresh test of every model choice.',
      'Local (3483.96), public (2930.80) and private (2058.85) MSE differ substantially, and the write-up does not explain the gap.',
    ],
    labels:{next:'If doing it again'},
    next:['Keep a separate validation set.','Check public scores less often.'],
    files:[
      {path:'analysis/',text:'the finished regression notebook'},
      {path:'report/',text:'nine-page course report with a leaderboard screenshot'},
      {path:'submissions/',text:'the final submission file'},
      {path:'data/ · development/ · assignment/',text:'inputs, older work and course requirements'},
    ],
  },

  rag: {
    kicker:'Runs locally with Docker Compose',
    tagline:'Ask about basketball games and see the evidence behind each answer.',
    overview:[
      'An end-to-end retrieval-augmented generation (RAG) app for basketball statistics. Ask a question in plain English and the app finds the relevant game records, hands only those to a local language model, and shows the answer beside the evidence it used.',
      'It is an independent portfolio project built to show API development, vector search, local LLM generation and containerised deployment.',
    ],
    question:'How can a language model answer questions about basketball games using only retrieved records, and show where the answer came from?',
    data:[
      'data/games.csv holds sample game records. The data is synthetic, with fictional teams and players such as Harbor City, Metro Stars, Lake City and Coastal Waves.',
      'Replacement datasets must keep the same column names and be data you have the right to use.',
      'PROVENANCE.md records that the project contains no private assessment data, prompts, branding or copied code.',
    ],
    stats:[{label:'Embedding model',value:'nomic-embed-text'},{label:'Answer model',value:'llama3.2:3b'},{label:'Services',value:'3'},{label:'Data',value:'Synthetic'}],
    tools:['Python','FastAPI','PostgreSQL','pgvector','Ollama','Docker'],
    labels:{method:'One question, five steps',next:'A possible extension'},
    method:[
      {title:'Load',text:'backend/ingest.py validates the game records and loads them into PostgreSQL.'},
      {title:'Embed',text:'backend/index_embeddings.py writes a natural-language summary of each game and stores its vector embedding.'},
      {title:'Retrieve',text:'backend/rag_service.py embeds the question and finds similar games with pgvector.'},
      {title:'Generate',text:'Only those records are sent to the local language model.'},
      {title:'Show',text:'backend/api.py serves the chat endpoint and browser page, which display the answer with its retrieved evidence.'},
    ],
    details:[
      {term:'Stack',text:'Python and FastAPI, PostgreSQL with pgvector, Ollama for local models, Docker Compose, pandas for ingestion.'},
      {term:'Models',text:'nomic-embed-text turns text into vectors; llama3.2:3b writes the answers. Both run locally through Ollama.'},
      {term:'API',text:'GET /health, and POST /api/chat with a JSON body holding a question.'},
      {term:'Run it',text:'Needs Docker Desktop and about 4–6 GB of free disk space. Start the services, pull the models, run ingestion and indexing, then open localhost:8000.'},
    ],
    titles:{results:'What you can ask'},
    chart:{kind:'chat',title:'Example questions from the README',items:[
      'Which team scored the most points in a single game?',
      'What was the closest game in the sample?',
      'Who led Harbor City in scoring?',
      'What happened when Metro Stars played Lake City?',
      'Which games did Coastal Waves win?',
    ],note:'Fictional teams in a synthetic sample.'},
    findings:[
      'Every answer is shown together with the retrieved game records it was based on.',
      'The whole app runs locally as three Docker Compose services: the FastAPI app, PostgreSQL with pgvector and Ollama.',
      'The README gives example questions but reports no accuracy or latency figures.',
    ],
    limits:[
      'The sample data is synthetic and fictional.',
      'A local model needs enough RAM and disk space.',
      'Any data swapped in must be data you have the rights to use.',
    ],
    next:[
      'A proposed AWS deployment, described as future work and not something that exists today.',
      'S3 for raw data, RDS PostgreSQL for structured and vector data.',
      'ECS/Fargate or App Runner for the API, CloudWatch for logs, GitHub Actions for CI/CD.',
    ],
    files:[
      {path:'backend/',text:'ingest, embedding index, RAG service and API'},
      {path:'frontend/',text:'the chat page'},
      {path:'data/ · scripts/',text:'sample games and a model-setup helper'},
      {path:'docker-compose.yml · PROVENANCE.md',text:'the services and the provenance note'},
    ],
  },

  gas: {
    kicker:'GIBD Lab · Summer 2026 internship',
    tagline:'Hazard agents that plug into a multi-agent geospatial system.',
    overview:[
      'Contributions to Geospatial Agentic Services (GAS), an existing multi-agent framework from the Geoinformation and Big Data Research Lab (GIBD), during a Summer 2026 internship. The main work is a Travel Hazard Assessment Agent and a NOAA Flood Alert Agent, plus supporting service files, tests and an end-to-end demo.',
      'The Travel Hazard agent began as a prototype relying mostly on mock data. After learning GAS it was redesigned: specialised agents fetch real hazard data, and it became the shared assessment layer.',
    ],
    question:'Build hazard agents that plug into the existing GAS multi-agent system, so one plain request can return a map of nearby hazards.',
    data:[
      'NOAA / National Weather Service alerts, retrieved through the NWS alerts endpoint with no separate API key.',
      'USGS earthquake data from an existing GAS agent.',
      'GeoJSON artifacts passed between agents, and supported CSV hazard datasets.',
    ],
    stats:[{label:'Hazards found',value:'12'},{label:'Radius',value:'300 km'},{label:'Tests',value:'8 + 5'},{label:'Commits',value:'18'}],
    tools:['Python','GeoJSON','REST APIs','NOAA / NWS','Automated tests'],
    labels:{method:'The workflow',details:'The agents'},
    method:[
      {title:'Ask',text:'A request such as “Show all travel hazards within 300 km of Houston from the last week.”'},
      {title:'Retrieve in parallel',text:'The USGS Earthquake Agent and the NOAA Flood Alert Agent each return GeoJSON.'},
      {title:'Assess',text:'The Travel Hazard Assessment Agent standardises fields, assigns risk levels, removes duplicates, rejects unsupported geometry and outputs one point-based GeoJSON dataset.'},
      {title:'Map',text:'The Web Mapping App Agent turns that GeoJSON into an interactive hazard map.'},
    ],
    details:[
      {term:'NOAA Flood Alert Agent',text:'Deterministic Python. Parses location, radius and time range, retrieves alerts, keeps flood-related hazards, computes distance, classifies risk and turns alert areas into representative points.'},
      {term:'Travel Hazard Assessment Agent',text:'Uses earthquake magnitude and available alert information to classify risk, and keeps useful source information.'},
      {term:'Risk levels',text:'Low, Medium, High and Critical: simplified screening measures, not official emergency or travel guidance.'},
      {term:'Existing parts',text:'The USGS Earthquake Agent and Web Mapping App Agent are existing GAS components that were integrated, not written here.'},
      {term:'AI assistance',text:'GitHub Copilot and ChatGPT helped with implementation and debugging. The author directed changes, tested output and corrected problems.'},
    ],
    titles:{results:'The demo run'},
    chart:{kind:'stack',title:'Demo run: hazards near Houston by risk level',segments:[{label:'Low',value:3},{label:'Medium',value:6},{label:'High',value:3},{label:'Critical',value:0}],chips:[{label:'NOAA / NWS',value:'9'},{label:'USGS',value:'3'},{label:'Combined',value:'12'}],note:'From the final demonstration in the repository README.'},
    findings:[
      'The demo request combined 12 hazards, 9 from NOAA/NWS and 3 USGS earthquakes, and the map showed all 12.',
      'Risk mix: 3 Low, 6 Medium, 3 High and 0 Critical.',
      'Eight tests cover the NOAA agent: location, radius and time parsing, flood filtering, risk classification, geometry centre and distance.',
      'Five tests cover the Travel Hazard agent: earthquake classification, magnitude vs alert level, geometry validation, required inputs and full processing with deduplication.',
      'The whole workflow was also tested through the GAS client: agent registration, artifact generation and passing, and final map generation.',
    ],
    limits:[
      'Risk classifications are screening measures, not official guidance.',
      'NOAA historical retrieval is limited to what the NWS alerts endpoint provides.',
      'NOAA warning areas appear as points in the combined output, not full polygons.',
      'Only earthquake and flood/weather hazards are covered.',
      'Location handling in the NOAA agent is more limited than a dedicated geocoding system.',
    ],
    next:['More specialised hazard-data agents could be integrated later, because agents communicate through GeoJSON artifacts.'],
    files:[
      {path:'NOAA Flood Agent/',text:'the agent, its definition and its service'},
      {path:'Travel Risk Agent/',text:'the agent, its definition and its service'},
      {path:'Tests/',text:'the tests for both agents'},
      {path:'demo_client_workflow.py · docs/',text:'the integrated demo and a detailed work document'},
    ],
  },

  spotify: {
    kicker:'Release 1.0.0 · all seven phases done',
    tagline:'Rebuilding a messy Spotify collection from the music already in it.',
    overview:[
      'A personal Python application that treats Liked Songs plus every playlist you own as one Master Music Crate, proposes a better set of playlists with explicit identities, and, once approved, creates and maintains them in your Spotify account without letting them drift.',
      'It never adds music from outside the crate, never touches Liked Songs, and never modifies or deletes the original playlists.',
    ],
    labels:{question:'The idea',data:'What it works from',method:'How it works',details:'Worth knowing',findings:'Where it stands'},
    question:'Can a tangled playlist collection be reorganised into playlists with clear identities, using only the songs already there, in a way that can be inspected and approved?',
    data:[
      'Liked Songs and every playlist the account owns, imported through the Spotify Web API into a local SQLite database.',
      'Song-level tags from MusicBrainz and Last.fm, plus AcousticBrainz audio data (mood classifiers, tempo, key), fetched within each service’s rate limits and cached.',
      'The owner’s own descriptions of each playlist, example songs and keep / reject / essential feedback.',
    ],
    stats:[{label:'Phases',value:'7 of 7 done'},{label:'Tests',value:'265'},{label:'Language',value:'Python 3.12+'},{label:'Release',value:'1.0.0'}],
    tools:['Python','Spotify Web API','SQLite','Streamlit','MusicBrainz','Last.fm','AcousticBrainz'],
    method:[
      {title:'Import the crate',text:'Read Liked Songs and owned playlists, with pagination, rate-limit handling and snapshot caching so unchanged playlists are not re-downloaded.'},
      {title:'Merge duplicates',text:'Copies with the same ISRC count as one song. Near-matches are only suggested for you to confirm; live, remix, acoustic and similar versions are never treated as duplicates.'},
      {title:'Tag the songs',text:'Fetch MusicBrainz and Last.fm tags and AcousticBrainz audio data, then read each song through a vocabulary of about 430 sound words and 160 genres that imply a sound.'},
      {title:'Describe each playlist',text:'Write what a playlist is for in your own words plus example songs, and the description becomes tag rules and example songs.'},
      {title:'Score into drafts',text:'Every song is scored against every playlist’s own definition. Songs can land in several playlists or none, and each gets a plain-language reason.'},
      {title:'Preview, approve, write',text:'A preview shows exactly what would be created or changed. After you type yes, new private playlists are written, verified by re-reading, and can be rolled back.'},
    ],
    details:[
      {term:'Transparent scoring',text:'No machine learning and no AI sees the library. Matching is tag and example scoring you can inspect with the “why” view of each draft.'},
      {term:'Feedback per playlist',text:'Kept songs become examples, rejected songs never return to that playlist, and essential songs are always in. Songs already in a draft need less to stay than new songs need to get in.'},
      {term:'Writes only its own playlists',text:'The app writes only to playlists it created itself, and saves each playlist’s state before and after every change.'},
      {term:'Drift guards',text:'Scheduled maintenance only prepares a preview unless auto-apply is turned on. Large changes, new playlists or an incomplete import are held for approval.'},
    ],
    titles:{results:'The pipeline and its rules'},
    chart:{kind:'steps',title:'From library to playlists',steps:['Import Liked Songs and playlists','Merge duplicate recordings','Tag with MusicBrainz, Last.fm and AcousticBrainz','Describe each playlist','Score songs into drafts, with reasons','Keep / reject / essential feedback','Preview, approve, write private playlists','Scheduled maintenance within drift limits'],note:'The flow as drawn in the README.'},
    extra:{kind:'cards',title:'Hard rules',items:[
      {title:'Crate only',text:'Never adds music from outside your own library.'},
      {title:'Liked Songs',text:'Never modified; no library-write permission is requested.'},
      {title:'Original playlists',text:'Never edited, renamed or deleted.'},
      {title:'No AI on the library',text:'Library data is never sent to any AI model.'},
    ],note:'Condensed from the README and its contributor rules.'},
    findings:[
      'All seven phases are marked done: import, the crate with duplicate merging, tags and analysis, proposals, drafts with reasons, feedback, writing to Spotify, and automatic maintenance.',
      'The README states 265 tests, with Spotify, MusicBrainz, Last.fm and AcousticBrainz mocked and no network.',
      'Songs are judged individually by how they sound: genre and era words count only in playlists that ask for them, and drafts are inclusive by default so you can trim in Spotify and the next run learns from it.',
      'It can run from the command line or a Streamlit interface, and maintenance can be scheduled daily or weekly with Windows Task Scheduler.',
    ],
    limits:[
      'Spotify only returns playlist contents for playlists the account owns or collaborates on, so followed playlists add no songs.',
      'In Spotify’s Development Mode the app owner needs Premium, with at most five users per app.',
      'Spotify provides no audio features or recommendations to new apps, so classification relies on your descriptions, examples, feedback and independent tags.',
      'Local files can be read but not added to playlists through the API, so the app gives you a to-do list instead.',
    ],
    credit:'Tag and audio data come from MusicBrainz, Last.fm and AcousticBrainz and are used for personal, non-commercial purposes. Everything is stored locally.',
    files:[
      {path:'src/playlist_curator/',text:'the application, split into Spotify access, crate, metadata, curator and storage layers'},
      {path:'tests/',text:'tests against a fake Spotify service'},
      {path:'docs/',text:'the project plan, architecture, scoring methodology and data sources'},
    ],
  },

  macropad: {
    kicker:'Penn State IEEE · Pluto12',
    tagline:'Custom QMK firmware and Windows shortcuts for a macropad.',
    overview:[
      'An 11-key macropad with a rotary encoder, assembled at a Penn State IEEE workshop and set up for music, coding and everyday desktop shortcuts. The firmware is QMK, and an optional AutoHotkey script handles app launching on Windows.',
      'The README is candid about status: the keymap compiles, but the button order and launcher actions still need checking on the physical pad.',
    ],
    labels:{question:'The goal',data:'The hardware and files',method:'Build and flash',details:'Worth knowing',findings:'Where it stands'},
    question:'Make the pad useful for music, coding and everyday desktop shortcuts.',
    data:[
      'A Pluto12 PCB, designed by the Penn State IEEE Projects Committee.',
      '11 keys plus a rotary encoder that controls volume.',
      'firmware/keymap.c is the QMK keymap; windows/macropad.ahk is the AutoHotkey v2 launcher script.',
    ],
    stats:[{label:'Keys',value:'11 + knob'},{label:'Firmware',value:'QMK'},{label:'Script',value:'AutoHotkey v2'},{label:'Board',value:'psuieee/pluto12'}],
    tools:['QMK','C','AutoHotkey v2','Windows'],
    method:[
      {title:'Set up QMK',text:'Install QMK MSYS and run qmk setup if QMK is not already present.'},
      {title:'Add the keymap',text:'Copy firmware/keymap.c into the psuieee/pluto12 keymaps folder, under an encoder directory.'},
      {title:'Compile',text:'qmk compile -kb psuieee/pluto12 -km encoder, then check the firmware size.'},
      {title:'Flash',text:'Confirm the board and knob position, then qmk flash, pressing the PCB reset button when QMK waits for the bootloader.'},
      {title:'Launch apps',text:'macropad.ahk catches F13 to F15: Spotify, Discord and Krillion open from a Start Menu shortcut, or the web version when none is found.'},
    ],
    details:[
      {term:'Encoder direction',text:'The encoder mapping is inverted relative to QMK’s clockwise value on this assembled pad, so turning right raises the volume.'},
      {term:'Run a notebook cell',text:'Button 5 sends Ctrl+Enter, which runs a VS Code notebook cell only when that cell has focus.'},
      {term:'Launcher keys',text:'Buttons 4, 7 and 11 send F13, F14 and F15 for the Windows script. Media and editing keys are programmed into the pad and work without it.'},
      {term:'Run at sign-in',text:'Put a shortcut to macropad.ahk in the shell:startup folder. The script works only while it is running.'},
    ],
    titles:{results:'Layout and status'},
    chart:{kind:'keys',title:'Key layout from the README',knob:'Volume',keys:['Play / pause','Next track','Mute','Spotify','Run notebook cell','Alt + Tab','Discord','Copy','Paste','Select all','Krillion'],note:'Numbered left to right, top to bottom; the knob takes the first top-row position.'},
    findings:[
      'The keymap compiles for psuieee/pluto12.',
      'The final physical button order and launcher actions still need to be tested on the pad.',
      'A verification checklist covers volume direction, buttons 1–3, 5, 6 and 8–10 in their target apps, and buttons 4, 7 and 11 opening Spotify, Discord and Krillion. No item is ticked yet.',
    ],
    limits:[
      'The original USB device reported VID_4748, while the QMK board definition uses VID_4747. Confirm the board is a Pluto12 before flashing.',
      'Physical button order and launcher behaviour are untested.',
      'The Windows launch features depend on a running script.',
    ],
    next:['If actions land on the wrong buttons, find the physical matrix order and update LAYOUT(...) before finalising the mapping.'],
    credit:'The Pluto12 PCB and workshop materials come from Penn State IEEE. The keymap builds on an example encoder keymap (copyright Will McGloughlin, 2021–22) and is GPL-2.0-or-later.',
    files:[
      {path:'firmware/keymap.c',text:'the QMK keymap'},
      {path:'windows/macropad.ahk',text:'the AutoHotkey v2 launcher'},
    ],
  },

  nbawins: {
    kicker:'STAT 184 group project · Fall 2025',
    tagline:'Which team statistics go with winning in the NBA regular season?',
    overview:[
      'A Penn State STAT 184 final project in R that looks at how three team factors relate to regular-season success, measured by wins out of 82 games.',
      'Each factor stands for a different area that can influence success: player age as a proxy for skill and athleticism, three-point attempt rate for strategy, and pace factor for possessions and style of play.',
    ],
    question:'Which of player age, three-point attempt rate and pace factor are related to how many games a team wins?',
    data:[
      'Team-season statistics from Stathead’s Team Season Finder, sourced from Basketball-Reference.',
      'Seasons 2014–15 to 2024–25, with 2019–20 and 2020–21 left out because COVID-19 affected the games played.',
      'One .csv per season, plus a final merged file, in the Data folder.',
    ],
    stats:[{label:'Seasons',value:'2014–2025'},{label:'Factors',value:'3'},{label:'Games',value:'82 / season'},{label:'My role',value:'Data wrangling'}],
    tools:['R','Quarto','Basketball-Reference'],
    method:[
      {title:'Pull the data',text:'Export team-season statistics for each season from Stathead.'},
      {title:'Merge and clean',text:'R code joins the seasons into one file and cleans it for analysis.'},
      {title:'Visualise',text:'Charts and tables of each factor against wins.'},
      {title:'Model',text:'Statistical models relate age, three-point attempt rate and pace factor to regular-season wins.'},
      {title:'Report',text:'A Quarto final report (FinalReport.qmd rendered to PDF) places the findings in a wider context.'},
    ],
    titles:{results:'What the factors showed'},
    chart:{kind:'contrast',title:'Effect on regular-season wins',from:{heading:'Significant',items:['Player age','Three-point attempt rate']},to:{heading:'Negligible',items:['Pace factor']},note:'As summarised in the README.'},
    findings:[
      'Both player age and three-point attempt rate have a significant impact on a team’s wins.',
      'Pace factor has a negligible effect on wins. The team found this surprising, since pace reflects possessions and would seem to raise the chances of scoring and winning.',
    ],
    limits:[
      'Only three factors are studied.',
      'Two COVID-affected seasons are excluded.',
    ],
    next:['Possibly extend the analysis to other game-play factors.'],
    files:[
      {path:'Data/',text:'season .csv files and the merged data set'},
      {path:'ProjectCode/',text:'R code to merge and clean data, make visuals and fit models'},
      {path:'Visualizations/',text:'tables, charts and figures used in the report'},
      {path:'FinalReport.qmd · .pdf',text:'the final report'},
    ],
    credit:'Group project with Abigail Brown (communication) and Abigail Weinstein (documentation); my part was data wrangling. This is my fork of the course repository.',
  },

  ds310project2: {
    kicker:'Penn State DS 310 · Fall 2026',
    tagline:'Should this stock be bought at the start of the year?',
    overview:[
      'A Kaggle classification competition for Penn State’s DS 310: predict whether a stock should be bought at the start of the year from its financial data. The work compares tree models, financial features and a pretrained tabular classifier, then combines their scores.',
      'Team 9 finished 3rd on the private leaderboard with ROC AUC 0.68665, after topping the public leaderboard with 0.73972.',
    ],
    question:'Predict whether a stock should be bought at the start of the year, scored by ROC AUC.',
    data:[
      '3,459 training rows, 1,488 test rows and 222 supplied predictor columns of financial data.',
      'The public leaderboard used about 71% of the test data and the private leaderboard the other 29%.',
    ],
    stats:[{label:'Private rank',value:'3rd'},{label:'Private AUC',value:'0.68665'},{label:'Public AUC',value:'0.73972'},{label:'Predictors',value:'222'}],
    tools:['Python','pandas','scikit-learn','LightGBM','CatBoost','TabICL','PyTorch (CPU)'],
    method:[
      {title:'Check the data',text:'Look for missing values and duplicate inputs.'},
      {title:'Add features',text:'Financial ratios and sector features on top of the supplied columns.'},
      {title:'Compare trees',text:'LightGBM, Extra Trees, CatBoost and random forests.'},
      {title:'Add TabICL',text:'A pretrained tabular classifier, using its public weights and a reduced set of inputs.'},
      {title:'Blend by rank',text:'Nested rank averages; the final step is 40% the v4 rank and 60% the pruned TabICL rank, each averaged over five fitting folds. Continuous scores are submitted because the metric is ROC AUC.'},
    ],
    details:[
      {term:'Exact reconstruction',text:'The notebook rebuilds the scored blend from the recorded component predictions and matches the submitted file within 0.000000000001.'},
      {term:'Full refit',text:'All 25 tree fits and five TabICL fits were rebuilt. The tree reference matched exactly; 105 rows differed by up to 0.02136, all identical rows with every numeric value missing.'},
      {term:'Validation',text:'The final recipe raised mean fold AUC from 0.713961 to 0.718538 on one schedule and from 0.720205 to 0.721791 on another, improving four of five folds each time.'},
      {term:'Data stays local',text:'No stock rows are sent to an external prediction service.'},
    ],
    titles:{results:'The scores'},
    chart:{kind:'bars',title:'Public ROC AUC by submission, higher is better',max:.75,items:[
      {label:'v1',value:.70745,text:'0.70745'},{label:'v2',value:.72626,text:'0.72626'},{label:'v3',value:.73208,text:'0.73208'},
      {label:'v4',value:.73632,text:'0.73632'},{label:'v5',value:.73558,text:'0.73558'},{label:'v6',value:.73414,text:'0.73414'},
      {label:'Final v7',value:.73972,text:'0.73972'},
    ],note:'Bars start at zero, so the gains look small; every submission is listed.'},
    extra:{kind:'bars',title:'Same final result, two leaderboards',max:.75,items:[
      {label:'Public (≈ 71% of test)',value:.73972,text:'0.73972'},{label:'Private (≈ 29% of test)',value:.68665,text:'0.68665'},
    ],note:'Different samples of the test data, so the gap is not a like-for-like change.'},
    findings:[
      'Public ROC AUC rose from 0.70745 (v1) to 0.73972 (final v7), rank 1 on the public board in the November 1 screenshot.',
      'Final private ROC AUC 0.68665, rank 3 among the eight entries in the final screenshot.',
      'Combining different model types helped more than only making one model larger.',
      'Saving settings, seeds and model artifacts made the final result easier to verify.',
    ],
    limits:[
      'v5 and v6 showed that a better local score can still give a worse Kaggle result.',
      'The validation checks reused development records, so they are not a fresh independent test set.',
      'The private result is the final team result, but the screenshot does not show which submission produced it.',
    ],
    labels:{next:'If doing it again'},
    next:['Keep a separate validation set.','Use fewer public checks.'],
    files:[
      {path:'analysis/',text:'the final notebook for the selected recipe'},
      {path:'src/',text:'model features, settings and reproduction code'},
      {path:'report/',text:'the final PDF, editable source and screenshots'},
      {path:'results/ · submissions/',text:'validation records, score history, licenses and the scored v7 predictions'},
    ],
    credit:'TabICL license and checkpoint details are kept in results/. As the README states, AI assistance was used for coding, comparisons, verification and report drafting.',
  },

  shotmake: {
    kicker:'NBA shot analytics',
    tagline:'How likely was that shot to go in?',
    overview:[
      'This project estimates a make probability from the shot’s location, type, game situation, and player and opponent history.',
      'A separate model uses shot details alone to estimate how a typical shooter would do. The project compares those expectations with actual field-goal points to see who scored the most above expectation.',
      'Two players can finish with the same shooting percentage even if one took mostly open-looking shots near the basket and the other took more difficult attempts. The project gives each attempt its own baseline so those players can be compared in the context of the shots they took.',
      'For example, suppose a player makes one of two three-pointers and the model gives the attempts make probabilities of 20% and 40%. That is 1.8 expected points across the two shots. The player scored three, or 1.2 above expectation. The leaderboard adds up those differences over the season.',
    ],
    question:'How well can shot location, game context, and prior performance estimate the chance of an NBA field goal?',
    data:[
      'About 1.09 million NBA shots across five seasons. Each record describes a field-goal attempt and whether it went in.',
      'The 2023–24 and 2024–25 seasons were used to compare models and choose settings. The 2025–26 season was held out for the final test.',
    ],
    stats:[{label:'Shots',value:'1.09M'},{label:'Test log loss',value:'0.6337'},{label:'Baseline improvement',value:'8.4%'},{label:'Test ROC AUC',value:'0.670'}],
    method:[
      {title:'Describe the shot',text:'Use distance, court position, shot type and game situation to describe the attempt.'},
      {title:'Build prior history',text:'Compute player and opponent features using only games played on earlier dates.'},
      {title:'Validate in time order',text:'Compare models across two validation seasons, then score the final model on the held-out 2025–26 season.'},
      {title:'Measure shot making',text:'Use the shot-details model to estimate expected field-goal points, then subtract that estimate from the points each player actually scored.'},
    ],
    details:[
      {term:'Feature checks',text:'A new feature group had to improve log loss in both validation seasons before it was kept.'},
      {term:'History without leakage',text:'The model can use games already played in the test season. Same-day games and later results are excluded from history features.'},
      {term:'Expected points',text:'Multiply the make probability by the value of the attempt. A three-pointer with a 40% make probability is worth 1.2 expected points.'},
      {term:'What the baseline does',text:'The constant model gives every attempt the same probability. Logistic regression and gradient boosting can adjust the estimate for each shot, which makes the comparison a test of whether shot-level information helps.'},
      {term:'Two jobs for two models',text:'The full model uses prior shooter and opponent performance to improve prediction. The shot-details model leaves those histories out so it can provide a common benchmark for the leaderboard.'},
      {term:'Keeping games together',text:'The uncertainty check resamples entire games. Attempts from the same game share context, so this keeps them together when estimating how much the model improved.'},
    ],
    chart:{kind:'bars',title:'Log loss on the held-out 2025–26 season',max:.72,items:[
      {label:'League-average baseline',value:.6915,text:'0.6915'},
      {label:'Logistic regression',value:.6442,text:'0.6442'},
      {label:'Final gradient boosting model',value:.6337,text:'0.6337'},
    ],note:'Lower is better. Log loss rewards accurate probabilities and penalizes confident mistakes.'},
    extra:{kind:'bars',title:'Predicted and actual make rates',max:100,items:[
      {label:'Average predicted',value:47.3,text:'47.3%'},
      {label:'Actual',value:47.1,text:'47.1%'},
    ],note:'Season-wide averages can agree even when the model is off for specific shot types or players.'},
    findings:[
      'Shot type and location provided most of the predictive signal. Game situation and prior player and opponent results improved the score further.',
      'Kevin Durant led the shot-making comparison with about 266 field-goal points above expectation.',
      'Nikola Jokić stood out on efficiency at about 21 points above expectation per 100 shots. The total measures how much extra scoring a player accumulated. The per-100 figure makes it easier to compare players with different shot volumes.',
      'Shot details alone reached 0.6367 log loss. Adding game situation brought it to 0.6362, and adding player and opponent history brought it to 0.6337. Most of the gain over the league-average baseline came from describing the attempt itself.',
    ],
    limits:[
      'Public shot logs lack defender distance. An open look can show up as above-expectation shot making when the model cannot see the nearest defender.',
      'Shot type is recorded after the attempt. The model is best suited to reviewing shots that already happened.',
      'The shot-making leaderboard covers field goals. Season totals favor players with more attempts, so the repository also reports points above expectation per 100 shots.',
    ],
    learned:['A useful make-probability model needs to assign reasonable probabilities across many attempts. Ranking the easiest shots correctly is only part of the job when those probabilities are also used to estimate points.'],
    next:[
      'Test how well shot-making results carry across seasons and add play-by-play context such as score margin or shot-clock estimates.',
      'Compare a history feature that weights recent games more heavily with the current season-to-date history.',
    ],
    files:[
      {path:'src/features.py',text:'Builds shot, game situation, and prior-history features.'},
      {path:'src/train.py',text:'Trains the models and produces season-by-season comparisons.'},
      {path:'tests/test_features.py',text:'Checks that history features exclude future games.'},
      {path:'results/shot_makers_2025_26.csv',text:'Ranks players with 500 or more attempts by field-goal points above expectation.'},
    ],
  },

  lineup: {
    kicker:'NBA analytics dashboard',
    tagline:'See what happens when players share the court.',
    overview:[
      'Explore groups of one to five players from the 2025–26 NBA regular season. Filter by team, search for a player, or set a minimum possession count before comparing groups.',
      'The dashboard turns play-by-play into on-court lineups so you can look beyond individual box scores and see how combinations performed together.',
      'Start by picking a team and a group size. For a rotation question, search for a player and compare the two- or three-player groups they appear in. Then switch to five-player lineups to see the full units the team put on the floor.',
      'The rankings can tell different stories depending on the metric. A group that scores efficiently might still give up enough points to finish with an ordinary net rating. Sorting by offense, defense, and rebounding helps show where the overall rating comes from.',
    ],
    question:'Which player combinations produced the strongest offense, defense, or rebounding, and how many possessions support each result?',
    data:[
      'Public NBA play-by-play from all 1,230 games in the 2025–26 regular season, reconstructed into 246,653 possessions.',
      'The pipeline checks that every possession has five players per team. Its season totals match the separate shot log for field-goal attempts and come within one point of the official final scores.',
    ],
    stats:[{label:'Season',value:'2025–26'},{label:'Games',value:'1,230'},{label:'Possessions',value:'246,653'},{label:'Group sizes',value:'1–5 players'}],
    method:[
      {title:'Reconstruct lineups',text:'Use substitutions and logged actions to infer who started each period and track who was on the floor.'},
      {title:'Aggregate possessions',text:'Total possessions by five-player unit, then break those units into smaller player combinations.'},
      {title:'Compare performance',text:'Rank groups by scoring efficiency, defensive rating, rebounding or turnover rates.'},
      {title:'Serve the dashboard',text:'Django reads the season from PostgreSQL and keeps it in memory for later requests. Angular displays the rankings and filters.'},
    ],
    details:[
      {term:'Period starters',text:'A player who records an action or is subbed out before being subbed in must have started the period. Players with no logged action can carry over from the previous period.'},
      {term:'Smaller combinations',text:'A two-player result combines possessions from every five-player unit that included both players. The other three teammates can vary.'},
      {term:'Possession minimum',text:'Use the sample filter to see which combinations hold up over more playing time.'},
      {term:'How a group gets credit',text:'Suppose a five-player unit plays 20 offensive possessions together. Those 20 possessions count toward each two-player pair inside that unit. When a pair appears in another unit, the dashboard adds the new possessions to its totals before calculating the rate.'},
      {term:'Compare on the same scale',text:'A lineup that scores 60 points in 50 offensive possessions has an offensive rating of 120. If it gives up 55 points in 50 defensive possessions, its defensive rating is 110 and its net rating is +10.'},
      {term:'Effective field-goal percentage',text:'This shooting metric gives a made three-pointer extra weight to account for the additional point. Rebounding and turnover rates use their own opportunities or possessions as the denominator.'},
    ],
    chart:{kind:'bars',title:'Net rating for three leading five-player units',max:30,items:[
      {label:'Thunder · 567 possessions',value:27.3,text:'+27.3'},
      {label:'Pistons · 764 possessions',value:26.5,text:'+26.5'},
      {label:'Hornets · 2,098 possessions',value:22,text:'+22.0'},
    ],note:'Net rating is point differential per 100 possessions. These units each logged at least 500 possessions.'},
    extra:{kind:'cards',title:'How to read the rankings',items:[
      {title:'Offensive rating',text:'Points the team scored per 100 possessions with the group on the floor.'},
      {title:'Defensive rating',text:'Points the team allowed per 100 possessions with the group on the floor.'},
      {title:'Net rating',text:'Offensive rating minus defensive rating. Check the possession count alongside it.'},
    ]},
    findings:[
      'Among five-player units with at least 500 possessions, the leading Thunder group posted a +27.3 net rating across 567 possessions.',
      'The highlighted Hornets unit posted a +22.0 net rating across 2,098 possessions, giving it the largest sample of the three units shown.',
      'The Pistons unit was close to the Thunder at +26.5 and logged 764 possessions. That combination of rating and sample size is the reason the chart shows both numbers. A single rank hides the difference between a short run and a unit that played together more often.',
    ],
    limits:[
      'These are regular-season results for one NBA season. Opponents, game situations, and sample size all affect comparisons.',
      'Smaller player groups share possessions with different teammates. Their ratings describe the team’s performance while the group was on the floor.',
      'Groups can overlap. If two pairs share a player and often play together, many of the same possessions may appear in both results.',
    ],
    learned:['The lineup reconstruction is the foundation of the dashboard. A mistake about who started a period can affect several smaller combinations at once, which is why the pipeline checks player counts and compares scoring and shot totals against separate records.'],
    files:[
      {path:'backend/scripts/build_season_data.py',text:'Reconstructs on-court lineups and possessions from play-by-play.'},
      {path:'backend/app/helpers/lineups.py',text:'Aggregates full lineups and calculates results for smaller player combinations.'},
      {path:'GET /api/v1/lineups',text:'Returns filtered rankings by group size, team, possession minimum, or metric.'},
    ],
  },

  singapore: {
    kicker:'SODA 308 · exploratory research in progress',
    tagline:'Does Singapore’s development model work, and could it work elsewhere?',
    overview:[
      'An R research project for SODA 308 at Penn State that compares Singapore with ten other countries or economies and a broader international reference, across economic performance, living standards, happiness, freedom and social outcomes, alongside political institutions and state involvement.',
      'It is careful about what it can claim: the results describe associations, not causal policy effects or proof that Singapore’s model transfers elsewhere.',
    ],
    question:'How does Singapore compare with other economies on growth, living standards, well-being, freedom and social outcomes, and how does that relate to state involvement?',
    data:[
      'Comparison cases: Malaysia, the Philippines, Thailand, Indonesia, South Korea, Hong Kong, Ghana, Zambia, Argentina and El Salvador.',
      'World Bank (18 indicators), V-Dem v16 (174 countries and economies, 10,008 country-year records), World Happiness Report life evaluations, SWIID income inequality and UNDP gender inequality.',
      'Coverage varies by indicator and year. Missing country-years are not filled in or replaced with another year.',
    ],
    stats:[{label:'Cases',value:'11'},{label:'WB indicators',value:'18'},{label:'Models',value:'19'},{label:'Status',value:'In progress'}],
    tools:['R','RStudio','sandwich','lmtest','readxl','haven'],
    method:[
      {title:'Gather sources',text:'R scripts download or reuse each source and record its version and checksum.'},
      {title:'Five separate areas',text:'Economic performance, living standards, happiness, freedom and governance, and social outcomes, each kept as its own dimension.'},
      {title:'Measure the state',text:'Expert-assessed ownership and direct control (V-Dem) is measured separately from government investment as a share of GDP.'},
      {title:'Model associations',text:'Exploratory models with country and year effects, lagged predictors and clustered standard errors. Democracy is left out of the freedom model because the indices overlap.'},
      {title:'Report and check',text:'run_all.R builds labelled reports, figures and tables, then validates them.'},
    ],
    details:[
      {term:'Ownership index',text:'An expert assessment, not a percentage of state-owned assets or a count of state firms.'},
      {term:'Common year',text:'Inequality comparisons use 2016, the latest year shared by all eleven cases.'},
      {term:'Quality gate',text:'SWIID’s supplied statistical draws did not pass the project’s scale audit, so no regression uses them; published summaries are used only for labelled descriptive charts.'},
      {term:'No overall ranking',text:'There is no universal social score or overall country ranking.'},
    ],
    titles:{results:'One finding, five areas'},
    chart:{kind:'bars',title:'Life evaluation, 2023–2025 (0–10 scale)',max:10,items:[
      {label:'Singapore',value:6.585,text:'6.585'},{label:'Matched international mean',value:5.643,text:'5.643'},
    ],note:'A survey-based multi-year life evaluation, not an annual reading or a causal policy effect.'},
    extra:{kind:'cards',title:'Five areas, kept separate',items:[
      {title:'Economic performance',text:'Growth models with democracy, trade, effectiveness and controls'},
      {title:'Living standards',text:'A four-indicator provisional score with a three-indicator check'},
      {title:'Happiness',text:'Multi-year life evaluations with provider uncertainty'},
      {title:'Freedom and governance',text:'Three V-Dem indices, all required'},
      {title:'Social outcomes',text:'Survey poverty and inequality, SWIID summaries and UNDP gender inequality'},
    ]},
    findings:[
      'Singapore’s published life evaluation for 2023–2025 is 6.585, against a matched international mean of 5.643, so the data do not support assuming Singapore has below-average happiness.',
      'State ownership and direct control is now measured separately from government investment and covers all 11 cases through 2025.',
      'The three main ownership-model confidence intervals include zero, and the regression results remain provisional.',
    ],
    limits:[
      'Directed credit and detailed industrial policy are not yet measured; ownership and public investment are only two limited parts of state intervention.',
      'Standardised inequality estimates are provider-modelled, not direct surveys, and Hong Kong is missing from the gender-inequality series.',
      'Missing data, measurement uncertainty, overlapping indicators and confounding limit the conclusions.',
    ],
    labels:{next:'Next decisions'},
    next:['Decide whether the narrower growth models and provisional baskets answer the intended question.','Review the freedom and social-survey measures and the lack of a defensible intervention measure.','Add stronger case evidence before making any transferability claim.'],
    files:[
      {path:'outputs/',text:'browser reports, graphs, readable tables and validation results'},
      {path:'scripts/',text:'R data collection, analysis and report generation'},
      {path:'docs/',text:'findings, methods, source audits and the work log'},
      {path:'data/ · metadata/',text:'processed inputs, definitions and the column dictionary'},
      {path:'coursework/',text:'the papers, planning notes and presentation'},
    ],
    credit:'Data from the World Bank, V-Dem, the World Happiness Report, SWIID and UNDP. No blanket data-redistribution license is granted.',
  },

  skillissue: {
    kicker:'HackPSU Fall 2026 · team of five',
    tagline:'One body. Two players. A noir shooter controlled by two phones.',
    overview:[
      'A 2v2 split-screen shooter built in about 20 hours at HackPSU Fall 2026 (24–25 October, Penn State University Park). Each team is two raccoons in one trench coat: one phone drives the legs, the other aims the gun.',
      'The two players share one health bar and one score, so neither can win alone. First team to 10 kills wins, or whoever leads when the clock runs out.',
    ],
    labels:{question:'The idea',data:'My part',method:'What I built',details:'Worth knowing',findings:'How it went'},
    question:'Can two people share one character, one moving and one shooting, and make the split itself the fun?',
    data:[
      'Role: gameplay programmer, 3D modeling, level design and art direction.',
      'The shared Duo character, the combat systems, the main map (The Pit), and the noir theme for both the game and the phone app.',
      'Seven merged pull requests (#1, #6–#11) plus two direct commits; 46 files created in the game.',
    ],
    stats:[{label:'Team',value:'5'},{label:'Build time',value:'≈ 20 h'},{label:'My PRs',value:'7 + 2 commits'},{label:'Files',value:'46'}],
    tools:['Godot 4.7','GDScript','Shaders','Expo / React Native','TypeScript','Next.js'],
    method:[
      {title:'The Duo',text:'One body built from components (movement, aim, weapons, health, team, hitboxes) plus swappable controllers, so two phones, a keyboard or a test bot can drive it. Tuning lives in editable resource files.'},
      {title:'Combat',text:'Head, body and leg hitboxes; spread that grows with movement and jumping; per-gun tracers; three guns with respawning pickups; a sniper scope and short spawn protection.'},
      {title:'The Pit',text:'A three-level city block with a sniper in the open and a shotgun on each team’s porch, with sightlines checked so no spawn can be seen from a camping spot.'},
      {title:'Noir theme',text:'Black, white and grey with only red and blue saturated, one UI kit for every screen, and the same look ported to the React Native phone app.'},
      {title:'Homepage',text:'Served the approved poster-style homepage through a one-line, reversible Next.js rewrite, leaving the game’s API routes untouched.'},
    ],
    details:[
      {term:'Teamwork by design',text:'A scoped sniper is only perfect when the Runner stands still, so the Gunner has to tell the Runner to stop.'},
      {term:'Merged cleanly',text:'The first pull request added 46 new files and edited none of the teammates’ files, so it merged with no conflicts.'},
      {term:'Small jokes',text:'A headshot knocks the fedora off, and on death the coat empties and both raccoons tumble out.'},
    ],
    titles:{results:'How it fits together'},
    chart:{kind:'steps',title:'From phones to the screen',steps:['Each phone joins a lobby by code','Motion streams through the relay','The Godot game turns it into movement and aim','Both players drive one shared body','The website runs the small API the game and phones need'],note:'As described in the README.'},
    extra:{kind:'cards',title:'Two phones, one raccoon coat',items:[
      {title:'Runner',text:'Tilt to move, twist to sprint, flick to jump or crouch.'},
      {title:'Gunner',text:'Turn the phone to aim; fire, aim, reload and switch buttons.'},
    ],note:'Controls from the README.'},
    findings:[
      'A playable 2v2 match with phone controls and a keyboard practice mode, built over one weekend.',
      'My fork adds a contributions page, the hackathon journal, a snapshot of the website and a tidier folder layout, with the Godot smoke tests re-run.',
    ],
    files:[
      {path:'CONTRIBUTIONS.md',text:'what I built, with pictures and the pull requests behind it'},
      {path:'apps/game/',text:'the Godot game: the Duo, weapons, maps and menus'},
      {path:'apps/companion/',text:'the Expo / React Native phone controller'},
      {path:'docs/',text:'setup guide, protocol, the hackathon journal and the website snapshot'},
    ],
    credit:'Team project with Ryan Smith (repository owner), Aditya Pratap Singh, Brian Podolskiy and Kenneth Tran. Networking, the relay, motion sensing, the HUD and medkits were teammates’ work. Apache License 2.0.',
  },

  engineering: {
    kicker:'A collection of earlier work',
    tagline:'CAD and mechanical design, gathered into one collection.',
    overview:[
      'A collection of earlier CAD and mechanical-design work, including a Formula SAE nose cone, bearing, carabiner, Zen Garden table and 3D-printed mechanisms.',
    ],
    labels:{data:'Related experience'},
    data:[
      'ASME Design Team, January 2023 – May 2025: Team Lead for Chassis.',
      'Made By Design Lab, August 2023 – May 2025: multi-material 3D printing with Mosaic Palette and Chroma, including workflows, testing and a manual.',
    ],
    stats:[{label:'Works',value:String(engineeringWorks.length)},{label:'Focus',value:'CAD & 3D printing'}],
    tools:['CAD','SolidWorks','Fusion 360','3D printing'],
    titles:{results:'The works'},
    chart:{kind:'shelf',title:'Engineering work',items:engineeringWorks,note:'Eight CAD and fabrication projects.'},
    findings:[],
    repoNote:'This collection groups eight CAD and fabrication projects.',
  },

  aisafety: {
    kicker:'DS 320 term project · December 2026',
    tagline:'What do frontier AI labs report about AI risk?',
    overview:[
      'AI companies publish long safety reports when they release new models, but each company writes them differently, so they are hard to compare.',
      'This project combines those reports with the MIT AI Risk Repository, Epoch AI’s model database and reports from independent evaluators. It shows which risks each company reports on, which it leaves out, and how that changes over time, and it lets anyone search what every report says about a specific risk.',
    ],
    question:'Which AI risks does each company’s safety report actually cover, and how does that compare across companies, over time and with independent evaluators?',
    data:[
      '25 company safety reports (Anthropic, OpenAI, Google DeepMind, Meta, Moonshot) and 9 independent evaluator reports (METR, UK AISI, US CAISI and others).',
      'The MIT AI Risk Repository (version 4): 24 risk categories and 1,507 labeled example risks.',
      'Epoch AI model data: release date, open or closed weights and a capability score for each model.',
      '34 documents in total, about 2,900 PDF pages plus 7 web pages, split into 6,934 passages.',
    ],
    stats:[{label:'Reports',value:'34'},{label:'Models',value:'23'},{label:'Passages',value:'6,934'},{label:'Risk categories',value:'24'}],
    tools:['Python','Sentence embeddings (all-MiniLM-L6-v2)','Fuzzy entity matching','GitHub Pages'],
    method:[
      {title:'Split the reports',text:'Each PDF or web page is broken into paragraph-sized passages, keeping page numbers and removing tables of contents and reference lists.'},
      {title:'Match reports to models',text:'Fuzzy name matching within the same company, with a date check, links each report to its model in Epoch. All 34 reports matched.'},
      {title:'Label each passage',text:'Three methods (nearest MIT example risks, closest category definition and keywords) are combined by a small model trained on MIT’s labeled examples. Passages not about risk are labeled “unmapped”.'},
      {title:'Combine everything',text:'One table with each passage’s company, model, page, risk category, release date, capability score and whether it reports a measured result or a claim.'},
      {title:'Search and website',text:'A plain-English search over every passage, and a website with the coverage grid, cited summaries, incidents and a reading list.'},
    ],
    graphics:{
      overview:[{kind:'image',title:'Which risks each model’s report covers',src:aiSafetyCoverage,
        alt:'Heatmap with one row for each of 23 models from Anthropic, Google DeepMind, Meta AI, Moonshot and OpenAI, labeled with the report month, and one column for each of the 24 MIT risk subdomains. Darker blue cells mean a larger share of that model’s risk passages; small dots mark subdomains not found in the public report.',
        note:'Share of each model’s risk passages by MIT risk subdomain. A dot means not found in the public report, not that the company never tested for that risk.'}],
      method:[{kind:'steps',title:'From reports to a searchable coverage grid',steps:[
        'Split the reports into passages','Match each report to its model','Label each passage with a risk category','Combine everything in one table','Search and website',
      ]}],
    },
    chart:{kind:'image',title:'Breadth of risk coverage',src:aiSafetyBreadth,
      alt:'Two scatter plots of how many of the 24 MIT risk subdomains each model’s safety documentation covers, from 1 to 18: on the left against report date from April 2025 to late 2026, on the right against the Epoch Capabilities Index. Closed-weight models are blue circles; the open-weight Kimi models are orange squares near the bottom.',
      note:'Reports for closed-weight models cover 12.4 of the 24 categories on average; the open-weight Kimi reports cover 6.0.'},
    findings:[
      'The combined labeler scored 0.534 macro-F1 on MIT’s example risks, against 0.496 for the best single method (random guessing is about 0.04).',
      'Reports for closed-weight models cover 12.4 of the 24 risk categories on average; the open-weight Kimi reports cover 6.0.',
      'Longer reports cover more risks: Google’s short Gemini 3 cards cover 1 to 6 categories, while its 217-page Gemini 4 Argon report covers 15.',
      'Of 47 apparent gaps, only 23 held up after a second keyword and similarity search; the rest were labeling mistakes.',
      'METR’s reports on GPT-5 and o3 spend 71–76% of their risk discussion on autonomy and AI research risks, against 34–36% in OpenAI’s own reports.',
    ],
    limits:[
      'Accuracy numbers come from MIT’s examples, not a hand check of the reports themselves.',
      'Some categories are often mislabeled, such as model welfare and some cybersecurity tests.',
      '“Not found” only means not in the public report; it does not mean the company didn’t test for that risk.',
      'Coverage has not clearly grown over time, but with only 23 models this is weak evidence.',
    ],
    files:[
      {path:'pipeline/',text:'the working project: code, results, figures and instructions'},
      {path:'docs/',text:'the project website, built from the pipeline’s results and served with GitHub Pages'},
      {path:'scripts/collect.py, data/',text:'an earlier data-collection script that finds candidate report links'},
      {path:'Website (working demo)',text:'shlok1808.github.io/AI-Safety-Transparency: coverage by company, cited summaries, plain-English search, incidents and further reading'},
    ],
    credit:'Team project with Shlok Channawar, Adam Kungl, Adam Ul Haque Sayed, Michael McCarey, Nihal Ravindra and Victor Deni.',
  },

  kotc: {
    kicker:'Game development · Early prototype',
    tagline:'A basketball roguelike with animal athletes.',
    overview:[
      'An original single-player basketball roguelike in Godot, featuring anthropomorphic animal athletes, real-time half-court basketball, randomized progression and team-building synergies. “Run It Back” is the in-game working title.',
      'Development starts small on purpose: one chimp, one ball and a half-court, expanding only once the core basketball feels good. The current build is a continuous 3v3 chimp scrimmage played to 11.',
    ],
    question:'Can basketball itself stay mechanically satisfying while a roguelike layer adds recruitment, synergies and branching character development?',
    data:[
      'Half-court rules: first to 11 with ones and twos, a 14-second possession clock, and clearing the arc after a defensive rebound.',
      'Pass to take control of a teammate; call screens, box out, steal, block and dunk, with keyboard and controller support.',
      'The chimp is drawn as comic-style whole-body drawings on a 3D court, driven by a 15-bone camera-facing skeleton.',
    ],
    stats:[{label:'Engine',value:'Godot 4.7.2'},{label:'Format',value:'3v3 half-court'},{label:'Game to',value:'11'},{label:'Status',value:'Early prototype'}],
    tools:['Godot 4.7.2','GDScript','Blender','Automated Godot test scripts'],
    labels:{question:'Design goal',data:'What is in the prototype',method:'Building and testing',findings:'Current prototype',limits:'Still in development',files:'Explore the repository'},
    tabs:{results:'Gameplay & progress'},
    method:[
      {title:'Start small',text:'One chimp, one ball and a half-court, expanding only once the core basketball feels good.'},
      {title:'Comic-style animation',text:'Whole-body comic-style drawings on a 3D court, driven by a 15-bone camera-facing skeleton.'},
      {title:'Automated checks',text:'Godot scripts check movement, shots, dunk clearance, rules and full scripted games.'},
    ],
    graphics:{
      overview:[{kind:'image',title:'The 3v3 chimp scrimmage',src:kotcAttack,
        alt:'In-game screenshot of a 3v3 half-court scrimmage on an outdoor court beside a river and waterfall: six chimp players numbered 20, Blue in dark jerseys and Red in orange. The Blue ball handler sets up at the top of the key; the screen shows Blue ball, a 14-second possession clock, a 0–0 score and the controller buttons along the bottom.',
        note:'The current build: a continuous 3v3 chimp scrimmage played to 11.'}],
    },
    chart:{kind:'image',title:'On defense',src:kotcDunk,
      alt:'In-game screenshot: a Red chimp dunks at the rim while the Blue players are spread across the half-court. The screen reads Open dunk, and the controller hints along the bottom show the defensive actions: guard, switch, steal, block and box out.',
      note:'On defense the controls switch to guard, steal, block and box out.'},
    extra:{kind:'image',title:'Chimp #20 animation sheet',src:kotcSheet,
      alt:'Chimp #20 2D animation approval sheet titled Run It Back: a front, side and rear turnaround of the character, a large dribbling pose, and rows of frames for idle, walk, run, sprint, dribble moves, jumper, layups, dunk, pass, screen, defensive slide, steal, block, box out, rebound, landing and celebrate.',
      note:'The approved 2D animation sheet for chimp #20.'},
    findings:[
      'Playable 3v3 scrimmage with passing, screens, help defense, rebounds and a possession clock.',
      'Teammate and opponent AI run high screens, read mismatches and reset crowded second chances.',
      'Automated Godot scripts check movement, shots, dunk clearance, rules and full scripted games.',
    ],
    limits:[
      'Bot balance, difficulty and controller feel still need human playtesting.',
      'Some poses still change abruptly and some proportions vary between drawings.',
      'The roster, progression and roguelike systems are still being designed.',
    ],
    files:[
      {path:'design/',text:'vision, gameplay, character roster, roguelike systems and roadmap documents'},
      {path:'scripts/',text:'the Godot game scripts, including the 3v3 scrimmage, movement and the court camera'},
      {path:'tests/gameplay/',text:'automated Godot test scripts, including full scripted games, rules and dunk clearance'},
      {path:'development/HANDOFF.md',text:'the development log, with test results and open issues'},
    ],
  },

  // Golden-Gamer (private): README.md, HANDOFF.md, CHANGELOG.md, docs/architecture.md, docs/data_sources.md,
  // docs/ranking_methodology.md, docs/games/*.md, core.py and the test files. Personal scores and ranks stay out.
  goldgamer: {
    kicker:'Personal software · Working release',
    tagline:'Track progress toward Gold in every game.',
    overview:[
      'Golden Gamer (“Gold Gamer” in the app) is a local Python and SQLite app with a Chrome extension. It collects permitted gameplay results from MapTap, Krillion and PokéChess, keeps a dated history on the owner’s own machine, and shows how far each game is from a Gold rank.',
      'Its rank engine compares results only against real benchmark data, such as MapTap’s nightly score distribution, Krillion’s displayed daily percentile and PokéChess Elo buckets, and labels every estimate separately from observed facts.',
    ],
    question:'How close am I to Gold in each game, measured against real player populations rather than guesses?',
    data:[
      'MapTap: daily score and location CSV exports, plus the live profile calendar read by the extension.',
      'Krillion: the signed-in account cache and the game’s own displayed better-than percentage for each completed daily dive.',
      'PokéChess: ranked Elo history read with the owner’s own user ID, compared against the game’s server-wide Elo buckets.',
      'Personal records stay in an ignored local data folder and are never committed.',
    ],
    stats:[{label:'Games',value:'3'},{label:'Stack',value:'Python 3.13 · SQLite'},{label:'Python tests',value:'16'},{label:'Packages',value:'Standard library only'}],
    tools:['Python 3.13 (standard library)','SQLite','Plain JavaScript dashboard','Chrome extension (Manifest V3)','GitHub Actions CI'],
    labels:{question:'Question',data:'Data sources',method:'From game to rank',findings:'Current release',limits:'Limits',files:'Explore the repository'},
    tabs:{results:'Rank ladder'},
    method:[
      {title:'Collect',text:'The Chrome extension reads loaded game pages and account caches; a watcher imports MapTap CSV exports. It never automates gameplay or sends credentials.'},
      {title:'Store',text:'Results are normalized into SQLite with source snapshots kept separately, so repeat imports reconcile instead of duplicating.'},
      {title:'Compare',text:'Daily games use the mean of the last 20 matched daily percentiles, starting at 10 comparisons; PokéChess uses recent ranked Elo bounded by the server’s population buckets.'},
      {title:'Rank',text:'A universal ladder maps percentiles to tiers: Bronze 0, Silver 25, Gold 50, Platinum 70, Diamond 85, Master 95 and Grandmaster 99.'},
      {title:'Show',text:'A local dashboard shows each game’s comparison group, current and peak estimates, distance from Gold and dated rank history, with JSON export.'},
    ],
    // docs/ranking_methodology.md, "Universal ranking v1": inclusive lower bounds in percentile points.
    chart:{kind:'bars',title:'The universal rank ladder',items:[
      {label:'Bronze',value:0,text:'0 and up'},{label:'Silver',value:25,text:'25 and up'},{label:'Gold',value:50,text:'50 and up'},
      {label:'Platinum',value:70,text:'70 and up'},{label:'Diamond',value:85,text:'85 and up'},{label:'Master',value:95,text:'95 and up'},
      {label:'Grandmaster',value:99,text:'99 to 100'},
    ],max:100,note:'Lower bound of each tier, in percentile points against the game’s comparison data. Native Elo and daily scores stay unchanged.'},
    findings:[
      'Working release with verified MapTap, Krillion and PokéChess imports and a live local dashboard.',
      'Ranks appear only when enough matched comparisons exist; otherwise the game stays “pending”.',
      'A daily refresh runs the sync and benchmark update automatically on the original computer.',
    ],
    limits:[
      'Browser sync depends on the games’ current page and cache formats.',
      'No verified representative cohort yet, so percentiles describe the available comparison data, not all players.',
      'Krillion’s starting Gold label is provisional until ten matched days replace it.',
      'Runs locally only; no hosted version.',
    ],
    files:[
      {path:'app.py',text:'the local service: dashboard, CSV watcher and the extension’s loopback endpoint'},
      {path:'core.py',text:'SQLite schema (games, results, sync, benchmarks, ratings) and de-duplicated imports'},
      {path:'ranking.py',text:'benchmark-based rank estimates and their sample gates'},
      {path:'extension/',text:'the Chrome (Manifest V3) collector for MapTap and Krillion'},
      {path:'docs/ranking_methodology.md',text:'the universal ladder and each game’s comparison method'},
    ],
    repoNote:'The GitHub repository is private and requires access.',
  },
};
