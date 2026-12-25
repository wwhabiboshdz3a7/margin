# Présentation du projet d'agence

*Version 1 — 19 décembre 2026. Document de travail pour Ibrahim, Youssef et Amine. Les points marqués **[hypothèse]** sont à valider ensemble.*

## 1. En une phrase

Une agence toulousaine qui conçoit des **applications IA sur mesure, des applications métier et des sites à forte valeur** pour les **ETI et grandes entreprises** d'Occitanie et de Nouvelle-Aquitaine, et qui va chercher une partie de ses clients à l'international (Espagne, Portugal, Italie, Andorre) par prospection directe.

## 2. Pourquoi ce positionnement

- **Le site vitrine est un marché mort pour nous.** Les constructeurs no-code, les freelances à bas prix et maintenant les « vibe codeurs » (des gens qui génèrent des sites entiers avec une IA sans savoir les maintenir) tirent les prix vers le bas. On ne se bat pas là-dessus.
- **Les grosses structures ont un problème différent.** Elles ont des données, des process lourds, des contraintes de sécurité, de RGPD, d'intégration au SI (ERP, CRM, SharePoint, SAP…). Un vibe codeur ne sait pas livrer ça proprement, ni le maintenir, ni signer un contrat de maintenance avec SLA. C'est là qu'on se place.
- **L'IA en entreprise décolle maintenant.** D'après Eurostat, 20 % des entreprises européennes de 10 salariés et plus utilisaient une technologie d'IA en 2025 (contre 13,5 % en 2024). Les grandes entreprises sont bien plus avancées que les petites (en Espagne, environ 60 % des grandes contre 18 % des petites, selon CaixaBank Research). Il reste donc beaucoup de projets à faire, et les budgets sont chez les grosses structures.
- **Le tissu local est riche en grands comptes** : aéronautique et spatial (Airbus, Safran, Thales, Airbus Defence and Space, CNES et leurs sous-traitants), santé (Pierre Fabre, Oncopole), agroalimentaire, banque-assurance régionale, collectivités, côté Toulouse ; aéronautique-défense (Dassault, Safran, Thales à Bordeaux-Mérignac), vin et spiritueux, logistique côté Nouvelle-Aquitaine. **[hypothèse : liste à transformer en fichier de prospection nominatif]**

## 3. L'offre

