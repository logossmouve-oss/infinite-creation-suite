# Media Forge

1. Vision du Produit

Créer une application web intuitive permettant aux utilisateurs de générer et transformer du contenu multimédia (image, vidéo, texte, swap) via une interface unique regroupant les meilleures API du marché.

2. Architecture Technique (Stack recommandée pour Lovable)

Frontend : React + Tailwind CSS (pour un design moderne et responsive).

Backend / Base de données : Supabase (gestion des utilisateurs, stockage des prompts et des résultats).

Intégrations API :

Image : Flux.1 ou Midjourney (via API tierce).

Vidéo : Luma Dream Machine, Runway Gen-2 ou Kling AI.

Face Swap : Akool API ou Replicate (modèles InsightFace).

Texte/LLM : OpenAI (GPT-4o) ou Anthropic (Claude 3.5 Sonnet).

3. Fonctionnalités Clés (Modules)

A. Dashboard Utilisateur

Galerie : Historique de toutes les créations (images, vidéos, swaps).

Système de Crédits : Un compteur pour limiter l'utilisation selon le plan de l'utilisateur.

B. Module Génération d'Images

Champ de prompt texte.

Sélecteur de format (1:1, 16:9, 9:16).

Option "Image-to-Image" pour uploader une référence.

C. Module Face Swap (Type Akool)

Upload source : Photo de l'utilisateur.

Upload cible : Image ou vidéo où le visage doit être intégré.

Traitement : Bouton "Exécuter le swap" avec barre de progression.

D. Module Vidéo

Text-to-Video : Créer une vidéo de 5-10 secondes à partir d'un prompt.

Image-to-Video : Animer une image générée précédemment.

4. Spécifications de l'Interface (UX/UI)

Mode Sombre (Dark Mode) par défaut : Look premium typique des outils IA.

Sidebar de navigation : Accès rapide aux différents outils (Image, Vidéo, Swap, Paramètres).

Zone de prévisualisation : Large zone centrale pour voir le résultat en haute définition.

5. Instructions Spécifiques pour Lovable (Prompt Global)

"Construis-moi une plateforme SaaS de génération de contenu IA. L'interface doit être épurée avec une sidebar à gauche. Intègre un système d'onglets pour switcher entre 'Génération Image', 'Animation Vidéo' et 'Face Swap'. Utilise Supabase pour l'authentification et le stockage des assets. Prépare des fonctions 'fetch' prêtes à être connectées aux endpoints des API (Akool, Replicate, OpenAI). L'UI doit être ultra-moderne, inspirée de plateformes comme Midjourney ou Leonardo.ai."

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e10ed2ee-f769-4736-9ffc-ce44ffc62880).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
