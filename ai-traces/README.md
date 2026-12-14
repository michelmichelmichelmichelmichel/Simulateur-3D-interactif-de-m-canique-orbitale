# Traces des interactions avec l'IA

Outil utilisé : **Claude Code** (application de bureau Claude, onglet Code).

## Contenu
- `sessions/` : export intégral de chaque session (demandes, réponses, actions
  exécutées et résultats des outils), y compris les tentatives infructueuses et
  les propositions rejetées.
- `JOURNAL.md` : résumé de chaque session et analyse des interactions significatives.

## Convention
- Une session = une tâche précise.
- Pour chaque session, deux fichiers :
  - `sessions/AAAA-MM-JJ_NN_sujet.jsonl` : export **brut et complet** produit par
    l'application Claude (menu Export de la session), anonymisé ;
  - `sessions/AAAA-MM-JJ_NN_sujet.md` : version **lisible** (messages, réponses,
    outils appelés et résultats), générée par `scripts/export-trace.mjs`.
- Régénérer : exporter la session depuis l'application, extraire `transcript.jsonl`
  du zip, puis `node scripts/export-trace.mjs <transcript.jsonl> <nom>`.

## Anonymisation et limites (signalées conformément à l'énoncé)
- **Adresses e-mail** : remplacées par `[MASQUÉ : adresse e-mail]`
  (sauf `noreply@anthropic.com`, adresse générique des commits).
- **Identifiant e-mail sans domaine** (ré-export du 2026-12-14) : la partie de
  l'adresse avant le « @ », apparue seule dans quelques commandes de vérification,
  est remplacée à la main par `[MASQUÉ : identifiant e-mail]` (6 occurrences),
  car le script ne reconnaît que les adresses complètes. Aucune autre donnée n'est
  masquée.
- **Correctif du script** (2026-12-14) : le masquage avalait la lettre d'un
  échappement JSON (`\n`) placé juste avant une adresse, ce qui rendait une ligne
  du `.jsonl` invalide (déjà le cas dans le premier export). Le motif est corrigé
  dans `scripts/export-trace.mjs` ; le nouvel export ne contient aucune ligne
  invalide.
- **Version lisible (.md)** : les raisonnements internes du modèle (« thinking »)
  n'y figurent pas et les résultats d'outils de plus de 4 000 caractères y sont
  tronqués. Rien n'est retiré de l'export brut (.jsonl).
- **Export en cours de session** : un export ne contient que ce qui précède le
  moment où il est fait. La conversation de la session 01 (poursuivie jusqu'à
  la session 04) a été exportée de nouveau le 2026-12-14 ; les tout derniers
  échanges, postérieurs à cet export, n'y figurent pas.
- **Résumés automatiques (autocompact)** : l'application a résumé deux fois
  l'historique de cette conversation pour réduire son coût. Les résumés figurent
  dans la trace ; les échanges qu'ils résument y sont conservés en entier.
- **Images** : l'export brut (.jsonl) contient les captures d'écran prises par
  l'IA dans le navigateur et celles collées par l'étudiant (terminal Vercel). Elles
  montrent le nom du poste et le nom du compte Vercel, mais aucune adresse
  e-mail ni aucun mot de passe. La version lisible (.md) ne les reprend pas.
- **Traces absentes du dépôt** : la conversation Claude Code de la session 02
  (machine d'un autre membre) et une copie de la conversation Gemini de la
  session 03 (seulement un lien de partage) n'étaient pas accessibles depuis la
  machine de l'export.
