# Mon renforcement — version autonome

Application web statique : aucune API, aucun compte ChatGPT et aucune clé secrète.
Le minuteur, les routines, le calendrier 2027, les réglages et le journal utilisent
le stockage local du navigateur.

## Publication GitHub Pages (gratuite)
1. Crée un dépôt GitHub public, par exemple `mon-renforcement`.
2. Décompresse ce ZIP et ajoute **les fichiers directement à la racine** du dépôt.
3. Dans les réglages du dépôt, sélectionne **Pages**, puis **Deploy from a branch**.
4. Choisis la branche `main` et le dossier `/ (root)`, puis **Save**.
5. Ouvre l'adresse HTTPS affichée dans Pages, puis ajoute-la à l'écran d'accueil
   de ton iPhone (Safari › Partager › Sur l'écran d'accueil › Ouvrir comme app web).

Le code et le contenu du plan seront publics. Les données saisies demeurent sur
l'appareil et ne sont pas incluses dans ce dépôt. Ne dépose jamais une sauvegarde
JSON ou un export CSV personnel dans le dépôt public.

## Migrer l'historique
- Dans l'ancienne app, Suivi › Sauvegarde complète › Sauvegarder.
- Enregistre le JSON téléchargé dans Fichiers › iCloud Drive.
- Dans la nouvelle app installée, Suivi › Restaurer, sélectionne le JSON et confirme.
- La restauration remplace les données locales de la nouvelle app ; fais une
  sauvegarde de celles-ci avant d'importer si nécessaire.

## Hors connexion
Charge une première fois l'application en HTTPS avec une connexion et attends que
la mention de disponibilité hors connexion apparaisse. Vérifie ensuite en mode
avion. Les séances sont enregistrées localement. Un navigateur peut effacer ses
données ou son cache, d'où l'intérêt des sauvegardes régulières.
iCloud Drive est utilisé uniquement pour stocker manuellement les sauvegardes :
la synchronisation automatique n'est pas implémentée.

## Mise à jour
Remplace les fichiers du dépôt, puis pour une nouvelle version hors connexion,
augmente le numéro du cache de `sw.js` et les versions des assets modifiés.
