// Operation: Valence Shadow — Original 3-Act Spy Campaign for Element Heist (Kolkata)
// Language setting (0=English, 1=বাংলা, 2=हिन्दी) covers onboarding, briefings, and help.

export const acts = [
  {
    id: 1,
    code: 'ACT I',
    title: 'The Erased Ledgers',
    range: [0, 4],
    summary:
      'Everyday chemical records across College Street and central Kolkata are being quietly scrubbed. Trace the first five tampers to identify the insider behind the sabotage.',
    climaxSpeaker: 'mira',
    climaxTitle: 'ACT I DECRYPTED · AGENT ALCHEMIST',
    climaxText:
      'Mira Sen: "We broke the cipher hidden across the first five cases! The tamper key belongs to Vikram Roy—codename Agent Alchemist—a former chief archivist selling forged civic inspection certificates. He has already dispatched decoy couriers to plant false files across eight towers. Track the red markers and expose his network!"',
  },
  {
    id: 2,
    code: 'ACT II',
    title: 'The Ion Syndicate',
    range: [5, 9],
    summary:
      'Vikram Roy is forging ionic purity ratios, shipping manifests, and Hooghly water logs. Follow the charge-balance trail to uncover his real target.',
    climaxSpeaker: 'anu',
    climaxTitle: 'ACT II DECRYPTED · BLACKOUT WARNING',
    climaxText:
      'Dr. Anu Chatterjee: "Look at the timestamps on the riverside neutralisation logs—the market forgeries were only funding! Vikram is preparing a targeted blackout at the backup galvanic cell archive to pull the master registry offline. Stop him before the grid drops!"',
  },
  {
    id: 3,
    code: 'ACT III',
    title: 'The Blackout Protocol',
    range: [10, 14],
    summary:
      'Vikram’s endgame is underway across tram substations, bridges, and electrochemistry vaults. Reconstruct the final five files and unmask the double agent.',
    climaxSpeaker: 'mira',
    climaxTitle: 'OPERATION COMPLETE · KOLKATA SECURED',
    climaxText:
      'Mira Sen: "Outstanding work, Agent! Cracking the sucrose isomer cipher exposed Vikram Roy’s alias inside the archive itself. Dr. Anu has restored all 118 element ledgers, Ravi’s courier network is back online, and Kolkata’s Atomic Archive is safe under your watch."',
  },
]

export const characters = {
  mira: {
    name: 'Mira Sen',
    role: 'Field Intelligence · College Street Desk',
    badge: 'MS',
    accent: '#58ffdc',
    bio: 'Investigative journalist turned encrypted field handler. Coordinates case routing and tracks Vikram Roy’s cipher trail.',
  },
  ravi: {
    name: 'Ravi Das',
    role: 'Street Courier & Informant',
    badge: 'RD',
    accent: '#ffc45e',
    bio: 'Knows every taxi lane, tram track, and tea stall from Shyambazar to Gariahat. Spots forged manifests before they hit the docks.',
  },
  anu: {
    name: 'Dr. Anu Chatterjee',
    role: 'Chief Archivist · Atomic Archive',
    badge: 'AC',
    accent: '#7dff9e',
    bio: 'Lead chemist safeguarding Kolkata’s 118-tower digital reference library. Verifies your recovered reaction models.',
  },
  vikram: {
    name: 'Vikram Roy · "Alchemist"',
    role: 'Rogue Former Archivist (Suspect)',
    badge: 'VR',
    accent: '#ff6670',
    bio: 'Brilliant ex-archivist who vanished with legacy keypad overrides. Rewrites ionic ratios and reaction logs to mask black-market swaps.',
  },
}

