import { MOVIES_AND_ACTORS_PACK } from './questionPacks/moviesAndActors';
import { MUSIC_AND_SPORTS_PACK } from './questionPacks/musicAndSports';
import { TV_GAMES_TECH_POP_PACK } from './questionPacks/tvGamesTechPop';
import type { LightningQuestion, TriviaQuestion } from './types';

export const STANDARD_QUESTIONS: TriviaQuestion[] = [
  // CORE 10s TECH & APPS
  {
    id: 'core10_tech_ig_icon',
    category: '10s TECH & APPS',
    prompt: 'In May 2016, Instagram retired its classic brown Polaroid-style camera app icon in favor of what bold look?',
    options: [
      'A flat purple-magenta-coral-amber sunset gradient',
      'A monochrome black-and-white aperture',
      'A neon green pixel lens',
      'A brushed silver metallic shutter',
    ],
    correctIndex: 0,
    fact: 'The 2016 sunset gradient redesign shocked users at first, then became one of the most recognizable brand icons of the decade.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_tech_twitch_2011',
    category: '10s TECH & APPS',
    prompt: 'Spun off from Justin.tv in June 2011, which purple-branded livestreaming platform became the global hub for gaming creators?',
    options: ['Twitch', 'Mixer', 'Ustream', 'Vimeo Live'],
    correctIndex: 0,
    fact: 'Amazon acquired Twitch in 2014 for $970 million as livestreaming exploded into mainstream 2010s entertainment.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_tech_siri_2011',
    category: '10s TECH & APPS',
    prompt: 'Debuting built into the iPhone 4S in October 2011, what was Apple\'s voice-activated digital assistant called?',
    options: ['Siri', 'Cortana', 'Alexa', 'Bixby'],
    correctIndex: 0,
    fact: 'Millions immediately tested Siri by asking "What is the meaning of life?" and "Will you marry me?"',
    timeLimitSec: 15,
  },
  {
    id: 'core10_tech_uber_lyft',
    category: '10s TECH & APPS',
    prompt: 'Which ridesharing app—initially recognizable by giant furry pink mustaches strapped to drivers\' grilles—launched in 2012?',
    options: ['Lyft', 'Uber', 'Sidecar', 'Via'],
    correctIndex: 0,
    fact: 'Lyft eventually swapped the car-grille mustache for a glowing dashboard "Amp" beacon as rideshare apps reshaped city travel.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_tech_tiktok_merge',
    category: '10s TECH & APPS',
    prompt: 'In August 2018, ByteDance merged which hugely popular teen lip-sync app into TikTok for international users?',
    options: ['Musical.ly', 'Vine', 'Dubsmash', 'Triller'],
    correctIndex: 0,
    fact: 'Existing Musical.ly accounts migrated straight into TikTok, sparking its massive 2018–2019 surge.',
    timeLimitSec: 15,
  },

  // CORE 10s MEMES & VIRAL
  {
    id: 'core10_meme_nyan_cat',
    category: '10s MEMES & VIRAL',
    prompt: 'Which hypnotic 2011 YouTube meme featured a pixel-art cat with a Pop-Tart body flying through space leaving a rainbow trail?',
    options: ['Nyan Cat', 'Grumpy Cat', 'Keyboard Cat', 'Longcat'],
    correctIndex: 0,
    fact: 'Nyan Cat racked up over 50 million views in 2011 alone and inspired endless 10-hour endurance loops.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_meme_harlem_shake',
    category: '10s MEMES & VIRAL',
    prompt: 'In February 2013, which 30-second viral video craze started with one helmeted dancer before cutting to a whole room going wild on the bass drop?',
    options: ['Harlem Shake', 'Gangnam Style', 'Planking', 'Bottle Flip'],
    correctIndex: 0,
    fact: 'Powered by Baauer\'s trap track, the Harlem Shake briefly pushed the song to #1 after Billboard began counting YouTube streams.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_meme_distracted',
    category: '10s MEMES & VIRAL',
    prompt: 'Going viral in 2017, which stock-photo meme shows a man glancing back at another woman while his offended girlfriend stares at him?',
    options: ['Distracted Boyfriend', 'Hide the Pain Harold', 'Bad Luck Brian', 'Success Kid'],
    correctIndex: 0,
    fact: 'Shot by photographer Antonio Guillem in Spain, the photo became the decade\'s ultimate object-labeling meme template.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_meme_bottle_flip',
    category: '10s MEMES & VIRAL',
    prompt: 'In May 2016, a high school talent show clip of teenager Mike Senatore landing what trick sparked a worldwide cafeteria obsession?',
    options: ['Water bottle flipping', 'Cup stacking', 'Coin spinning', 'Pen tapping'],
    correctIndex: 0,
    fact: 'Half-filled plastic water bottles clattered across every school table on Earth throughout 2016 and 2017.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_meme_slang_fleek',
    category: '10s MEMES & VIRAL',
    prompt: 'Coined on Vine by Kayla Newman in 2014, which 2010s slang phrase meant your eyebrows—or outfit—looked flawless?',
    options: ['"On fleek"', '"All that"', '"Bussin"', '"Groovy"'],
    correctIndex: 0,
    fact: 'Alongside "YOLO," "lit," "lowkey," and "no shade," "on fleek" defined mid-2010s internet slang.',
    timeLimitSec: 15,
  },

  // CORE 10s MUSIC
  {
    id: 'core10_music_drake_hotline',
    category: '10s MUSIC',
    prompt: 'Drake\'s 2015 single "Hotline Bling" became a meme goldmine thanks to his awkward dad-dancing inside what kind of music video set?',
    options: [
      'Minimalist color-shifting glowing neon rooms',
      'A vintage 1950s bowling alley',
      'A snowy Swiss ski chalet',
      'A black-and-white subway train',
    ],
    correctIndex: 0,
    fact: 'Directed by Director X and inspired by artist James Turrell, the video also gave us the immortal two-panel Drake approval meme.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_music_ed_sheeran',
    category: '10s MUSIC',
    prompt: 'Powered by a bouncy tropical-house marimba groove, which 2017 Ed Sheeran smash became Spotify\'s most-streamed song of the 2010s?',
    options: ['Shape of You', 'Thinking Out Loud', 'Perfect', 'Photograph'],
    correctIndex: 0,
    fact: 'Ed Sheeran originally wrote "Shape of You" with Rihanna in mind before deciding to record it for his album "÷" (Divide).',
    timeLimitSec: 15,
  },
  {
    id: 'core10_music_lumineers',
    category: '10s MUSIC',
    prompt: 'Which 2012 folk-pop breakout by The Lumineers kicked off with infectious group shouts of "Ho!" and "Hey!"?',
    options: ['Ho Hey', 'Little Lion Man', 'Riptide', 'Home'],
    correctIndex: 0,
    fact: 'Acoustic stomp-clap indie folk from Mumford & Sons, The Lumineers, and Of Monsters and Men ruled early-2010s radio.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_music_coachella_hologram',
    category: '10s MUSIC',
    prompt: 'At Coachella 2012, Dr. Dre and Snoop Dogg shocked festivalgoers with a lifelike digital "hologram" performance of which late rap icon?',
    options: ['Tupac Shakur', 'The Notorious B.I.G.', 'Eazy-E', 'Aaliyah'],
    correctIndex: 0,
    fact: 'The Pepper\'s Ghost projection became one of the most-talked-about live festival spectacles of the 2010s.',
    timeLimitSec: 15,
  },

  // CORE 10s MOVIES, TV, GAMES, SPORTS
  {
    id: 'core10_movie_parasite_2019',
    category: '10s MOVIES',
    prompt: 'Bong Joon-ho\'s razor-sharp 2019 South Korean thriller "Parasite" won the Palme d\'Or at Cannes and centers on which struggling family?',
    options: ['The Kim family', 'The Park family', 'The Lee family', 'The Choi family'],
    correctIndex: 0,
    fact: 'Parasite premiered at Cannes in May 2019 to unanimous acclaim and became a global theatrical sensation that fall.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_tv_bird_box',
    category: '10s TV & STREAMING',
    prompt: 'In December 2018, which Sandra Bullock Netflix thriller sparked viral blindfolded-rowing memes across social media?',
    options: ['Bird Box', 'A Quiet Place', 'Annihilation', 'Cargo'],
    correctIndex: 0,
    fact: 'Netflix reported that over 45 million accounts streamed Bird Box within its first seven days.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_games_pubg_2017',
    category: '10s GAMES',
    prompt: 'Launching in 2017 and popularizing the "Winner Winner Chicken Dinner!" victory screen, what does PUBG stand for?',
    options: [
      'PlayerUnknown\'s Battlegrounds',
      'Players United Battle Grid',
      'Pro Ultimate Battleground',
      'Public Urban Battle Game',
    ],
    correctIndex: 0,
    fact: 'PUBG ignited the late-2010s 100-player battle royale boom across PC, consoles, and mobile.',
    timeLimitSec: 15,
  },
  {
    id: 'core10_sports_kobe_60',
    category: '10s SPORTS',
    prompt: 'In his final NBA game on April 13, 2016, Kobe Bryant stunned the Staples Center crowd by scoring how many points against the Utah Jazz?',
    options: ['60 points', '50 points', '45 points', '55 points'],
    correctIndex: 0,
    fact: 'Kobe closed his 20-year Lakers career with a vintage fourth-quarter comeback and signed off: "Mamba out."',
    timeLimitSec: 15,
  },
  {
    id: 'core10_world_world_cup_2014',
    category: '10s SCIENCE & WORLD',
    prompt: 'In the shocking 2014 FIFA World Cup semifinal in Belo Horizonte, Germany stunned host nation Brazil by what unforgettable score?',
    options: ['7–1', '5–0', '6–2', '4–0'],
    correctIndex: 0,
    fact: 'Germany scored four goals in just six first-half minutes, setting a new Twitter record for a single live sporting event.',
    timeLimitSec: 15,
  },

  ...MOVIES_AND_ACTORS_PACK,
  ...MUSIC_AND_SPORTS_PACK,
  ...TV_GAMES_TECH_POP_PACK,
];

