# Adult Image Studio Android — v0.3

Prototype PWA installable sur Android, sans PC et sans backend personnel.
Moteur initial : AI Horde (API communautaire). Le mode anonyme utilise `0000000000`.

## Installation
1. Héberger le contenu de ce dossier sur un hébergement HTTPS statique (ex. GitHub Pages).
2. Ouvrir l'adresse HTTPS dans Chrome sur Android.
3. Menu Chrome > Installer l'application (ou Ajouter à l'écran d'accueil).
4. Lancer Adult Image Studio.

Un fichier ZIP seul ne s'installe pas directement comme application Android : il faut d'abord publier le dossier sur une adresse HTTPS.

## Fonctionnement
- Requête asynchrone `POST /v2/generate/async`.
- Suivi `GET /v2/generate/check/{id}`.
- Récupération `GET /v2/generate/status/{id}`.
- Galerie locale IndexedDB.
- La clé personnelle AI Horde est facultative ; la clé anonyme est utilisée par défaut.

## Limites
- Le service est communautaire : délais variables, priorité anonyme faible, disponibilité non garantie.
- Le navigateur doit pouvoir joindre `https://aihorde.net`. Si le navigateur ou le service bloque les requêtes CORS, il faudra un petit proxy/backend hébergé.
- Les images sont stockées dans le navigateur de cet appareil. Effacer les données du site peut supprimer la galerie.
- Les prompts et images envoyés au moteur quittent le téléphone. Lire les règles et la politique de confidentialité d'AI Horde.
- Le prototype n'est pas une application native Play Store.
- Le prototype n'a pas encore de compte utilisateur, synchronisation cloud, édition d'image, seed/LoRA, ni modération avancée.

## Sécurité et usage
Uniquement des personnages fictifs clairement adultes. Pas de contenu impliquant des mineurs, des personnes réelles sans consentement ou des situations non consenties. Respecter les lois locales et les conditions d'utilisation du fournisseur.

## Sources
- https://aihorde.net/api/
- https://github.com/Haidra-Org/AI-Horde
