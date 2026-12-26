# Brief : générateur de motifs pour perles à eau

## 1. Objectif

Créer une application web gratuite et open source qui transforme en motif compatible Aquabeads :

1. une **image quelconque** (photo, dessin, logo) ;
2. un **pixel art existant**, en respectant sa grille d'origine.

L'utilisateur obtient un motif à l'écran, une version imprimable à l'échelle 1:1 et la liste des perles nécessaires.

Public : parents, enfants accompagnés et amateurs de loisirs créatifs. L'outil sera partagé avec la communauté via GitHub Pages.

## 2. Contraintes

- Site 100 % statique : aucun serveur, aucun compte, aucune clé d'API.
- Les images sont traitées dans le navigateur et ne sont jamais envoyées ailleurs. Aucun traceur.
- Utilisable sur téléphone, tablette et ordinateur.
- Interface en français, avec les textes regroupés dans un fichier pour faciliter les traductions.
- Nom de projet distinct de la marque, sans logo ni visuel officiel. Mention visible : « Outil non officiel, sans lien avec le fabricant d'Aquabeads ».
- Aucun personnage ou visuel sous licence dans les exemples fournis.

## 3. Stack proposée

- TypeScript + Vite, sans framework d'interface sauf besoin justifié.
- Canvas pour lire les images, SVG pour afficher et imprimer le motif.
- Vitest pour les tests.
- GitHub Actions pour les tests et le déploiement sur GitHub Pages.
- Licence MIT.

La logique de conversion est faite de fonctions pures, séparées de l'interface et testables seules.

## 4. Données de la plaque et des perles

Plaque de référence : 26 rangées **en quinconce**, 22 perles sur les rangées longues.

| Donnée | Valeur | Fiabilité |
|---|---|---|
| Rangées | 26 | Confirmé par l'utilisateur |
| Rangées 1, 3, 5… | 22 perles | Confirmé par l'utilisateur et deux sources |
| Rangées 2, 4, 6… | 21 perles, décalées d'un demi-pas à droite | Deux sources [1][2] |
| Total | 13 × 22 + 13 × 21 = **559 perles** | Calculé, concorde avec [2] |
| Pas horizontal | **5,0 mm** | Mesuré sur le gabarit [1] |
| Pas vertical | **5 × √3 / 2 ≈ 4,33 mm** | Calculé : les perles se touchent et forment des triangles équilatéraux. Concorde avec la hauteur du cadre de [1] |
| Diamètre d'une perle | **5 mm** | Valeur courante des perles à eau ; non publiée par le fabricant dans les sources consultées |
| Surface couverte | 110 × 113,3 mm | Calculé |

Sources :

- [1] Gabarit A4 de Chris Juby, à imprimer à 100 % : https://chrisjuby.com/projects/design-your-own-aquabeads-template/
- [2] Dépôt `janowak/aquabeads-skill` (code sous licence MIT) : https://github.com/janowak/aquabeads-skill

Dans le code, calculer le pas vertical (`pasXmm * Math.sqrt(3) / 2`) au lieu de l'écrire en dur, avec une correction possible dans les réglages. [2] utilise un rapport de 0,9 au lieu de 0,866 : ne pas le reprendre.

Contrôle lors du premier test d'impression : 108,3 mm entre les centres de la première et de la dernière rangée.

### Palette de départ