| Offre | Pour qui | Prix de départ (voir la grille tarifaire) |
|---|---|---|
| **Diagnostic IA** : premier échange offert, puis étude de 2 jours si elle est convenue avant, cartographie des cas d'usage, priorisation, chiffrage | Direction métier, DSI, direction innovation | étude à 500 € HT, déduite si le client signe |
| **POC / prototype IA** (4 à 8 semaines) : assistant interne sur documents, agent qui traite des demandes, extraction de données, tri d'emails, etc. | Équipe métier avec un problème concret | dès 2 000 € HT |
| **Application IA en production** : intégration SI, authentification, hébergement en Europe, sécurité, documentation | Après un POC validé | dès 5 000 € HT, sur devis selon le périmètre |
| **Application métier / web app sur mesure** (sans IA ou avec un peu d'IA) | PME/ETI | dès 3 750 € HT ; 8 750 à 17 500 € HT pour une appli complète |
| **Maintenance + évolution (TMA)** au mois | Tous les clients livrés | 40 à 150 € HT / mois, en option |
| **Formation / atelier IA** pour les équipes | RH, directions | sur devis |

Le revenu récurrent (TMA, hébergement, évolutions) est la vraie cible : chaque projet livré doit déboucher sur un contrat mensuel.

Les sites vitrines ne sont faits que pour des clients déjà dans la maison, ou comme porte d'entrée vers un projet plus gros.

## 4. L'équipe

### Les trois frères

| Personne | Rôle |
|---|---|
| **Ibrahim** | Développement. Il construit les applis, l'IA et les agents, livre et garantit la qualité technique. |
| **Youssef** | Responsable design, avec l'IA : identité de l'agence, maquettes, interfaces. Il travaille avec une IA locale sur sa machine pour produire vite et beaucoup. |
| **Amine** | Commercial et prospecteur. Il a déjà le vocabulaire de l'informatique : il parle à une DSI ou à un directeur métier, comprend un besoin et le traduit en projet. C'est lui qui ouvre les portes et signe. |

### Les agents d'Ibrahim

Ibrahim travaille avec cinq agents. Ils ne remplacent pas les humains : ils absorbent le volume (code, recherche, rédaction, relances) pour qu'une équipe de trois livre comme une équipe de dix.

| Agent | Type | Rôle dans l'agence |
|---|---|---|
| **Messaoud** | Agent assistant | Bras droit d'Ibrahim : recherche, rapports, rédaction de devis et de propositions, organisation. |
| **Azzedine** | Agent assistant | Deuxième assistant spécialisé : préparation de la prospection (fichiers, emails, relances), veille sur les appels d'offres et les aides. |
| **Jarvis** | Agent vocal | Interface à la voix : points rapides, prise de notes en rendez-vous, compte rendu. Plus tard, éventuellement un premier niveau de réponse téléphonique. |
| **Lyra** | Bot de développement | Production de code : fonctionnalités, tests, revue. |
| **Alpha** | Bot de développement | Production de code en parallèle de Lyra : intégrations, scripts, déploiements, maintenance. |

**Règle à tenir :** un humain relit tout ce qui part chez un client (code livré, devis, email important). C'est un argument commercial (« IA encadrée par des humains ») autant qu'une protection.

## 5. Comment on trouve les clients

Voir [02-canaux-acquisition.md](02-canaux-acquisition.md). Résumé : prospection directe à froid (France et international), Codeur.com pour les premiers projets et la trésorerie, bouche à oreille et parrainage, LinkedIn porté par les fondateurs, partenariats avec des ESN et cabinets de conseil, appels d'offres, écosystème local, contenus de démonstration, référencement dans les dispositifs d'aide, ateliers IA.

## 6. Organisation du dépôt GitHub

Ce dépôt devient le dépôt de l'agence. Un dossier par client, un sous-dossier par projet.

```
docs/          rapports et documents internes de l'agence
clients/       un dossier par client : clients/<nom-client>/<projet>/
```

Pour un gros projet client avec son propre cycle de vie, on crée plutôt un dépôt séparé et on le référence dans `clients/<nom-client>/README.md`.

## 7. Feuille de route sur 90 jours **[hypothèse]**

1. **Semaines 1-2** : choisir la DA et le nom ([03-directions-artistiques.md](03-directions-artistiques.md)), vérifier le nom (INPI, domaine, réseaux), créer la société, ouvrir le compte pro, demander l'ACRE dans les 60 jours.
2. **Semaines 2-4** : site de l'agence (une page forte + 3 démos IA), plaquette PDF, compte Codeur, profils LinkedIn des trois fondateurs alignés.
3. **Semaines 3-6** : fichier de 300 entreprises cibles en Occitanie / Nouvelle-Aquitaine, puis 300 en Espagne et Portugal ; lancement des séquences de prospection.
4. **Semaines 4-12** : 2 à 3 premiers projets (même petits) pour avoir des cas clients ; 20 rendez-vous découverte ; première TMA signée.

## 8. Risques principaux

- **Crédibilité face aux grands comptes** : jeune structure, pas de références. Réponse : démos concrètes, petits diagnostics payants comme porte d'entrée, sous-traitance via des ESN au début.
- **Délais de paiement** des grands groupes (souvent 45 à 60 jours) : prévoir un acompte de 30 à 40 % à la commande.
- **Droit de la prospection** : les règles de l'email à froid sont plus strictes en Espagne et en Italie qu'en France (voir l'étude de marché).
- **Dépendance aux API d'IA** : prévoir des architectures capables de basculer entre fournisseurs, et une option d'hébergement européen ou local pour les clients sensibles.
