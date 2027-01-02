## v5.66 — 02/01/2027
- Changements de métier à date d’effet dans les fiches collaborateurs, sans modifier l’historique : classement hebdomadaire au lundi et métier exact par jour pour les shifts et alertes de couverture.

## v5.65 — 29/12/2026
- Import MOCA nettement plus rapide (envois groupés par magasin) avec avancement affiché sur le bouton.

## v5.64 — 28/12/2026
- Alerte de couverture pendant les pauses : le Planning et l’Équipe du jour signalent un rayon dont tout le personnel est en pause en même temps (stagiaires non comptés).
- Lectures de la base allégées : contrôles d’accès vérifiés une fois par lecture, index sur les horaires, congés et notifications, paramètres magasin partagés entre les écrans.

## v5.63 — 28/12/2026
- Encodage du planning : les pauses de 30 minutes sont conservées ; le début et la fin se modifient indépendamment, sans conversion automatique en une heure.

## v5.62 — 26/12/2026
- Lancement plus rapide : pages et outils Excel chargés uniquement à l’usage, vérifications de démarrage lancées en parallèle et sans doublon, rafraîchissements en arrière-plan toutes les 2 minutes.

## v5.61 — 10/12/2026
- Sauvegarde Excel : un onglet par semaine, mise en page colorée par rayon (en-tête jaune Fnac, pauses, écarts au contrat), onglets Collaborateurs et Backup.

## v5.60 — 10/12/2026
- Paramètres magasin : bouton « Sauvegarde des horaires (Excel) » pour télécharger immédiatement tous les horaires du magasin.

## v5.59 — 24/11/2026
- Équipe du jour : le choix manuel des heures de table dans la grille fonctionne à nouveau et prime sur la pause du planning.

## v5.58 — 24/11/2026
- Retrait du bouton « Répartir les heures de table » : les pauses se saisissent à la main.

## v5.57 — 24/11/2026
- Heures de table : pauses étalées au maximum dans chaque rayon (12h / 13h / 14h), plus de 3 vendeurs d’un même rayon en pause ensemble ; pause avant 12h seulement en dernier recours.

## v5.56 — 24/11/2026
- Équipe du jour : les heures de table sont affichées en gris hachuré (plus confondues avec un créneau libre) et priment sur d’anciens coloriages manuels.

## v5.55 — 24/11/2026
- Heures de table : toujours au moins 2h de présence avant la pause ; arrivée à 10h → 12h–13h par défaut (13h–14h si un collègue du rayon est déjà en pause).

## v5.54 — 24/11/2026
- Heures de table en 3 vagues : arrivée avant 10h → 12h–13h, 10h → 13h–14h, 11h et après → 14h–15h ; deux vendeurs du même rayon ne mangent ensemble que si un collègue reste pour couvrir.