// Per-case story metadata: speaker, location beat, post-case story debrief, and clue unlocked
export const caseStory = [
  {
    speaker: 'mira',
    codename: 'DISPATCH 01 · COLLEGE STREET',
    debrief:
      'Dr. Anu confirms the erased gas log wasn’t a software glitch—someone used a legacy archivist badge at Carbon Tower.',
    clue: 'Legacy badge #04 used at Carbon F1 after midnight.',
  },
  {
    speaker: 'ravi',
    codename: 'DISPATCH 02 · CALCIUM PLAZA',
    debrief:
      'Ravi spotted a gloved courier dropping a brass token outside Calcium Tower. The same badge key hit two towers in one night.',
    clue: 'Courier brass token stamped with an inverted benzene ring.',
  },
  {
    speaker: 'anu',
    codename: 'DISPATCH 03 · ROOFTOP CONSERVATORY',
    debrief:
      'Dr. Anu notices a pattern: every wiped file hides a reaction involving carbon dioxide—someone is testing our detection speed.',
    clue: 'CO₂ archive entries were deleted in a timed 4-minute sweep.',
  },
  {
    speaker: 'ravi',
    codename: 'DISPATCH 04 · TRAM DEPOT',
    debrief:
      'Ravi intercepted an encrypted tram-yard memo signed "— V." Someone tried to conceal monsoon rail corrosion before inspection.',
    clue: 'Intercepted memo signed "— V." references forged inspection stamps.',
  },
  {
    speaker: 'mira',
    codename: 'DISPATCH 05 · HERITAGE QUARTER',
    debrief:
      'Mira matched "— V." to ex-archivist Vikram Roy ("Agent Alchemist"). He is running decoy couriers across eight towers right now!',
    clue: 'Suspect identified: Vikram Roy (Agent Alchemist).',
  },
  {
    speaker: 'ravi',
    codename: 'DISPATCH 06 · MARKET INSPECTORATE',
    debrief:
      'The forged salt ratio matches a shell warehouse near Salt Lake. Vikram is monetising tampered industrial quality records.',
    clue: 'Forged NaCl certificates traced to a Salt Lake shell firm.',
  },
  {
    speaker: 'anu',
    codename: 'DISPATCH 07 · HOOGHLY DOCKS',
    debrief:
      'Restoring the MgCl₂ subscript blocked an off-spec cargo shipment at the docks. Vikram’s syndicate just lost its biggest buyer.',
    clue: 'Dock manifest altered to disguise magnesium chloride shipments.',
  },
  {
    speaker: 'mira',
    codename: 'DISPATCH 08 · MARBLE ARCHIVE',
    debrief:
      'A metadata trace inside the CaCO₃ file reveals Vikram’s courier routed every forged certificate through Silver Tower.',
    clue: 'Syndicate relay signature points directly to Silver Tower.',
  },
  {
    speaker: 'ravi',
    codename: 'DISPATCH 09 · DARKROOM VAULT',
    debrief:
      'The darkened AgCl plate caught a reflection of Vikram’s keycard—he still has access to the riverside sensor network!',
    clue: 'Exposed AgCl plate reveals Vikram’s active riverside clearance.',
  },
  {
    speaker: 'anu',
    codename: 'DISPATCH 10 · HOOGHLY RIVERSIDE',
    debrief:
      'Dr. Anu warns the riverside sensor tamper is a diversion: Vikram’s real target is the Park Street power-cell archive!',
    clue: 'Blackout schematic detected in riverside sensor buffer.',
  },
  {
    speaker: 'ravi',
    codename: 'DISPATCH 11 · COPPER SUBSTATION',
    debrief:
      'By balancing the iron-copper displacement log, you exposed missing copper busbars stolen to build a rogue surge rig.',
    clue: 'Missing copper conductors tied to Vikram’s blackout rig.',
  },
  {
    speaker: 'anu',
    codename: 'DISPATCH 12 · PRESSURE RELAY',
    debrief:
      'Restoring the reversible equilibrium arrow triggered automatic safety interlocks—Vikram’s pressure bypass just failed!',
    clue: 'Safety interlocks restored across nitrogen-ammonia relays.',
  },
  {
    speaker: 'mira',
    codename: 'DISPATCH 13 · HOWRAH APPROACH',
    debrief:
      'The bridge CO₂ gas drop was Vikram’s final decoy while he slipped into the electrochemistry wing. Head straight for Zinc Tower!',
    clue: 'Decoy drop cleared; Vikram cornered near the backup cell vault.',
  },
  {
    speaker: 'vikram',
    codename: 'INTERCEPT 14 · THE LAST CELL',
    debrief:
      'Your zinc-copper cell restoration stabilised the grid and locked every exit! Only Vikram’s double-agent alias file remains.',
    clue: 'Backup galvanic grid stabilised; exit gates sealed.',
  },
  {
    speaker: 'mira',
    codename: 'FINAL DISPATCH 15 · MASTER REGISTRY',
    debrief:
      'Same formula, two different structures—cracking the sucrose isomer key unmasked Vikram Roy’s insider alias and closed Operation: Valence Shadow!',
    clue: 'Double-agent cipher broken; Operation: Valence Shadow closed.',
  },
]