export const AUDIO_CHALLENGE_QUESTIONS: TriviaQuestion[] = [
  {
    id: 'audio10_stomp_clap',
    category: 'AUDIO CHALLENGE',
    prompt: 'HO! HEY! Foot-stomping bass drums, crisp handclaps, and bright strummed acoustic chords scream which early-2010s wave?',
    options: [
      'Early-2010s Stomp-Clap Indie Folk',
      '1980s Hair-Metal Power Ballads',
      'Late-90s Boy Band Eurodance',
      'Classical Baroque Harpsichord',
    ],
    correctIndex: 0,
    fact: 'From 2010 to 2014, suspenders-and-banjo stomp-clap anthems filled coffee shops, movie trailers, and festival fields!',
    audioClip: 'stomp_clap_indie',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_marimba_ring',
    category: 'AUDIO CHALLENGE',
    prompt: 'CHECK YOUR POCKET! This instantly recognizable bright marimba chime loop echoed everywhere as what 2010s default sound?',
    options: [
      'The Classic Smartphone Marimba Ringtone',
      'A 1970s Rotary Telephone Bell',
      'A Subway Emergency Brake Alarm',
      'A Vintage Arcade Pinball Tilt',
    ],
    correctIndex: 0,
    fact: 'Hearing that brisk marimba pattern in a quiet theater or lecture hall made half the room check their smartphones at once!',
    audioClip: 'marimba_smartphone_tone',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_app_ping',
    category: 'AUDIO CHALLENGE',
    prompt: 'DOUBLE-TAP ALERT! Crisp rising tri-tone chimes, bubbly pop-pings, and a subtle buzz defined which 2010s daily habit?',
    options: [
      '2010s Smartphone Texts & Social App Notifications',
      'A 1990s Dial-Up Fax Handshake',
      'A Bowling Alley Pinsetter Reset',
      'A Shortwave Weather Morse Code Feed',
    ],
    correctIndex: 0,
    fact: 'Tri-tones, swoosh-sent chimes, and buzzing lock-screen alerts became the nonstop soundtrack of the smartphone era!',
    audioClip: 'app_notification_chime',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_trap_hats',
    category: 'AUDIO CHALLENGE',
    prompt: 'TURN UP THE SUB! Rattling 32nd-note hi-hat rolls, booming 808 slides, and moody bell keys defined which dominant 2010s genre?',
    options: [
      '2010s Trap & SoundCloud Hip-Hop',
      'Acoustic Campfire Bluegrass',
      '1960s Surf-Rock Instrumental',
      'Smooth Elevator Bossanova',
    ],
    correctIndex: 0,
    fact: 'From Atlanta studios to SoundCloud bedrooms, skittering hi-hat triplets and sub-shaking 808s reshaped 2010s pop and rap!',
    audioClip: 'trap_hi_hat_loop',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_br_lobby',
    category: 'AUDIO CHALLENGE',
    prompt: 'WHERE WE DROPPIN\'? Pulsing heroic synth arps, crisp electronic drums, and a triumphant chord build fit which late-2010s gaming craze?',
    options: [
      'A Late-2010s Battle Royale Lobby Theme',
      'A Silent-Film Organ Improvisation',
      'A Guided Meditation Singing Bowl',
      'A Country Line-Dance Fiddle Reel',
    ],
    correctIndex: 0,
    fact: 'Squadding up with friends in a glowing lobby before jumping from a flying bus was peak 2017–2019 late-night gaming!',
    audioClip: 'battle_royale_lobby',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_bedroom_pop',
    category: 'AUDIO CHALLENGE',
    prompt: 'LO-FI SUNSET! Warbly chorus-drenched electric guitar chords and a lazy dusty beat nail which late-2010s indie sound?',
    options: [
      'Late-2010s Bedroom Pop & Lo-Fi Indie',
      'Speed-Metal Double-Kick Thrash',
      'Stadium Marching-Band Brass',
      '1940s Big-Band Swing Jazz',
    ],
    correctIndex: 0,
    fact: 'Armed with laptop DAWs, chorus pedals, and YouTube algorithm playlists, DIY bedroom pop artists broke out worldwide!',
    audioClip: 'bedroom_pop_chorus',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_sandbox_chime',
    category: 'AUDIO CHALLENGE',
    prompt: 'DON\'T MINE AT NIGHT! Gentle reverb-soaked piano notes and warm wooden block chimes evoke which iconic 2010s sandbox game?',
    options: [
      'A Calm Block-Building Sandbox World',
      'A High-Speed Street Racing Arcade',
      'A Live Breaking-News Sports Ticker',
      'A Heavy Industrial Factory Siren',
    ],
    correctIndex: 0,
    fact: 'Minimalist ambient piano melodies turning sunset block-building into pure serenity became one of the 2010s\' most nostalgic scores!',
    audioClip: 'sandbox_block_chime',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_edm_drop',
    category: 'AUDIO CHALLENGE',
    prompt: 'HANDS UP AT THE MAIN STAGE! An accelerating snare roll rising into massive pumping supersaws screams which 2010s boom?',
    options: [
      '2010s Big-Room EDM & Music Festivals',
      'Unplugged Coffeehouse Spoken Word',
      'Traditional Irish Tin-Whistle Folk',
      'Solo Classical Cello Concerto',
    ],
    correctIndex: 0,
    fact: 'Glowing wristbands, confetti cannons, and euphoric 128 BPM supersaw drops packed festival main stages from 2011 to 2016!',
    audioClip: 'edm_festival_drop',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_trop_house',
    category: 'AUDIO CHALLENGE',
    prompt: 'SUMMER PLAYLIST! Bouncy sunlit marimba plucks, airy pan-flute synths, and relaxed 105 BPM beats defined which mid-2010s chart trend?',
    options: [
      'Mid-2010s Tropical House Pop',
      'Early-90s Grunge Feedback Rock',
      'Opera Soprano Aria',
      '8-Bit Dungeon Boss Chiptune',
    ],
    correctIndex: 0,
    fact: 'From 2015 to 2017, breezy tropical-house plucks turned chill poolside beats into global Top 40 radio smashes!',
    audioClip: 'tropical_house_pluck',
    timeLimitSec: 20,
  },
  {
    id: 'audio10_dubstep_wobble',
    category: 'AUDIO CHALLENGE',
    prompt: 'WAIT FOR THE DROP! Half-time 140 BPM drums exploding into aggressive LFO-modulated "wub-wub" growl bass nail which early-2010s craze?',
    options: [
      'Early-2010s Dubstep & Wobble Bass Drops',
      '1950s Doo-Wop Street Corner Harmony',
      'Ambient Rainstorm Sleep Track',
      'Bossa-Nova Elevator Lounge',
    ],
    correctIndex: 0,
    fact: 'From gaming montages to blockbuster trailers, heavy LFO wobble bass drops shook every laptop subwoofer from 2010 to 2013!',
    audioClip: 'dubstep_wobble_bass',
    timeLimitSec: 20,
  },
];

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks N standard questions with strong category diversity across all 2010s topics.
 */