## v5.53 — 24/11/2026
- Heures de table : 1h max, fin au plus tard 15h, qui arrive tôt mange tôt, métiers étalés au maximum ; plus de cumul visuel de 2h dans « Équipe du jour ».
- Congés : navigation libre vers 2027 (sélecteur d'année aussi sur la vue publique, passage décembre → janvier) et congés à cheval sur deux années affichés.

## v5.52 — 24/11/2026
- Bouton « Répartir les heures de table » : l'ouvreur part 12h–13h, les autres sont étalés (11h–16h) sans laisser un métier vide.

# Changelog — Planning Fnac

Toutes les évolutions notables de l'application, de la plus récente à la plus ancienne.
Format des dates : `DD/MM/YYYY` (belge). Seules les **fonctionnalités majeures** sont listées.

## v5.51 — 16/11/2026
- **Bilan de la semaine** en texte libre dans le planning et bandeau **Mémoire N-1** rappelant les faits marquants et conseils de la même semaine l'an dernier.

## v5.50 — 01/11/2026
- Chaque magasin renseigne son **code centre MOCA** dans ses paramètres et peut importer lui-même son budget (seules ses lignes sont reprises).

## v5.49 — 01/11/2026
- Import des budgets journaliers depuis l'export CSV MOCA (paramètres magasins), association code centre ↔ magasin mémorisée.

## v5.48 — 17/10/2026
- Demandes d'aménagement : nouvelle option « Pause / coupure » (ex. 12h–16h dans un shift 10h–19h), appliquée automatiquement à la validation.

## v5.47 — 17/10/2026
- Validation des demandes d'horaire et des échanges : la pause de table est effacée si le shift fait 6h ou moins (ou si elle sort des nouvelles heures), et le total d'heures est recalculé.

## v5.46 — 16/10/2026
- Échange avec un collègue : aperçu en direct des deux horaires (« Vous : 09h30–18h00 ⇄ Collègue : 11h30–20h00 ») dans le formulaire.

## v5.45 — 16/10/2026
- « Mon planning » : un seul bouton « Faire une demande » avec choix guidé (👥 Échanger avec un collègue / 🙋 Aménager mes horaires) et liste unifiée « Mes demandes ».

## v5.44 — 16/10/2026
- Changement d'horaire : saisie de l'horaire au format 24h européen (9h30, 9u30, 09:30 acceptés) — plus de sélecteur AM/PM selon la langue du navigateur.

## v5.43 — 16/10/2026
- Demandes de changement d'horaire : le vendeur demande un nouvel horaire depuis « Mon planning », le responsable valide en un clic dans l'encodage (horaire mis à jour + notification).

## v5.42 — 16/10/2026
- **Météo locale** : prévisions par ville sous chaque jour (encodage, planning semaine, Équipe du jour), activable par magasin, jamais imprimée.
- **Échanges de shifts** : les collaborateurs proposent un échange depuis Mon planning, le collègue accepte, un responsable approuve et les horaires sont permutés automatiquement avec notification.

## v5.41 — 16/10/2026
- Budget affiché dans « Équipe du jour » (objectif du jour) et dans le compteur d'heures (total semaine + € / heure planifiée).
- Confidentialité : budget visible uniquement par Admin / Manager / Éditeur et jamais imprimé.

## v5.40 — 16/10/2026
- **Budget** : les montants s'affichent en style belge avec séparateur de milliers par point et le sigle € (ex. `1.000.000 €`), tanto dans l'encodage du planning (ligne Budget et total de la semaine) que dans la vue semaine.

## v5.39 — 16/10/2026
- **Budget** : nouvelle option dans les paramètres du magasin, ajoutant une ligne Budget par jour au-dessus des notes dans le planning (avec total hebdomadaire).

## v5.38 — 29/09/2026
- **Correctif** : un collaborateur ajouté, renommé ou désactivé depuis les écrans d'équipe apparaît désormais immédiatement dans l'encodage du planning, sans rafraîchissement manuel.

## v5.37 — 29/09/2026
- **Mobile** : la connexion depuis un téléphone ouvre directement « Équipe du jour » au lieu du tableau de bord d'encodage.

## v5.36 — 18/09/2026
- **Sécurité** : les mots de passe ayant fuité dans des fuites publiques (Have I Been Pwned) sont désormais refusés à la création et au changement de mot de passe.
- **Sécurité** : le changement de mot de passe exige désormais la saisie du mot de passe actuel (les liens de réinitialisation par e-mail restent fonctionnels).


## v5.35 — 18/09/2026
- **Sécurité** : mise à jour des bibliothèques vulnérables (navigation, connexion au backend, graphiques, lecture de fichiers Excel, assistant).
- **Sécurité** : la liste des magasins et leurs horaires d'ouverture ne sont plus lisibles sans être connecté.
- **Sécurité** : impossible d'enregistrer deux collaborateurs avec le même e-mail dans un même magasin.
- **Sécurité** : les exports d'heures ne sont plus appelables depuis un compte utilisateur, uniquement par le service d'export sécurisé.

## v5.34 — 14/09/2026
- **Encodage du planning** : correction définitive du mélange des collaborateurs. L'écran utilise désormais sa propre liste mémorisée et réapplique toujours l'ordre métier → position personnalisée → nom, sans pouvoir récupérer le tri alphabétique d'une autre page.

## v5.33 — 14/09/2026
- **Encodage du planning** : l'ordre des collaborateurs ne se mélange plus après un rafraîchissement. Chaque personne a désormais une position unique (correction en base), le glisser-déposer enregistre tout le groupe en une seule opération et la liste n'est plus rechargée pendant l'enregistrement.
- Affichage plus rapide : la liste des collaborateurs est mise en cache 5 minutes au lieu d'être rechargée à chaque retour sur l'onglet.

## v5.32 — 12/09/2026
- **Équipe du jour** : les journées encodées avec un code (`WV`, `REPOS`, `-`, case vide) sont désormais comptées en **Repos** au lieu d'être classées en déplacement. Les déplacements ne concernent plus que les codes magasin (ANTW, BRUGGE, …) et affichent enfin un libellé traduit.
- Correctif affichage : plus de `NaNh` ni de « Pause -–- » lorsque l'horaire enregistré n'est pas une heure valide.

## v5.31 — 07/09/2026
- Correctif impression : les **barres d'horaires** du planning semaine disparaissaient à l'impression (hauteur écrasée par une règle destinée aux zones défilantes). Les barres colorées par rôle sont de nouveau imprimées correctement, avec la vue complète.

## v5.30 — 07/09/2026
- Correctif impression : les **couleurs des barres du planning** (par rôle) étaient perdues à l'impression. La conservation des couleurs (`print-color-adjust: exact`) est désormais appliquée à tous les éléments, plus seulement au corps de la page.

## v5.29 — 31/08/2026
- « Mon planning » : nouveau **bandeau de changement d'horaire** en haut de la page (desktop et mobile) listant les modifications non lues, avec bouton « Tout marquer comme lu ».

## v5.28 — 31/08/2026
- Notifications : une **pastille jaune avec le nombre de notifications non lues** apparaît désormais sur le favicon (icône de l'onglet) et le titre de l'onglet est préfixé « (3) … ». Tout revient à la normale dès que les notifications sont lues.

## v5.27 — 29/08/2026
- Correctif notifications : la cloche restait vide même quand des notifications existaient. La règle d'accès « mes notifications » interrogeait la table interne des comptes, inaccessible à l'application, ce qui faisait échouer toute la lecture. Elle compare désormais l'e-mail du collaborateur à celui de la session (lecture et marquage comme lu).

## v5.26 — 29/08/2026
- Notifications d'horaires : nouveau bouton **« Notifier l'équipe »** dans l'encodage du planning. Chaque collaborateur dont les horaires de la semaine ont changé depuis la dernière notification reçoit une notification détaillée (jour par jour, avant → après). Une **cloche** dans l'en-tête affiche les notifications non lues avec badge, détail des changements et bouton « Tout marquer comme lu ».
- Gestion des magasins (admin) : les comptes de rôle **Responsable (manager)** apparaissent désormais dans la rubrique « Responsables » de chaque magasin et dans le menu « Ajouter un responsable » (avant : seuls éditeurs et admins étaient listés).

## v5.25 — 29/08/2026
- Comptes multi-magasins : un compte existant peut désormais être **rattaché à un 2e magasin** depuis Équipe & Comptes (bouton « Rattacher à ce magasin »), avec badges des magasins liés, détachement du magasin courant et case « Responsable de ce magasin » (admin).
- Création de compte : si l'adresse e-mail existe déjà, le compte est automatiquement rattaché au magasin courant au lieu d'afficher une erreur.

## v5.24 — 29/08/2026
- Encodage du planning : le total hebdomadaire de la page appliquait encore l'ancienne règle (pause déduite dès 6h00 pile). Il suit désormais la règle « > 6h » comme le reste de l'application, ce qui supprime les alertes rouges « sous contrat » injustifiées.

## v5.23 — 29/08/2026
- Règle de pause : la pause d'1h automatique n'est désormais déduite que si le service dure **strictement plus de 6h** (avant : dès 6h00 pile). Une journée encodée exactement 6h00 compte donc 6h00 net. Règle appliquée partout : planning, assistant IA et export d'heures. L'heure de table encodée manuellement prime toujours.

## v5.22 — 29/08/2026
- Planning semaine (vue équipe) : en multi-métiers, le créneau horaire n'apparaît plus qu'une seule fois sur toute la plage du shift. Les couleurs par rôle continuent d'indiquer visuellement les segments ; le détail reste disponible en infobulle.

## v5.21 — 29/08/2026
- Planning semaine (vue équipe) : les segments multi-métiers / 2 étages n'affichent plus le libellé du rôle (« PT HAUT », …) mais le créneau horaire du segment. Les couleurs par rôle sont conservées et le rôle reste visible dans l'infobulle.

## v5.20 — 29/08/2026
- Planning hebdomadaire : ajout d'un bouton **Réinitialiser** pour effacer tous les horaires de la semaine affichée, avec confirmation.
- Planning hebdomadaire : suppression du bouton **Suggérer** et de la fonctionnalité de suggestions intelligentes.

## v5.19 — 25/08/2026
- Congés : les noms de famille sont affichés (liste de sélection en nom complet, pastilles du calendrier en « Prénom N. ») pour distinguer les homonymes.

## v5.18 — 25/08/2026
- Sécurité : les données de planning (collaborateurs, congés, horaires, rôles du jour, remplacements de rôle, commentaires de journée) ne sont plus visibles par tout compte connecté. L'accès en lecture est limité aux administrateurs, aux personnes affectées au magasin concerné et aux comptes affectés à la Direction Fnac.

## v5.17 — 25/08/2026

- Équipe du jour : les rôles Trésorerie, PT bas/haut et PE bas/haut s'affichent avec leur vraie couleur dans la grille horaire (cases, barre du collaborateur, légende).
- La légende et le sélecteur de rôle suivent désormais les réglages du magasin (multi-métiers et option 2 étages).

## v5.16 — 25/08/2026
- Rubrique Aide mise à jour : nouvelles questions FR/NL (multi-métiers, changement de métier en journée, magasin à 2 étages, heure de table, horaires par jour, cadre & ETP, niveaux d'accès, assistant IA, mot de passe oublié, tuiles magasin réductibles, absences Syndicat).
- Libellé du bouton d'aide traduit en néerlandais (« Hulp »).

## v5.15 — 25/08/2026

- **Option « Magasin à 2 étages »** : nouvel interrupteur dans les paramètres du magasin (admin et responsable), proposé uniquement lorsque le multi-métiers est activé.
- **Métiers d'étage conditionnels** : PT bas, PT haut, PE bas et PE haut n'apparaissent dans les rôles secondaires, le rôle du jour et les légendes que si l'option 2 étages est cochée. Trésorerie reste disponible dès que le multi-métiers est actif.

## v5.14 — 25/08/2026

- **Fin du mode « Magasin à 2 étages »** : le réglage magasin et le champ « Étage » de la fiche collaborateur sont supprimés.
- **Nouveaux métiers via le multi-métiers** : quand le multi-métiers est activé, cinq métiers supplémentaires sont disponibles en rôle secondaire et en rôle du jour — Trésorerie, PT bas, PT haut, PE bas, PE haut — chacun avec sa propre couleur (PT haut en orange foncé, PE haut en ambre foncé, Trésorerie en fuchsia).

## v5.13 — 25/08/2026

- **Paramètres magasins** : les tuiles magasins sont désormais réductibles (icône flèche dans l'en-tête). L'état replié/développé est mémorisé par magasin et indique en condensé les options actives (semaines A/B, heure de table, multi-métiers, 2 étages). Cela allège considérablement l'affichage en mode admin sur cette page.

## v5.12 — 25/08/2026

- **Correction** : les interrupteurs des paramètres magasin (semaines A/B, heure de table, multi-métiers, 2 étages) restent désormais correctement cochés après clic — le contexte magasin est rafraîchi immédiatement après enregistrement.

## v5.11 — 25/08/2026

- **Magasin à 2 étages** : nouveau réglage magasin. Une fois activé, chaque vendeur PT (Technique) et PE (Éditorial) reçoit un étage (1 ou 2) dans sa fiche, et le planning (encodage, planning semaine, équipe du jour) affiche une nuance plus foncée de la même teinte pour l'étage 2.

## v5.10 — 24/08/2026

- **Export heures — identifiant magasin brut** : l'export renvoie désormais l'identifiant unique du magasin (UUID) au lieu du code interne, et le filtre magasin se fait sur ce même identifiant. Les outils externes gèrent eux-mêmes leur correspondance de codes.

## v5.09 — 24/08/2026

- **Export heures pour outils externes** : nouvel endpoint sécurisé (clé d'API dédiée) exposant, en lecture seule, les heures prestées vs contrat par collaborateur — au choix par semaine ou par mois planning — avec le code magasin interne (Liège 1, Gand 2, LLN 7, TDO 9, Aalst 10, Charleroi 11, Luxembourg 12, Woluwe 14). Les heures sont recalculées quand la semaine n'a jamais été rouverte.

## v5.08 — 24/08/2026

- **Sécurité des données** : les plannings, congés, collaborateurs et commentaires ne sont plus accessibles publiquement (connexion obligatoire) et seules les personnes admin / responsable / éditeur peuvent les modifier. Les vendeurs conservent un accès en lecture seule.

## v5.07 — 24/08/2026

- **Stabilité de l'encodage du planning** : correction d'un plantage à l'ouverture de l'onglet « Semaine » lorsque les collaborateurs n'avaient pas encore fini de charger (rafraîchissement ou changement de magasin).

## v5.06 — 22/08/2026

## v5.05 — 22/08/2026


- **Simplification visuelle** : mise à jour des libellés dans l'éditeur de rôles journaliers pour plus de clarté ("Autre rôle").

## v5.04 — 22/08/2026

- **Multi-métiers plus facile à retrouver** : le descriptif de la bascule dans les paramètres du magasin détaille désormais ce qu'elle débloque, et l'encodage du planning affiche un rappel lorsque des collaborateurs ont des métiers secondaires alors que l'option est éteinte.

## v5.03 — 22/08/2026

- **Multi-métiers activable par magasin** : la fonctionnalité multi-métiers (métiers secondaires et changement de métier en cours de journée) se déclenche désormais via un interrupteur dans les paramètres du magasin. Désactivée par défaut, elle masque les métiers secondaires, la pastille d'encodage et les segments de couleur pour les magasins qui ne l'utilisent pas.

## v5.02 — 22/08/2026

- **Changement de métier en cours de journée** : on peut désormais encoder plusieurs plages horaires de métier pour un même jour (ex. 2h en caisse puis passage en technique). Le planning semaine affiche la barre en plusieurs segments colorés, « Équipe du jour » classe le collaborateur dans chaque métier avec la plage concernée, la grille horaire se colore par plage, et les heures sont réparties au prorata dans les compteurs par département.

## v5.01 — 22/08/2026

- **Collaborateurs multi-métiers** : possibilité de déclarer des « métiers secondaires » sur la fiche collaborateur, puis de choisir le métier exercé jour par jour depuis l'encodage du planning (petite pastille dans la case). Dans « Planning semaine », la barre prend la couleur et l'abréviation du métier du jour ; dans « Équipe du jour », le collaborateur apparaît sous le métier exercé ce jour-là. Aucun changement visuel pour les collaborateurs mono-métier.

## v5.00 — 22/08/2026


- **Congés** : nouveau type d'absence « Syndicat » (journée syndicale), en indigo, disponible à l'encodage, dans la légende, à l'impression et sur la fiche collaborateur (FR : SYN / NL : VAK).

## v4.99 — 17/08/2026

- **Stabilité au rafraîchissement** : l'application attend désormais de connaître le rôle avant d'afficher une page — fin des redirections parasites (admin renvoyé vers « Équipe du jour »), du magasin qui change tout seul et des clignotements d'interface après un F5.

## v4.98 — 17/08/2026

- **Impression** : rétablissement de la vue complète — les tableaux à en-tête figé (planning, planning semaine, congés) ne sont plus coupés à la zone visible, les en-têtes se répètent sur chaque page et les lignes ne sont plus coupées en deux.

## v4.97 — 14/08/2026

- **Assistant IA** : limite de 10 questions par utilisateur et par jour (compteur serveur, remise à zéro chaque jour à minuit heure belge), avec message clair quand la limite est atteinte.

## v4.96 — 14/08/2026

- **SEO** : titres, descriptions et aperçus sociaux uniques par page (react-helmet-async), balise canonique, sitemap.xml référencé dans robots.txt et structure de titres corrigée (H1 sur la connexion, H1 visible sur mobile, H2 dans la vue d'ensemble).

## v4.95 — 14/08/2026

- **Alertes de couverture** : la catégorie Stagiaires est désormais toujours exclue de « Non couverts », les stagiaires étant considérés comme un renfort et non comme une couverture obligatoire.

## v4.94 — 14/08/2026

- **Alertes de couverture** : la catégorie Stagiaires n'apparaît plus dans « Non couverts » lorsqu'aucun stagiaire n'est planifié ce jour.

## v4.93 — 14/08/2026

- **Entête figée** : la ligne des jours reste visible en haut lors du défilement, dans l'encodage du planning et dans Planning semaine.

## v4.92 — 14/08/2026

- **Jour férié dans l'encodage du planning** : les champs d'horaires (et l'heure de table) sont masqués et remplacés par un bloc « FÉRIÉ ». Les heures encodées restent enregistrées et continuent de compter dans le total hebdomadaire.

## v4.91 — 14/08/2026

- **Jour férié dans Équipe du jour** : le drapeau férié prend désormais le pas sur les horaires — bandeau férié bien visible, horaires masqués, collaborateurs concernés listés sous « Férié », compteurs de présence à 0 et plus d'alertes de couverture.
- Grille horaire du jour grisée et vide les jours fériés (toujours éditable pour les ouvertures exceptionnelles).

## v4.90 — 14/08/2026

- **Équipe du jour alignée sur les horaires du magasin** : les alertes « Non couverts » utilisent désormais la plage d'ouverture réelle du jour affiché (paramètres du magasin) au lieu de plages fixes, avec une précision à la demi-heure et affichage au format belge (ex. 09h30–11h00).
- Aucun contrôle de couverture les jours marqués « Fermé ».

## v4.89 — 14/08/2026

- **Horaires d'ouverture par jour** : dans les Paramètres du magasin, chaque responsable définit une plage horaire différente pour chaque jour de la semaine, par pas de 30 minutes (06h00 → 22h00), avec possibilité de marquer un jour comme fermé.
- **Bouton « Appliquer à tous les jours »** pour recopier rapidement la ligne du lundi.
- **Plannings synchronisés** : la grille du jour suit la plage du jour affiché, le Gantt semaine grise les zones hors ouverture, et l'encodage semaine utilise les bornes du jour concerné.

## v4.88 — 14/08/2026

- **Préparation 2027** : les jours fériés belges sont désormais calculés automatiquement pour n'importe quelle année (fériés fixes + ceux liés à Pâques), plus de liste figée sur 2026.
- **Vacances scolaires 2027** ajoutées pour les deux communautés (FWB et Vlaanderen) — dates issues des calendriers publiés, à revérifier en cas d'ajustement officiel.
- **Sélecteur d'année dans les Congés** : navigation ‹ année › permettant de consulter les années passées et d'encoder dès maintenant les congés 2027.

## v4.87 — 14/08/2026
- **Assistant IA (lecture seule)** : nouveau bouton « Assistant » dans l'en-tête (Admin, Manager, Éditeur). Il répond en FR/NL aux questions sur l'équipe, le planning d'une semaine, les congés, les trous de couverture d'une journée et l'ETP contractuel vs planifié, en s'appuyant sur les règles métier (pause 1h ≥6h, heures de table, Roulement/Extérieur à 0h, plafond ETP des cadres). Historique conservé dans le navigateur uniquement, aucune écriture en base.

## v4.86 — 14/08/2026
- **Magasin par défaut à la connexion** : l'application ouvre sur le dernier magasin sélectionné, sinon sur le magasin de rattachement du collaborateur (« Direction Fnac » n'est plus choisi par défaut).

## v4.85 — 14/07/2026
- **Intégrations agents (MCP)** : l'application expose un serveur MCP sécurisé par OAuth (connexion avec son compte Planning Fnac) avec 6 outils : `whoami`, `list_stores`, `list_employees`, `get_week_schedule`, `list_leaves`, `create_leave`. Nouvelle page de consentement `/.lovable/oauth/consent`.

## v4.84 — 14/07/2026
- **Contrats à 0h autorisés** : correction du fallback qui remplaçait 0h par 36h à la sauvegarde (création, édition, import).

## v4.83 — 30/06/2026
- **Correction en-tête figé Congés** : le wrapper devient le conteneur de défilement vertical, permettant à `sticky top-0` de fonctionner réellement sur toutes les vues (mois, trimestre, Direction).

## v4.82 — 30/06/2026
- **En-tête figé dans les congés** : la première ligne (dates et rôles) reste visible lors du défilement dans les vues mensuelle, trimestrielle et Direction Fnac.

## v4.81 — 30/06/2026
- **Lecture seule pour les vendeurs** : dans *Équipe du jour*, les vendeurs ne peuvent plus interagir avec la grille horaire ni éditer les commentaires (affichage en consultation uniquement).

## v4.80 — 30/06/2026
- **Suggestion paysage** : bandeau discret fermable sur mobile portrait, invitant à tourner le téléphone sur *Congés* et *Équipe du jour*.

## v4.79 — 30/06/2026
- **Mode paysage mobile** : la vue *Équipe du jour* s'adapte automatiquement quand le téléphone est tourné (deux colonnes réactivées, cartes et header compactés, grille horaire plus large).

## v4.78 — 30/06/2026
- **Optimisation mobile** de la vue *Équipe du jour* : mise en page colonne unique, cartes résumé compactées, grille horaire plus dense et lisible sur petit écran.

## v4.76 — 26/06/2026
- **Mot de passe oublié** : suppression du flux de réinitialisation automatique. Le lien ouvre désormais un email pré-rempli vers l'administrateur (`karim.haoud@be.fnac.com`) qui réinitialise manuellement.
- Page `/reset-password` retirée.

## v4.75 — 26/06/2026
- Correctif : la page `/reset-password` ouvre réellement le formulaire de nouveau mot de passe quand le lien est valide.
- Si le lien de réinitialisation n'est pas utilisable, l'utilisateur peut redemander immédiatement un nouveau lien sécurisé depuis la même page, sans rester bloqué sur une 404.

## v4.74 — 26/06/2026
- Correctif : le lien de l'email **« Mot de passe oublié »** pointe désormais toujours vers `https://planning.befnac.be/reset-password`, même si la demande est effectuée depuis l'aperçu Lovable.

## v4.73 — 26/06/2026
- Nouveau flux **« Mot de passe oublié »** depuis l'écran de connexion : envoi d'un email de réinitialisation.
- Nouvelle page publique `/reset-password` pour choisir un nouveau mot de passe (min. 8 caractères).
- Le lien « Contacter l'administrateur » est remplacé par ce flux self-service.

## v4.72 — 23/06/2026
- **Vue semaine** : le marquage **férié** masque désormais la barre d'horaire et affiche le bandeau « Férié » plein largeur à la place.
- Les heures saisies restent **conservées en base** et réapparaissent automatiquement si le drapeau férié est retiré.

## v4.71 — 20/06/2026
- Nouveau drapeau **« Cadre »** sur la fiche employé : plafonne les heures planifiées aux heures de contrat **uniquement** dans le calcul ETP.
- Les heures réelles prestées restent affichées telles quelles partout (planning, dashboard, exports).
- Badge `Cadre` visible dans le planning et la liste équipe ; carte ETP indique combien de cadres ont été plafonnés.

## v4.70 — 20/06/2026
- Réorganisation des employés par **glisser-déposer** dans le planning hebdomadaire (poignée à gauche de chaque ligne).
- Ordre conservé à l'intérieur de chaque catégorie de rôle (Responsables, Technique, Éditorial, Stock, Caisse, Stagiaires) et partagé pour tout le magasin.
- Tri global mis à jour partout (semaine, jour, congés) pour rester cohérent.

## v4.69 — 19/06/2026
- Nouveau rôle **Manager** (FR) / **Manager** (NL), positionné entre Éditeur et Admin.
- Le Manager hérite des droits de l'Éditeur et obtient en plus l'accès aux **paramètres du magasin** et au **planning Direction Fnac**.
- L'Éditeur n'a plus accès aux paramètres du magasin (déplacé vers Manager).

## v4.68 — 19/06/2026
- Refonte de la **politique d'accès Direction Fnac** : assignations explicites requises pour le magasin virtuel.
- Préparation de la délégation de gestion de comptes au niveau Manager.

## Versions antérieures

Jalons livrés avant la mise en place du changelog (dates non documentées précisément) :

- **Planning**
  - Heure de table configurable par magasin (toggle `has_lunch_break`, remplace la déduction auto d'1h).
  - Copie individuelle des horaires depuis N-1.
  - Semaines alternées A/B (modèles stockés sur 1970-01-05 / 1970-01-12).
  - Semaine type / template à appliquer.
  - Vue Gantt hebdomadaire.
  - Navigation par numéros de semaine ISO (S12, S13…).
  - Grille horaire interactive par tranches de 30 min avec multi-sélection.
  - Saisie intelligente des horaires en texte (sans dropdown).
  - Statuts spéciaux : Heure de table, Extérieur, Roulement, Férié global.
  - Synchronisation automatique des congés dans le planning.
  - Règles de couverture critique (alertes ≥1 employé/catégorie de 09 h à 20 h).
  - Vue Direction Fnac (magasin virtuel pour managers, libellés de congés en 3 caractères, MapPin sans heure de fin).

- **Congés**
  - 9 types d'absences avec dialogue de chevauchement et légende Popover.
  - Mise en page Excel verticale (Stagiaires exclus).
  - Vue publique en lecture seule sur `/conges`.
  - Jours fériés belges en vert émeraude (vue trimestrielle).
  - Vacances scolaires FR / NL / Communes mises en évidence.

- **Équipe & comptes**
  - Identité collaborateurs : prénom / nom séparés (URLs rétro-compatibles).
  - Système de rôles : Admin, Éditeur, User + délégation Store Manager.
  - Gestion unifiée des utilisateurs avec pivot email (suppression du reset mot de passe).
  - Drag & drop des employés (préparation v4.70).

- **Multi-magasins**
  - Architecture isolée par `store_id`, assignations utilisateur, sélecteur global.
  - Administration des magasins avec protection du magasin virtuel.
  - Paramètres magasin : heures d'ouverture configurables 06 h – 22 h.

- **Tableau de bord**
  - KPIs fusionnés avec le récap équipe (suppression du « Get Started »).
  - Insights et tri par rôle / `sort_order` / nom.

- **Identité & i18n**
  - Identité « Planning Fnac », jaune Fnac `#E1A400`, sidebar charcoal.
  - Bilingue FR / NL via `useI18n`.
  - Formats belges : `DD/MM/YYYY`, `HHhMM`, semaine commençant le lundi.
  - Couleurs par département (bordure 500, fond 100).

- **Divers**
  - Easter egg : 3 clics sur le logo.
  - FAQ statique bilingue dans le header.
  - Contact admin pré-rempli en mailto sur l'écran de connexion.
  - Impression haute densité (légende en haut, notes vides masquées).
  - Domaine personnalisé `planning.befnac.be`.

---

> À chaque bump de `src/lib/version.ts`, ajouter une nouvelle entrée en haut de ce fichier avec la date du jour et un résumé FR des fonctionnalités livrées.