export function actFor(index: number) {
  return acts.find((a) => index >= a.range[0] && index <= a.range[1]) || acts[0]
}

export function storyBeatForContact(
  roleIdx: number,
  doneCount: number,
  rescuedCount: number,
) {
  const lines = [
    // Mira
    doneCount === 0
      ? 'Welcome to Kolkata, Agent. Someone scrubbed our first Carbon ledger—crack Case 01 so we can pull their digital trail.'
      : doneCount < 5
        ? `We have ${doneCount}/5 Act I files decoded. Each cleared case tightens our trace on the insider tampering with the archive.`
        : doneCount < 10
          ? `Vikram Roy ("Alchemist") is behind the Ion Syndicate. ${rescuedCount}/8 rogue drops recovered—keep pushing through Act II!`
          : doneCount < 15
            ? 'We are in Act III—the Blackout Protocol. Finish the electrochemistry and isomer cases to shut Vikram down for good!'
            : 'Operation: Valence Shadow is complete! All 15 archive files are restored. Feel free to mentor a partner in Team Lab!',
    // Ravi
    doneCount < 5
      ? 'Keep an eye on the yellow Ambassador taxis—you can book a licensed ride anywhere in Kolkata, or hop on a bike if you’re in a rush.'
      : doneCount < 10
        ? 'Word at College Street tea stalls is Vikram’s couriers use red-flagged F1 floors. Grab a Cryo Stabilizer upgrade in Bag & Lab!'
        : doneCount < 15
          ? 'The tram depot lights flickered near dusk—Vikram’s blackout rig must be close. Stay sharp around Zinc and Copper towers!'
          : 'Every tea stall from Shyambazar to Gariahat is talking about how you saved the Atomic Archive, Agent!',
    // Dr. Anu
    doneCount < 5
      ? 'Remember: seal your first digital sample in a containment box before hunting the second, and check Exhibit cards for hints.'
      : doneCount < 10
        ? 'Charge balance is everything in Act II. Check cation and anion superscripts carefully—a first-try decode earns a Clean Analysis bonus!'
        : doneCount < 15
          ? 'In Act III, watch electron transfer, reversible equilibria, and structural isomers—Vikram hides his ciphers in subtle chemistry details.'
          : 'All 118 element towers are humming in sync again. Upper archive floors still hold bonus proton challenges if you want mastery!',
  ]
  return lines[roleIdx % 3]
}

// Tactical Field Upgrades (purchased in Bag & Lab with earned points)
export const UPGRADES = [
  {
    id: 'cryo',
    name: 'Cryo Stabilizer',
    desc: 'Extends active unsealed scanner countdown (+6s per tier).',
    costs: [120, 220, 340],
  },
  {
    id: 'boots',
    name: 'Kinetic Boots',
    desc: 'Boosts on-foot speed (+14% per tier) & sprint stamina.',
    costs: [150, 280],
  },
  {
    id: 'scrambler',
    name: 'Signal Scrambler',
    desc: 'Cuts patrol alert duration in half & grants free gate reveals.',
    costs: [180],
  },
]