function pickBalancedStandardQuestions(count: number): TriviaQuestion[] {
  const byCat = new Map<string, TriviaQuestion[]>();
  for (const q of shuffle(STANDARD_QUESTIONS)) {
    const list = byCat.get(q.category) ?? [];
    list.push(q);
    byCat.set(q.category, list);
  }

  const picked: TriviaQuestion[] = [];
  const categories = shuffle(Array.from(byCat.keys()));

  while (picked.length < count) {
    let addedAny = false;
    for (const cat of categories) {
      if (picked.length >= count) break;
      const bucket = byCat.get(cat);
      if (bucket && bucket.length > 0) {
        picked.push(bucket.pop()!);
        addedAny = true;
      }
    }
    if (!addedAny) break;
  }

  return shuffle(picked);
}

/**
 * Builds a fresh 12-question run: 9 category-balanced shuffled standard 2010s trivia questions
 * plus 3 shuffled special Audio Clip Challenge rounds at slots 4, 8, and 11 (1-based).
 */
export function buildRunDeck(): TriviaQuestion[] {
  const standard = pickBalancedStandardQuestions(9);
  const audio = shuffle(AUDIO_CHALLENGE_QUESTIONS).slice(0, 3);

  const deck: TriviaQuestion[] = [
    standard[0],
    standard[1],
    standard[2],
    audio[0],
    standard[3],
    standard[4],
    standard[5],
    audio[1],
    standard[6],
    standard[7],
    audio[2],
    standard[8],
  ];

  return deck.map((q) => {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const mixed = shuffle(indexed);
    const newCorrect = mixed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
    return {
      ...q,
      options: [mixed[0].text, mixed[1].text, mixed[2].text, mixed[3].text],
      correctIndex: newCorrect,
    };
  });
}

