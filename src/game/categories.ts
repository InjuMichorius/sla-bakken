import type { Language } from '@/i18n/translations';

/**
 * Themed word banks. Kies je in de setup een categorie, dan slaat het spel de
 * handmatige woordinvoer over en vult het de pot automatisch uit deze lijsten.
 *
 * De lijsten worden lokaal gebundeld (geen netwerk/API nodig): dat is snel,
 * werkt offline en houdt het spel onafhankelijk van externe diensten.
 *
 * Houd de woorden schoon en in kleine letters, net als de gewone woordenbank.
 */
export type WordCategoryId = 'animals' | 'food' | 'house' | 'nature' | 'transport' | 'clothes';

export const WORD_CATEGORY_IDS: WordCategoryId[] = [
  'animals',
  'food',
  'house',
  'nature',
  'transport',
  'clothes',
];

export function isWordCategoryId(value: unknown): value is WordCategoryId {
  return typeof value === 'string' && (WORD_CATEGORY_IDS as string[]).includes(value);
}

export const CATEGORY_WORDS: Record<WordCategoryId, Record<Language, string[]>> = {
  animals: {
    nl: [
      'hond', 'kat', 'paard', 'koe', 'varken', 'schaap', 'kip', 'eend', 'konijn', 'muis',
      'rat', 'vos', 'hert', 'beer', 'wolf', 'leeuw', 'tijger', 'olifant', 'giraffe', 'zebra',
      'aap', 'kangoeroe', 'panda', 'kameel', 'nijlpaard', 'neushoorn', 'slang', 'kikker', 'pad', 'vis',
      'haai', 'walvis', 'dolfijn', 'octopus', 'krab', 'kreeft', 'spin', 'bij', 'mier', 'vlinder',
      'mus', 'uil', 'arend', 'pinguïn', 'ijsbeer', 'eekhoorn', 'egel', 'vleermuis', 'schildpad', 'krokodil',
    ],
    en: [
      'dog', 'cat', 'horse', 'cow', 'pig', 'sheep', 'chicken', 'duck', 'rabbit', 'mouse',
      'rat', 'fox', 'deer', 'bear', 'wolf', 'lion', 'tiger', 'elephant', 'giraffe', 'zebra',
      'monkey', 'kangaroo', 'panda', 'camel', 'hippo', 'rhino', 'snake', 'frog', 'toad', 'fish',
      'shark', 'whale', 'dolphin', 'octopus', 'crab', 'lobster', 'spider', 'bee', 'ant', 'butterfly',
      'sparrow', 'owl', 'eagle', 'penguin', 'polar bear', 'squirrel', 'hedgehog', 'bat', 'turtle', 'crocodile',
    ],
    de: [
      'hund', 'katze', 'pferd', 'kuh', 'schwein', 'schaf', 'huhn', 'ente', 'kaninchen', 'maus',
      'ratte', 'fuchs', 'hirsch', 'bär', 'wolf', 'löwe', 'tiger', 'elefant', 'giraffe', 'zebra',
      'affe', 'känguru', 'panda', 'kamel', 'nilpferd', 'nashorn', 'schlange', 'frosch', 'kröte', 'fisch',
      'hai', 'wal', 'delfin', 'oktopus', 'krabbe', 'hummer', 'spinne', 'biene', 'ameise', 'schmetterling',
      'spatz', 'eule', 'adler', 'pinguin', 'eisbär', 'eichhörnchen', 'igel', 'fledermaus', 'schildkröte', 'krokodil',
    ],
    fr: [
      'chien', 'chat', 'cheval', 'vache', 'cochon', 'mouton', 'poulet', 'canard', 'lapin', 'souris',
      'rat', 'renard', 'cerf', 'ours', 'loup', 'lion', 'tigre', 'éléphant', 'girafe', 'zèbre',
      'singe', 'kangourou', 'panda', 'chameau', 'hippopotame', 'rhinocéros', 'serpent', 'grenouille', 'crapaud', 'poisson',
      'requin', 'baleine', 'dauphin', 'poulpe', 'crabe', 'homard', 'araignée', 'abeille', 'fourmi', 'papillon',
      'moineau', 'hibou', 'aigle', 'pingouin', 'ours polaire', 'écureuil', 'hérisson', 'chauve-souris', 'tortue', 'crocodile',
    ],
  },

  food: {
    nl: [
      'brood', 'kaas', 'boter', 'melk', 'koffie', 'thee', 'suiker', 'zout', 'peper', 'honing',
      'jam', 'ei', 'soep', 'pasta', 'rijst', 'aardappel', 'friet', 'pizza', 'hamburger', 'worst',
      'ham', 'appel', 'banaan', 'aardbei', 'sinaasappel', 'druif', 'citroen', 'peer', 'perzik', 'kers',
      'watermeloen', 'ananas', 'mango', 'chocolade', 'koekje', 'taart', 'ijs', 'tomaat', 'komkommer', 'wortel',
      'ui', 'champignon', 'paprika', 'boon', 'mais',
    ],
    en: [
      'bread', 'cheese', 'butter', 'milk', 'coffee', 'tea', 'sugar', 'salt', 'pepper', 'honey',
      'jam', 'egg', 'soup', 'pasta', 'rice', 'potato', 'fries', 'pizza', 'hamburger', 'sausage',
      'ham', 'apple', 'banana', 'strawberry', 'orange', 'grape', 'lemon', 'pear', 'peach', 'cherry',
      'watermelon', 'pineapple', 'mango', 'chocolate', 'cookie', 'cake', 'ice cream', 'tomato', 'cucumber', 'carrot',
      'onion', 'mushroom', 'bell pepper', 'bean', 'corn',
    ],
    de: [
      'brot', 'käse', 'butter', 'milch', 'kaffee', 'tee', 'zucker', 'salz', 'pfeffer', 'honig',
      'marmelade', 'ei', 'suppe', 'nudeln', 'reis', 'kartoffel', 'pommes', 'pizza', 'hamburger', 'wurst',
      'schinken', 'apfel', 'banane', 'erdbeere', 'orange', 'traube', 'zitrone', 'birne', 'pfirsich', 'kirsche',
      'wassermelone', 'ananas', 'mango', 'schokolade', 'keks', 'torte', 'eis', 'tomate', 'gurke', 'karotte',
      'zwiebel', 'pilz', 'paprika', 'bohne', 'mais',
    ],
    fr: [
      'pain', 'fromage', 'beurre', 'lait', 'café', 'thé', 'sucre', 'sel', 'poivre', 'miel',
      'confiture', 'œuf', 'soupe', 'pâtes', 'riz', 'pomme de terre', 'frites', 'pizza', 'hamburger', 'saucisse',
      'jambon', 'pomme', 'banane', 'fraise', 'orange', 'raisin', 'citron', 'poire', 'pêche', 'cerise',
      'pastèque', 'ananas', 'mangue', 'chocolat', 'biscuit', 'gâteau', 'glace', 'tomate', 'concombre', 'carotte',
      'oignon', 'champignon', 'poivron', 'haricot', 'maïs',
    ],
  },

  house: {
    nl: [
      'huis', 'deur', 'raam', 'muur', 'vloer', 'plafond', 'dak', 'trap', 'keuken', 'badkamer',
      'slaapkamer', 'woonkamer', 'tuin', 'garage', 'tafel', 'stoel', 'bank', 'bed', 'kast', 'kussen',
      'deken', 'spiegel', 'lamp', 'klok', 'tapijt', 'gordijn', 'bord', 'kom', 'vork', 'mes',
      'lepel', 'glas', 'pan', 'oven', 'koelkast', 'wasmachine', 'stofzuiger', 'bezem', 'emmer', 'sleutel',
      'kachel', 'televisie', 'telefoon', 'computer',
    ],
    en: [
      'house', 'door', 'window', 'wall', 'floor', 'ceiling', 'roof', 'stairs', 'kitchen', 'bathroom',
      'bedroom', 'living room', 'garden', 'garage', 'table', 'chair', 'couch', 'bed', 'closet', 'pillow',
      'blanket', 'mirror', 'lamp', 'clock', 'carpet', 'curtain', 'plate', 'bowl', 'fork', 'knife',
      'spoon', 'glass', 'pan', 'oven', 'fridge', 'washing machine', 'vacuum cleaner', 'broom', 'bucket', 'key',
      'heater', 'television', 'telephone', 'computer',
    ],
    de: [
      'haus', 'tür', 'fenster', 'wand', 'boden', 'decke', 'dach', 'treppe', 'küche', 'badezimmer',
      'schlafzimmer', 'wohnzimmer', 'garten', 'garage', 'tisch', 'stuhl', 'sofa', 'bett', 'schrank', 'kissen',
      'bettdecke', 'spiegel', 'lampe', 'uhr', 'teppich', 'vorhang', 'teller', 'schüssel', 'gabel', 'messer',
      'löffel', 'glas', 'pfanne', 'ofen', 'kühlschrank', 'waschmaschine', 'staubsauger', 'besen', 'eimer', 'schlüssel',
      'heizung', 'fernseher', 'telefon', 'computer',
    ],
    fr: [
      'maison', 'porte', 'fenêtre', 'mur', 'sol', 'plafond', 'toit', 'escalier', 'cuisine', 'salle de bain',
      'chambre', 'salon', 'jardin', 'garage', 'table', 'chaise', 'canapé', 'lit', 'armoire', 'oreiller',
      'couverture', 'miroir', 'lampe', 'horloge', 'tapis', 'rideau', 'assiette', 'bol', 'fourchette', 'couteau',
      'cuillère', 'verre', 'poêle', 'four', 'réfrigérateur', 'machine à laver', 'aspirateur', 'balai', 'seau', 'clé',
      'radiateur', 'télévision', 'téléphone', 'ordinateur',
    ],
  },

  nature: {
    nl: [
      'boom', 'bloem', 'gras', 'blad', 'tak', 'bos', 'berg', 'heuvel', 'vallei', 'rivier',
      'meer', 'zee', 'oceaan', 'strand', 'duin', 'rots', 'steen', 'zand', 'aarde', 'modder',
      'regen', 'sneeuw', 'wind', 'storm', 'wolk', 'zon', 'maan', 'ster', 'regenboog', 'bliksem',
      'donder', 'ijs', 'vuur', 'vulkaan', 'woestijn', 'eiland', 'grot', 'waterval', 'vijver', 'veld',
      'weide', 'paddenstoel', 'mos', 'varen', 'cactus', 'tulp', 'roos', 'zonnebloem', 'eik', 'den',
    ],
    en: [
      'tree', 'flower', 'grass', 'leaf', 'branch', 'forest', 'mountain', 'hill', 'valley', 'river',
      'lake', 'sea', 'ocean', 'beach', 'dune', 'rock', 'stone', 'sand', 'earth', 'mud',
      'rain', 'snow', 'wind', 'storm', 'cloud', 'sun', 'moon', 'star', 'rainbow', 'lightning',
      'thunder', 'ice', 'fire', 'volcano', 'desert', 'island', 'cave', 'waterfall', 'pond', 'field',
      'meadow', 'mushroom', 'moss', 'cactus', 'tulip', 'rose', 'sunflower', 'oak', 'pine',
    ],
    de: [
      'baum', 'blume', 'gras', 'blatt', 'zweig', 'wald', 'berg', 'hügel', 'tal', 'fluss',
      'see', 'meer', 'ozean', 'strand', 'düne', 'felsen', 'stein', 'sand', 'erde', 'schlamm',
      'regen', 'schnee', 'wind', 'sturm', 'wolke', 'sonne', 'mond', 'stern', 'regenbogen', 'blitz',
      'donner', 'eis', 'feuer', 'vulkan', 'wüste', 'insel', 'höhle', 'wasserfall', 'teich', 'feld',
      'wiese', 'pilz', 'moos', 'farn', 'kaktus', 'tulpe', 'rose', 'sonnenblume', 'eiche', 'kiefer',
    ],
    fr: [
      'arbre', 'fleur', 'herbe', 'feuille', 'branche', 'forêt', 'montagne', 'colline', 'vallée', 'rivière',
      'lac', 'mer', 'océan', 'plage', 'dune', 'rocher', 'pierre', 'sable', 'terre', 'boue',
      'pluie', 'neige', 'vent', 'tempête', 'nuage', 'soleil', 'lune', 'étoile', 'arc-en-ciel', 'éclair',
      'tonnerre', 'glace', 'feu', 'volcan', 'désert', 'île', 'grotte', 'cascade', 'étang', 'champ',
      'prairie', 'champignon', 'mousse', 'fougère', 'cactus', 'tulipe', 'rose', 'tournesol', 'chêne', 'pin',
    ],
  },

  transport: {
    nl: [
      'auto', 'fiets', 'motor', 'bus', 'trein', 'tram', 'metro', 'taxi', 'vrachtwagen', 'bestelwagen',
      'tractor', 'scooter', 'skateboard', 'step', 'boot', 'schip', 'zeilboot', 'veerboot', 'vliegtuig', 'helikopter',
      'raket', 'ballon', 'onderzeeboot', 'kano', 'slee', 'ambulance', 'brandweerwagen', 'politieauto', 'racewagen', 'limousine',
      'jeep', 'camper', 'caravan', 'tank', 'bulldozer', 'graafmachine', 'hijskraan', 'rolstoel',
    ],
    en: [
      'car', 'bicycle', 'motorcycle', 'bus', 'train', 'tram', 'subway', 'taxi', 'truck', 'van',
      'tractor', 'scooter', 'skateboard', 'kick scooter', 'boat', 'ship', 'sailboat', 'ferry', 'airplane', 'helicopter',
      'rocket', 'balloon', 'submarine', 'canoe', 'sled', 'ambulance', 'fire truck', 'police car', 'race car', 'limousine',
      'jeep', 'camper', 'caravan', 'tank', 'bulldozer', 'excavator', 'crane', 'wheelchair',
    ],
    de: [
      'auto', 'fahrrad', 'motorrad', 'bus', 'zug', 'straßenbahn', 'u-bahn', 'taxi', 'lastwagen', 'lieferwagen',
      'traktor', 'roller', 'skateboard', 'tretroller', 'boot', 'schiff', 'segelboot', 'fähre', 'flugzeug', 'hubschrauber',
      'rakete', 'ballon', 'u-boot', 'kanu', 'schlitten', 'krankenwagen', 'feuerwehrauto', 'polizeiauto', 'rennwagen', 'limousine',
      'jeep', 'wohnmobil', 'wohnwagen', 'panzer', 'bulldozer', 'bagger', 'kran', 'rollstuhl',
    ],
    fr: [
      'voiture', 'vélo', 'moto', 'bus', 'train', 'tram', 'métro', 'taxi', 'camion', 'camionnette',
      'tracteur', 'scooter', 'skateboard', 'trottinette', 'bateau', 'navire', 'voilier', 'ferry', 'avion', 'hélicoptère',
      'fusée', 'ballon', 'sous-marin', 'canoë', 'traîneau', 'ambulance', 'camion de pompiers', 'voiture de police', 'voiture de course', 'limousine',
      'jeep', 'camping-car', 'caravane', 'char', 'bulldozer', 'excavatrice', 'grue', 'fauteuil roulant',
    ],
  },

  clothes: {
    nl: [
      'broek', 'shirt', 't-shirt', 'trui', 'vest', 'jas', 'regenjas', 'rok', 'jurk', 'overhemd',
      'sok', 'schoen', 'laars', 'sandaal', 'slipper', 'pet', 'hoed', 'muts', 'sjaal', 'handschoen',
      'riem', 'das', 'bril', 'zonnebril', 'horloge', 'oorbel', 'ketting', 'ring', 'armband', 'tas',
      'rugzak', 'koffer', 'paraplu', 'pyjama', 'zwembroek', 'badpak', 'ondergoed', 'zakdoek',
    ],
    en: [
      'pants', 'shirt', 't-shirt', 'sweater', 'vest', 'coat', 'raincoat', 'skirt', 'dress', 'blouse',
      'sock', 'shoe', 'boot', 'sandal', 'slipper', 'cap', 'hat', 'beanie', 'scarf', 'glove',
      'belt', 'tie', 'glasses', 'sunglasses', 'watch', 'earring', 'necklace', 'ring', 'bracelet', 'bag',
      'backpack', 'suitcase', 'umbrella', 'pajamas', 'swimsuit', 'bikini', 'underwear', 'handkerchief',
    ],
    de: [
      'hose', 'hemd', 't-shirt', 'pullover', 'weste', 'mantel', 'regenmantel', 'rock', 'kleid', 'bluse',
      'socke', 'schuh', 'stiefel', 'sandale', 'pantoffel', 'kappe', 'hut', 'mütze', 'schal', 'handschuh',
      'gürtel', 'krawatte', 'brille', 'sonnenbrille', 'uhr', 'ohrring', 'halskette', 'ring', 'armband', 'tasche',
      'rucksack', 'koffer', 'regenschirm', 'pyjama', 'badehose', 'badeanzug', 'unterwäsche', 'taschentuch',
    ],
    fr: [
      'pantalon', 'chemise', 't-shirt', 'pull', 'gilet', 'manteau', 'imperméable', 'jupe', 'robe', 'chemisier',
      'chaussette', 'chaussure', 'botte', 'sandale', 'chausson', 'casquette', 'chapeau', 'bonnet', 'écharpe', 'gant',
      'ceinture', 'cravate', 'lunettes', 'lunettes de soleil', 'montre', 'boucle d\'oreille', 'collier', 'bague', 'bracelet', 'sac',
      'sac à dos', 'valise', 'parapluie', 'pyjama', 'maillot de bain', 'bikini', 'sous-vêtements', 'mouchoir',
    ],
  },
};

export function categoryWords(id: WordCategoryId, language: Language): string[] {
  return CATEGORY_WORDS[id]?.[language] ?? [];
}