// Dynamic Field Contracts (auto-completed bonus objectives during gameplay)
export const CONTRACTS = [
  {
    id: 'clean_solve',
    title: 'Clean Analysis',
    desc: 'Solve a solo lab challenge on the first try.',
    reward: 30,
    check: (s) => s.cleanSolves >= 1,
  },
  {
    id: 'speed_seal',
    title: 'Quick Containment',
    desc: 'Seal an unsealed sample with over 12s remaining.',
    reward: 25,
    check: (s) => s.fastSeals >= 1,
  },
  {
    id: 'informant_3',
    title: 'Street Network',
    desc: 'Verify 3 street contacts around Kolkata.',
    reward: 50,
    check: (s) => s.intel.length >= 3,
  },
  {
    id: 'scholar_2',
    title: 'Archive Scholar',
    desc: 'Decode 2 upper-floor atomic proton archives.',
    reward: 40,
    check: (s) => s.archives.length >= 2,
  },
  {
    id: 'act1_clear',
    title: 'Act I Operative',
    desc: 'Complete all 5 Act I cases (Classes 7–8).',
    reward: 75,
    check: (s) => [0, 1, 2, 3, 4].every((i) => s.done.includes(i)),
  },
  {
    id: 'act2_clear',
    title: 'Syndicate Breaker',
    desc: 'Complete all 5 Act II cases (Classes 9–10).',
    reward: 100,
    check: (s) => [5, 6, 7, 8, 9].every((i) => s.done.includes(i)),
  },
  {
    id: 'act3_clear',
    title: 'Kolkata Guardian',
    desc: 'Complete all 15 cases & close Operation: Valence Shadow.',
    reward: 150,
    check: (s) => s.done.length >= 15,
  },
]