export const LIGHTNING_QUESTIONS: LightningQuestion[] = [
  // 10s TECH & APPS
  {
    id: 'lt10_ig_year',
    prompt: 'Year Instagram launched on iOS?',
    options: ['2010', '2012', '2014', '2011'],
    correctIndex: 0,
  },
  {
    id: 'lt10_vine_len',
    prompt: 'Max video length on Vine?',
    options: ['6 seconds', '15 seconds', '10 seconds', '30 seconds'],
    correctIndex: 0,
  },
  {
    id: 'lt10_ipad_year',
    prompt: 'Year Apple launched the first iPad?',
    options: ['2010', '2011', '2012', '2013'],
    correctIndex: 0,
  },
  {
    id: 'lt10_airpods_year',
    prompt: 'Year Apple unveiled original AirPods?',
    options: ['2016', '2014', '2018', '2019'],
    correctIndex: 0,
  },
  {
    id: 'lt10_snap_logo',
    prompt: 'Mascot on Snapchat\'s yellow icon?',
    options: ['A ghost', 'A camera', 'A bird', 'A lightning bolt'],
    correctIndex: 0,
  },
  {
    id: 'lt10_twitter_280',
    prompt: 'Twitter\'s doubled character limit (2017)?',
    options: ['280', '240', '300', '200'],
    correctIndex: 0,
  },
  {
    id: 'lt10_siri_phone',
    prompt: 'First iPhone to include Siri (2011)?',
    options: ['iPhone 4S', 'iPhone 5', 'iPhone 6', 'iPhone 4'],
    correctIndex: 0,
  },
  {
    id: 'lt10_twitch_buyer',
    prompt: 'Tech giant that bought Twitch in 2014?',
    options: ['Amazon', 'Google', 'Microsoft', 'Apple'],
    correctIndex: 0,
  },
  {
    id: 'lt10_tiktok_prev',
    prompt: 'App merged into TikTok in 2018?',
    options: ['Musical.ly', 'Vine', 'Periscope', 'Kik'],
    correctIndex: 0,
  },
  {
    id: 'lt10_spotify_recap',
    prompt: 'Spotify\'s viral year-end stats recap?',
    options: ['Wrapped', 'Rewind', 'Replay', 'Flashback'],
    correctIndex: 0,
  },

  // 10s MEMES & VIRAL
  {
    id: 'lt10_dress_real',
    prompt: 'Actual color of 2015\'s viral Dress?',
    options: ['Black and blue', 'White and gold', 'Green and pink', 'Red and silver'],
    correctIndex: 0,
  },
  {
    id: 'lt10_doge_breed',
    prompt: 'Dog breed in the 2013 Doge meme?',
    options: ['Shiba Inu', 'Corgi', 'Pug', 'Husky'],
    correctIndex: 0,
  },
  {
    id: 'lt10_yanny_pair',
    prompt: '2018 audio debate: Yanny or ___?',
    options: ['Laurel', 'Lauren', 'Darren', 'Warren'],
    correctIndex: 0,
  },
  {
    id: 'lt10_ice_bucket',
    prompt: '2014 Ice Bucket Challenge charity cause?',
    options: ['ALS', 'Red Cross', 'UNICEF', 'WWF'],
    correctIndex: 0,
  },
  {
    id: 'lt10_nyan_snack',
    prompt: 'Pastry body of 2011\'s Nyan Cat?',
    options: ['Pop-Tart', 'Waffle', 'Donut', 'Pancake'],
    correctIndex: 0,
  },
  {
    id: 'lt10_fidget_year',
    prompt: 'Peak year of the fidget spinner craze?',
    options: ['2017', '2012', '2014', '2019'],
    correctIndex: 0,
  },
  {
    id: 'lt10_yolo_means',
    prompt: '2011 acronym YOLO stands for "You Only ___ Once"?',
    options: ['Live', 'Laugh', 'Love', 'Look'],
    correctIndex: 0,
  },
  {
    id: 'lt10_area51_run',
    prompt: 'Anime sprint hyped for Area 51 (2019)?',
    options: ['Naruto run', 'Goku dash', 'Pikachu hop', 'Sonic roll'],
    correctIndex: 0,
  },

  // 10s MOVIES & ACTORS
  {
    id: 'lt10_frozen_song',
    prompt: 'Elsa\'s 2013 power ballad in "Frozen"?',
    options: ['Let It Go', 'How Far I\'ll Go', 'Remember Me', 'Into the Unknown'],
    correctIndex: 0,
  },
  {
    id: 'lt10_wakanda_hero',
    prompt: 'Marvel hero who rules Wakanda (2018)?',
    options: ['Black Panther', 'Doctor Strange', 'Ant-Man', 'Falcon'],
    correctIndex: 0,
  },
  {
    id: 'lt10_leo_oscar',
    prompt: 'Film that won Leo DiCaprio his 2016 Oscar?',
    options: ['The Revenant', 'Inception', 'Django Unchained', 'The Great Gatsby'],
    correctIndex: 0,
  },
  {
    id: 'lt10_get_out_dir',
    prompt: 'Director of 2017\'s "Get Out"?',
    options: ['Jordan Peele', 'Ari Aster', 'Ryan Coogler', 'Damien Chazelle'],
    correctIndex: 0,
  },
  {
    id: 'lt10_endgame_year',
    prompt: 'Year "Avengers: Endgame" hit theaters?',
    options: ['2019', '2018', '2017', '2016'],
    correctIndex: 0,
  },
  {
    id: 'lt10_katniss_dist',
    prompt: 'Katniss Everdeen\'s district in Hunger Games?',
    options: ['District 12', 'District 1', 'District 9', 'District 4'],
    correctIndex: 0,
  },
  {
    id: 'lt10_spiderverse_hero',
    prompt: 'Teen hero of "Into the Spider-Verse" (2018)?',
    options: ['Miles Morales', 'Ben Reilly', 'Miguel O\'Hara', 'Flash Thompson'],
    correctIndex: 0,
  },
  {
    id: 'lt10_john_wick_star',
    prompt: 'Actor who plays John Wick (2014)?',
    options: ['Keanu Reeves', 'Tom Hardy', 'Liam Neeson', 'Idris Elba'],
    correctIndex: 0,
  },

  // 10s MUSIC
  {
    id: 'lt10_psy_hit',
    prompt: 'PSY\'s billion-view 2012 YouTube smash?',
    options: ['Gangnam Style', 'Gentleman', 'Despacito', 'Harlem Shake'],
    correctIndex: 0,
  },
  {
    id: 'lt10_taylor_pop',
    prompt: 'Taylor Swift\'s 2014 synth-pop album?',
    options: ['1989', 'Red', 'Speak Now', 'Lover'],
    correctIndex: 0,
  },
  {
    id: 'lt10_lil_nas_hit',
    prompt: 'Lil Nas X\'s 19-week #1 smash in 2019?',
    options: ['Old Town Road', 'Panini', 'Sunflower', 'Bad Guy'],
    correctIndex: 0,
  },
  {
    id: 'lt10_adele_2011',
    prompt: 'Adele\'s mega-selling 2011 album?',
    options: ['21', '25', '19', '30'],
    correctIndex: 0,
  },
  {
    id: 'lt10_uptown_singer',
    prompt: 'Vocalist on Mark Ronson\'s "Uptown Funk"?',
    options: ['Bruno Mars', 'Pharrell', 'The Weeknd', 'Justin Timberlake'],
    correctIndex: 0,
  },
  {
    id: 'lt10_billie_hit',
    prompt: 'Billie Eilish\'s #1 hit of 2019?',
    options: ['Bad Guy', 'Royals', 'Truth Hurts', 'Sucker'],
    correctIndex: 0,
  },
  {
    id: 'lt10_daft_punk_hit',
    prompt: 'Daft Punk & Pharrell\'s 2013 funk hit?',
    options: ['Get Lucky', 'Starboy', 'Happy', 'Blurred Lines'],
    correctIndex: 0,
  },
  {
    id: 'lt10_kendrick_pulitzer',
    prompt: 'Kendrick Lamar\'s Pulitzer-winning 2017 album?',
    options: ['DAMN.', 'Section.80', 'Views', 'Astroworld'],
    correctIndex: 0,
  },

  // 10s TV & GAMES
  {
    id: 'lt10_stranger_town',
    prompt: 'Indiana town in "Stranger Things"?',
    options: ['Hawkins', 'Pawnee', 'Riverdale', 'Derry'],
    correctIndex: 0,
  },
  {
    id: 'lt10_mando_baby',
    prompt: '2019 nickname for "The Mandalorian"\'s Child?',
    options: ['Baby Yoda', 'Mini Luke', 'Little Boba', 'Tiny Mace'],
    correctIndex: 0,
  },
  {
    id: 'lt10_got_network',
    prompt: 'Network that aired "Game of Thrones"?',
    options: ['HBO', 'AMC', 'FX', 'Showtime'],
    correctIndex: 0,
  },
  {
    id: 'lt10_pokego_year',
    prompt: 'Summer "Pokémon GO" took over the world?',
    options: ['2016', '2014', '2018', '2015'],
    correctIndex: 0,
  },
  {
    id: 'lt10_switch_year',
    prompt: 'Year Nintendo launched the Switch?',
    options: ['2017', '2015', '2019', '2016'],
    correctIndex: 0,
  },
  {
    id: 'lt10_fortnite_bus',
    prompt: 'Flying vehicle players jump from in Fortnite?',
    options: ['Battle Bus', 'Drop Train', 'Sky Van', 'Loot Plane'],
    correctIndex: 0,
  },
  {
    id: 'lt10_flappy_bird',
    prompt: 'Viral 2014 tap-to-fly green-pipe mobile game?',
    options: ['Flappy Bird', 'Angry Birds', 'Fruit Ninja', 'Subway Surfers'],
    correctIndex: 0,
  },
  {
    id: 'lt10_minecraft_buyer',
    prompt: 'Company that bought Minecraft in 2014?',
    options: ['Microsoft', 'Sony', 'Nintendo', 'EA'],
    correctIndex: 0,
  },

  // 10s SPORTS & WORLD
  {
    id: 'lt10_cubs_2016',
    prompt: 'Ended a 108-year MLB drought in 2016?',
    options: ['Chicago Cubs', 'Red Sox', 'Dodgers', 'Mets'],
    correctIndex: 0,
  },
  {
    id: 'lt10_cavs_star',
    prompt: 'Led the Cavs\' 3–1 Finals comeback in 2016?',
    options: ['LeBron James', 'Kevin Durant', 'James Harden', 'Kobe Bryant'],
    correctIndex: 0,
  },
  {
    id: 'lt10_rio_gymnast',
    prompt: 'Won 4 gymnastics golds at Rio 2016?',
    options: ['Simone Biles', 'Aly Raisman', 'Shawn Johnson', 'Nastia Liukin'],
    correctIndex: 0,
  },
  {
    id: 'lt10_raptors_2019',
    prompt: 'Won the 2019 NBA Championship?',
    options: ['Toronto Raptors', 'Warriors', 'Bucks', 'Celtics'],
    correctIndex: 0,
  },
  {
    id: 'lt10_black_hole_yr',
    prompt: 'Year of the first direct black hole photo?',
    options: ['2019', '2012', '2015', '2017'],
    correctIndex: 0,
  },
  {
    id: 'lt10_pluto_shape',
    prompt: 'Shape spotted on Pluto by New Horizons (2015)?',
    options: ['A heart', 'A star', 'A smiley face', 'A ring'],
    correctIndex: 0,
  },
];

/**
 * Builds a shuffled rapid-fire deck for the 10-second Lightning Round,
 * randomizing both question order and option order.
 */
export function buildLightningDeck(): LightningQuestion[] {
  return shuffle(LIGHTNING_QUESTIONS).map((q) => {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const mixed = shuffle(indexed);
    const newCorrect = mixed.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3;
    return {
      ...q,
      options: [mixed[0].text, mixed[1].text, mixed[2].text, mixed[3].text],
      correctIndex: newCorrect,
    };
  });
}