30 couleurs **approximatives**, reprises de [2] (conserver l'attribution et la notice MIT). Ce ne sont pas des valeurs officielles : les marquer `provisoire: true` et les rendre modifiables.

| Id | Nom | Hexadécimal |
|---|---|---|
| `white` | Blanc | `#FAFAF7` |
| `cream` | Beige | `#F6E3B4` |
| `light_yellow` | Jaune clair | `#FFF07A` |
| `yellow` | Jaune | `#FFD21F` |
| `light_orange` | Orange clair | `#FFB04A` |
| `orange` | Orange | `#FF7A1A` |
| `dark_orange` | Orange foncé | `#E2461B` |
| `red` | Rouge | `#D91E2A` |
| `dark_red` | Bordeaux | `#8E1426` |
| `pink` | Rose | `#FF8FB1` |
| `light_pink` | Rose clair | `#FFC9D9` |
| `magenta` | Magenta | `#E0338A` |
| `purple` | Violet | `#7B3FB0` |
| `lavender` | Lavande | `#B79CE6` |
| `dark_blue` | Bleu foncé | `#1E3A8A` |
| `blue` | Bleu | `#2F6FE0` |
| `light_blue` | Bleu clair | `#7EC8F2` |
| `turquoise` | Turquoise | `#1FBFB8` |
| `dark_green` | Vert foncé | `#1E7A3A` |
| `green` | Vert | `#4CAF2E` |
| `light_green` | Vert clair | `#A6D93B` |
| `olive` | Olive | `#7D8B2A` |
| `light_brown` | Marron clair | `#C08A55` |
| `brown` | Marron | `#6B3A1E` |
| `dark_brown` | Marron foncé | `#3E2112` |
| `light_grey` | Gris clair | `#C9CCD1` |
| `grey` | Gris | `#8A8F98` |
| `black` | Noir | `#1C1C1E` |
| `gold` | Doré | `#D4A82A` |
| `silver` | Argenté | `#B8BEC6` |

Modèles de données :

```ts
interface Plaque {
  id: string;
  nom: string;
  lignes: number;                 // 26
  perlesRangeeLongue: number;     // 22 : rangées 1, 3, 5…
  perlesRangeeCourte: number;     // 21 : rangées 2, 4, 6…
  decalageRangeeCourte: number;   // 0.5 (en pas horizontal)
  pasXmm: number;
  pasYmm: number;
  diametrePerleMm: number;
  provisoire: boolean;
}

interface CouleurPerle {
  id: string;
  nom: string;
  hex: string;
  symbole: string; // lisible sans la couleur
  provisoire: boolean;
}

interface Motif {
  version: 1;
  couleursSource: { id: string; hex: string }[]; // couleurs pures, étape 1
  correspondance: Record<string, { perleId: string | null; verrouillee: boolean }>; // étape 2, clé = id de couleur source
  plaqueId: string;
  plaquesX: number;
  plaquesY: number;
  // une entrée par rangée, de longueur variable (22 ou 21 pour une plaque)
  rangees: (string | null)[][]; // id de couleur source, null = pas de perle
  // retouches perle par perle, prioritaires sur la correspondance ; clé = "rangée,colonne"
  retouches: Record<string, string | null>; // id de perle, null = perle retirée
}
```

## 5. Fonctions de la première version

### 5.1 Import

- Fichier, glisser-déposer ou collage ; formats PNG, JPEG, WebP et GIF (première image).
- Choix du mode : « Image » ou « Pixel art ».
- Zones transparentes = cases vides. Option pour retirer un fond uni.

### 5.2 Mode Image

- Recadrage, puis choix de la taille en perles ou en nombre de plaques.
- Réduction par moyenne de zone, calculée en RVB linéaire.
- Réglages de luminosité, contraste et saturation, avec aperçu immédiat.
- Nombre maximal de couleurs réglable.
- Tramage désactivé par défaut : il produit des perles isolées, peu lisibles à cette taille.
- Option de nettoyage des perles isolées.

### 5.3 Mode Pixel art

- Détection automatique de la taille des cases et du décalage de la grille.
- Grille détectée affichée par-dessus l'image, corrigeable à la main (taille de case et décalage X/Y).
- Une seule couleur par case : couleur dominante de la zone centrale, pour ignorer les bords flous et les artefacts JPEG.
- **Aucun rééchantillonnage par défaut : 1 pixel d'origine = 1 perle**, avec les adaptations au quinconce de la section 5.6.
- Si le motif dépasse la plaque, proposer plusieurs plaques ou un recadrage. Ne jamais réduire sans le dire.

### 5.4 Couleurs : deux étapes séparées

**Étape 1, couleurs pures.** Le motif est placé sur la plaque avec les couleurs de l'image, sans tenir compte des perles.

- Mode Pixel art : couleurs d'origine conservées telles quelles. Seules les variantes quasi identiques (artefacts JPEG) sont regroupées, avec un seuil réglable.
- Mode Image : réduction à N couleurs par regroupement dans OKLab, N réglable.
- Ce rendu peut être affiché et exporté en PNG tel quel.

**Étape 2, correspondance avec les perles.** Un tableau relie chaque couleur pure à une couleur de perle.

- Proposition automatique : la perle la plus proche dans OKLab, parmi les couleurs que l'utilisateur a cochées.
- Chaque ligne affiche la couleur pure, la perle proposée, l'écart et le nombre de perles. Un écart important est signalé.
- Chaque ligne est modifiable à la main, et peut aussi donner « pas de perle ». Un choix manuel est verrouillé : un nouveau calcul automatique ne l'écrase pas.
- Si une perle verrouillée est ensuite décochée, demander un remplacement.
- Si deux couleurs pures donnent la même perle, le signaler : un contour ou une ombre peut disparaître. Proposer la perle disponible suivante, sans l'imposer.
- Changer de palette ne relance que l'étape 2 : la géométrie et les couleurs pures ne bougent pas.
- Une correspondance peut être enregistrée et réutilisée pour une série de motifs.

**Affichage :** bascule « Couleurs pures / Perles », avec comparaison côte à côte.

La légende et l'impression 1:1 utilisent les perles. Ajout et modification de couleurs de perles personnalisées possibles.

### 5.5 Éditeur

- Les retouches se font avec des couleurs de perles et survivent à un changement de correspondance.
- Crayon, gomme, pipette, remplissage, annuler/rétablir.
- Zoom et déplacement, y compris au doigt.
- Affichage au choix : perles rondes, symboles ou les deux.

### 5.6 Passage d'une grille carrée au quinconce

C'est le point central du projet : un pixel art est carré, la plaque ne l'est pas.

- **Position d'une perle** (rangée `r` et colonne `c` à partir de 0) : `x = (c + 0,5 × (r mod 2)) × pasX` ; `y = r × pasY`.
- **Mode Image :** échantillonner la couleur autour du centre réel de chaque perle, jamais sur une grille carrée décalée ensuite. Les proportions sont alors conservées.
- **Mode Pixel art, deux options avec aperçu côte à côte :**
  - *Fidèle aux pixels* (par défaut) : 1 pixel = 1 perle, une rangée sur deux décalée. Tous les détails restent, mais le motif est environ 13 % moins haut et les verticales ondulent.
  - *Fidèle aux proportions* : le dessin est rééchantillonné aux centres des perles. La forme est juste, mais des détails d'un pixel peuvent changer.
- **Largeur :** jusqu'à 21 pixels, tout tient. À 22 pixels, le dernier pixel des rangées courtes n'a pas de trou : le signaler et montrer les pixels perdus. Permettre de décaler le motif d'une rangée ou d'une colonne.
- **Plusieurs plaques côte à côte :** chaque rangée courte laisse un trou manquant à la jonction. Afficher ces perles comme « à ajouter à l'assemblage » et les compter dans la légende. En hauteur, 26 étant pair, l'alternance continue sans rupture.
- **Éditeur :** le remplissage utilise les 6 voisines d'une perle, pas 4.

### 5.7 Sortie

- Impression à l'échelle 1:1 en A4, avec une règle de contrôle de 50 mm et la consigne « Imprimer à 100 %, sans ajustement à la page ».
- Motif sur plusieurs plaques : une plaque par page si elle tient, sinon découpage avec repères, plus un plan d'assemblage numéroté.
- Option miroir.
- Légende avec symbole, nom et nombre de perles par couleur, plus le total.
- Export PNG, et sauvegarde/réouverture du motif en JSON.

## 6. Hors périmètre de la première version

Comptes, galerie en ligne, partage de motifs entre utilisateurs, génération d'images par IA, application native.

## 7. Critères d'acceptation

- [ ] Un pixel art de 16 × 16 agrandi 20 fois, en PNG, converti en mode « Fidèle aux pixels », redonne exactement 16 × 16 perles et les bonnes couleurs.
- [ ] Le même, enregistré en JPEG, donne le même résultat, au besoin après correction manuelle de la grille.
- [ ] La plaque de référence comporte 559 emplacements, avec des rangées de 22 et 21 en alternance.
- [ ] Un cercle converti en mode Image garde ses proportions sur papier (± 1 perle).
- [ ] Un motif de 22 pixels de large signale les pixels perdus sur les rangées courtes.
- [ ] Une couleur décochée n'apparaît jamais dans le rendu « Perles ».
- [ ] En mode Pixel art, le rendu « Couleurs pures » d'un PNG contient exactement les couleurs d'origine, avec un seuil de regroupement à 0.
- [ ] Changer de palette ne modifie ni les couleurs pures ni les correspondances verrouillées encore disponibles.
- [ ] Deux couleurs pures associées à la même perle déclenchent un avertissement.
- [ ] Le total de la légende est égal au nombre d'emplacements non vides, perles de jonction comprises.
- [ ] Sur papier, la règle de contrôle mesure 50 mm (± 0,5 mm).
- [ ] Exporter puis rouvrir un fichier JSON redonne un motif identique.
- [ ] Aucune requête réseau ne part lors de l'import ou de la conversion.
- [ ] Le motif reste lisible en noir et blanc grâce aux symboles.
- [ ] Le site fonctionne depuis un sous-dossier GitHub Pages (`/nom-du-depot/`).

## 8. Étapes

S'arrêter après chaque étape pour validation.

1. **Socle** : projet, configuration des plaques et couleurs, tests, déploiement.
2. **Pixel art** : import, détection de grille, rendu en couleurs pures, puis tableau de correspondance avec les perles.
3. **Sortie** : impression 1:1, légende, exports. Test réel avec une plaque et des perles.
4. **Image** : recadrage, réduction, réglages.
5. **Éditeur** : retouches, annuler/rétablir, plusieurs plaques.
6. **Publication** : README avec captures, licence, guide pour proposer une palette ou une plaque.

## 9. Première consigne pour Claude Code

> Lis BRIEF.md en entier. Utilise les données de la section 4 et garde modifiables celles qui sont provisoires. Propose un plan pour l'étape 1 uniquement, et attends mon accord avant de coder.