export const dispatches = [
  [
    'A College Street vendor found two identical soda labels. One ledger erased the dissolved gas. Recover both records and identify what makes the water slightly acidic.',
    'কলেজ স্ট্রিটের এক বিক্রেতার সোডার খাতা থেকে গ্যাসের নাম মুছে গেছে। দুটি নমুনা সংগ্রহ করে বলো, জল সামান্য অম্লীয় হয় কেন।',
    'कॉलेज स्ट्रीट के सोडा विक्रेता के रिकॉर्ड से गैस का नाम मिट गया है। दोनों नमूने खोजो और बताओ कि पानी हल्का अम्लीय क्यों होता है।',
  ],
  [
    'A witness remembers a clear liquid turning cloudy. Match the two archive records and identify the evidence that scatters light.',
    'এক সাক্ষী বললেন, স্বচ্ছ দ্রবণ ঘোলা হয়ে গিয়েছিল। দুটি নমুনা মিলিয়ে খুঁজে বার করো কোন পদার্থ আলো ছড়ায়।',
    'गवाह ने एक साफ़ घोल को धुंधला होते देखा। दोनों रिकॉर्ड मिलाकर पता लगाओ कि कौन सा पदार्थ प्रकाश बिखेरता है।',
  ],
  [
    'The rooftop greenhouse lost its sunlight log. Rebuild the model and identify what a green leaf produces when light is available.',
    'ছাদের বাগান থেকে আলোর তথ্য হারিয়েছে। মডেলটি মিলিয়ে বলো আলো পেলে সবুজ পাতা কী তৈরি করে।',
    'छत के बगीचे से धूप का रिकॉर्ड गायब है। मॉडल पूरा करके बताओ कि रोशनी मिलने पर हरी पत्तियाँ क्या बनाती हैं।',
  ],
  [
    'A monsoon inspection found a reddish coating on the tram rails. Compare the archived metal and the gas from the air. Remember the rain.',
    'বর্ষায় ট্রামলাইনে লালচে আস্তরণ পড়েছে। ধাতু ও বাতাসের গ্যাসের তথ্য মিলিয়ে দেখো। বৃষ্টির কথাও মনে রেখো।',
    'बारिश के बाद ट्राम की पटरियों पर लाल परत मिली। धातु और हवा की गैस के रिकॉर्ड मिलाओ। नमी को भी याद रखो।',
  ],
  [
    'An old copper roof has changed colour. A courier calls it paint. Check whether years of damp air could explain the change.',
    'পুরনো তামার ছাদের রং পাল্টেছে। একজন বলছেন এটা রং করা। ভেজা বাতাসে এমন পরিবর্তন সম্ভব কি না যাচাই করো।',
    'ताँबे की पुरानी छत का रंग बदल गया। एक संदेशवाहक इसे पेंट मानता है। जाँचो कि नम हवा में ऐसा हो सकता है या नहीं।',
  ],
  [
    'The market inspector has two competing salt formulae. Recover the ion records and choose the ratio that leaves no net charge.',
    'বাজারের পরিদর্শক নুনের দুটি সংকেত পেয়েছেন। আয়নগুলির মোট আধান শূন্য করতে সঠিক অনুপাত বেছে নাও।',
    'बाज़ार निरीक्षक के पास नमक के दो सूत्र हैं। आयनों के कुल आवेश को शून्य करने वाला अनुपात चुनो।',
  ],
  [
    'A missing subscript has corrupted a shipment label. Compare the charge of magnesium with the charge on each chloride ion.',
    'চালানের সংকেত থেকে একটি সংখ্যা হারিয়েছে। ম্যাগনেশিয়াম ও প্রতিটি ক্লোরাইড আয়নের আধান তুলনা করো।',
    'लेबल के सूत्र से एक अंक मिट गया है। मैग्नीशियम और हर क्लोराइड आयन के आवेश की तुलना करो।',
  ],
  [
    'A marble sample arrived with a false chemical identity. Verify which neutral formula matches its two constituent ions.',
    'মার্বেলের নমুনায় ভুল সংকেত দেওয়া আছে। দুটি আয়ন মিলিয়ে সঠিক নিরপেক্ষ সংকেত খুঁজে বার করো।',
    'संगमरमर के नमूने पर गलत पहचान लिखी है। दोनों आयनों से बनने वाला उदासीन सूत्र खोजो।',
  ],
  [
    'A photographer stored a white deposit in a dark drawer. The archive says it changes in light. Identify the missing compound.',
    'এক চিত্রগ্রাহক সাদা অধঃক্ষেপটি অন্ধকারে রেখেছেন। আলোয় তার রং বদলায়। যৌগটির পরিচয় খুঁজে বার করো।',
    'एक फ़ोटोग्राफ़र ने सफ़ेद अवक्षेप अँधेरे में रखा है। रोशनी में रंग बदलता है। उस यौगिक को पहचानो।',
  ],
  [
    'The riverside sensor has lost its final reading. Reconstruct the ion balance by counting hydrogen and oxygen atoms on each side.',
    'নদীর ধারের সেন্সরের শেষ তথ্য হারিয়েছে। দুই পাশে হাইড্রোজেন ও অক্সিজেন পরমাণু গুনে দেখো।',
    'नदी किनारे के सेंसर की अंतिम रीडिंग मिट गई। दोनों तरफ़ हाइड्रोजन और ऑक्सीजन के परमाणु गिनो।',
  ],
  [
    'A witness saw a coating appear on an iron object. Follow the electron transfer to work out which metal was deposited.',
    'লোহার জিনিসে একটি আস্তরণ দেখা গেছে। ইলেকট্রনের আদানপ্রদান দেখে বলো কোন ধাতু জমেছিল।',
    'लोहे की वस्तु पर एक परत दिखाई दी। इलेक्ट्रॉनों के स्थानांतरण से पता लगाओ कि कौन सी धातु जमा हुई।',
  ],
  [
    'The courier drew a one-way arrow. Test the weak-base model and see why an equilibrium arrow belongs in the record.',
    'বার্তাবাহক একমুখী তির এঁকেছেন। দুর্বল ক্ষারের মডেলে কেন উভমুখী তির দরকার তা খুঁজে দেখো।',
    'संदेशवाहक ने एकतरफ़ा तीर बनाया। कमज़ोर क्षार के मॉडल में साम्य का तीर क्यों होना चाहिए, जाँचो।',
  ],
  [
    'The bridge monitor captured bubbles but no gas name. Track the proton transfer and identify the missing gas.',
    'সেতুর সেন্সরে বুদবুদ ধরা পড়েছে। প্রোটনের আদানপ্রদান দেখে গ্যাসটি চেনো।',
    'पुल के सेंसर ने बुलबुले दर्ज किए। प्रोटॉन स्थानांतरण से गैस को पहचानो।',
  ],
  [
    'The blackout erased a cell diagram. Find the metal that gives up electrons and reconstruct the overall cell reaction.',
    'বিদ্যুৎ চলে যাওয়ায় কোষের চিত্র মুছে গেছে। কোন ধাতু ইলেকট্রন ছাড়ে তা দেখে বিক্রিয়াটি সাজাও।',
    'बिजली जाने पर सेल का चित्र मिट गया। इलेक्ट्रॉन देने वाली धातु खोजकर पूरे सेल की अभिक्रिया बनाओ।',
  ],
  [
    'Two records share the same molecular formula. Identify both sugars to crack the final message and expose the double agent.',
    'দুটি শর্করার আণবিক সংকেত এক। শর্করা দুটিকে চিনে শেষ গোপন বার্তাটি উদ্ধার করো।',
    'दो शर्कराओं का आणविक सूत्र एक है। दोनों को पहचानकर अंतिम संदेश का रहस्य खोलो।',
  ],
]

export const onboarding = [
  'OPERATION: VALENCE SHADOW — Someone is erasing Kolkata’s Atomic Archive. Go undercover across 3 story acts, recover paired samples, upgrade your field kit, and unmask Agent Alchemist.',
  'অপারেশন ভ্যালেন্স শ্যাডো — কেউ কলকাতার অ্যাটমিক আর্কাইভের তথ্য মুছে দিচ্ছে। দুটি নমুনা খুঁজে প্রথমটি বাক্সে রাখো এবং ল্যাবে ধাঁধা সমাধান করে রহস্যের জট খোলো।',
  'ऑपरेशन वैलेंस शैडो — कोई कोलकाता के एटॉमिक आर्काइव के रिकॉर्ड मिटा रहा है। दो नमूने खोजो, पहला बॉक्स में रखो और लैब की पहेली हल करके एजेंट एल्केमिस्ट को बेनकाब करो।',
]

export const help = [
  'Read the gate prompt, take the lift and collect the sample. Seal the first in your free box. Open Bag & Lab with both samples. Hold Shift to sprint. All experiments are virtual.',
  'গেটের প্রশ্নের উত্তর দাও। লিফটে ঠিক তলায় গিয়ে নমুনা সংগ্রহ করো। প্রথমটিতে Seal in box চাপো। দ্বিতীয়টি নিয়ে Bag & Lab খোলো। সব পরীক্ষাই ভার্চুয়াল।',
  'गेट का सवाल हल करो। लिफ़्ट से सही मंज़िल पर जाकर नमूना लो। पहले के लिए Seal in box दबाओ। दूसरा मिलने पर Bag & Lab खोलो। सभी प्रयोग आभासी हैं।',
]

export function district(x, z) {
  return Math.hypot(x, z) < 35
    ? 'College Street'
    : z < -96
      ? 'Shyambazar'
      : x < -99
        ? 'Hooghly Riverside'
        : x > 104
          ? 'New Town'
          : z > 100
            ? 'Gariahat'
            : z < 0
              ? 'Salt Lake'
              : 'Park Street'
}

export interface MenuDish {
  id: string
  name: string
  desc: string
  price: number
  energy: number
  buffSec?: number
}

export interface ShopMenuInfo {
  category: string
  tagline: string
  dishes: MenuDish[]
}

export function shopMenu(shopIndex: number): ShopMenuInfo {
  if (shopIndex < 10) {
    return {
      category: 'KOLKATA BIRYANI & MUGHLAI HOUSE',
      tagline: 'Slow-cooked fragrant saffron rice, kebabs & rolls to power long field ops.',
      dishes: [
        {
          id: 'chai',
          name: 'Irani Cardamom Chai',
          desc: 'Hot spiced tea brewed with crushed elaichi',
          price: 5,
          energy: 16,
        },
        {
          id: 'roll',
          name: 'Double Egg Kathi Roll',
          desc: 'Flaky paratha wrapped with spiced egg, onion & lime',
          price: 12,
          energy: 32,
        },
        {
          id: 'kebab',
          name: 'Smoky Galouti Kebab',
          desc: 'Melt-in-mouth spiced skewers with mint chutney',
          price: 18,
          energy: 48,
          buffSec: 30,
        },
        {
          id: 'biryani',
          name: 'Kolkata Special Biryani (with Aloo)',
          desc: 'Signature aromatic basmati rice, golden potato & saffron',
          price: 28,
          energy: 72,
          buffSec: 50,
        },
        {
          id: 'feast',
          name: 'Royal Mughlai Thali & Firni',
          desc: 'Full operative recharge + chilled earthen-pot firni',
          price: 40,
          energy: 100,
          buffSec: 75,
        },
        {
          id: 'water',
          name: 'Chilled Clay-Pot Water',
          desc: 'Complimentary hydration for any working agent',
          price: 0,
          energy: 18,
        },
      ],
    }
  }
  if (shopIndex < 27) {
    return {
      category: 'HERITAGE CAFÉ & MISHTI HOUSE',
      tagline: 'Classic Kolkata sweets, cutlets & freshly brewed infusion coffee.',
      dishes: [
        {
          id: 'coffee',
          name: 'Infusion Black Coffee / Dab Sherbet',
          desc: 'Brisk intellectual pick-me-up from College Street',
          price: 5,
          energy: 16,
        },
        {
          id: 'rosogolla',
          name: 'Hot Spongy Rosogolla & Sandesh',
          desc: 'Fresh syrup-soaked classics straight from the cauldron',
          price: 10,
          energy: 28,
        },
        {
          id: 'cutlet',
          name: 'Crisp Kabiraji Cutlet',
          desc: 'Golden lacy-crusted Kolkata café favourite with kasundi',
          price: 16,
          energy: 44,
          buffSec: 30,
        },
        {
          id: 'doi',
          name: 'Baked Mishti Doi & Malai Chomchom',
          desc: 'Caramelised sweet yoghurt & rich saffron sweetmeat',
          price: 24,
          energy: 68,
          buffSec: 45,
        },
        {
          id: 'hightea',
          name: 'Heritage Grand High-Tea Platter',
          desc: 'Full energy restore + sustained field sprint boost',
          price: 35,
          energy: 100,
          buffSec: 70,
        },
        {
          id: 'water',
          name: 'Chilled Clay-Pot Water',
          desc: 'Complimentary hydration for any working agent',
          price: 0,
          energy: 18,
        },
      ],
    }
  }
  return {
    category: 'ROADSIDE STREET FOOD & CHAI STALL',
    tagline: 'Fast, piping-hot Kolkata street snacks to refuel right on the sidewalk.',
    dishes: [
      {
        id: 'bhaar',
        name: 'Bhaar-er Clay-Cup Masala Cha',
        desc: 'Steaming ginger tea served in an earthen terracotta cup',
        price: 4,
        energy: 15,
      },
      {
        id: 'phuchka',
        name: 'Tangy Phuchka & Jhalmuri Bowl',
        desc: 'Crisp tamarind-water spheres & mustard-oil puffed rice',
        price: 8,
        energy: 26,
      },
      {
        id: 'telebhaja',
        name: 'Crispy Singara & Telebhaja Plate',
        desc: 'Hot savoury puffs & golden battered evening snacks',
        price: 12,
        energy: 38,
      },
      {
        id: 'momo',
        name: 'Steamed Momos & Egg Roll Combo',
        desc: 'Spicy red chutney dumplings + street-style egg roll',
        price: 18,
        energy: 56,
        buffSec: 40,
      },
      {
        id: 'lassi',
        name: 'Special Mango Lassi & Snack Box',
        desc: 'Thick chilled mango yoghurt with savoury street box',
        price: 26,
        energy: 85,
        buffSec: 60,
      },
      {
        id: 'water',
        name: 'Chilled Clay-Pot Water',
        desc: 'Complimentary hydration for any working agent',
        price: 0,
        energy: 18,
      },
    ],
  }
}
