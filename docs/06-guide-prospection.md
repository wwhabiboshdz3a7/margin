# 06 — Guide de prospection pour Amine

Version plus lisible : le fichier `docs/06-guide-prospection.html`, à ouvrir dans un navigateur.
Sur Discord : `@Azzedine guide prospection`.

## Le choix

**On commence par le client café, et on chauffe la boîte mail en même temps.** Le client qui veut gérer ses stocks de café, c'est de l'argent maintenant et notre première référence. Pendant qu'on le signe, la boîte d'envoi chauffe trois semaines. Ensuite seulement, l'outil envoie les emails à froid tout seul. Codeur.com attend.

1. Cette semaine : décrocher un rendez-vous avec l'entreprise du café.
2. Aujourd'hui : acheter le domaine secondaire et la boîte IONOS, lancer la chauffe.
3. Installer l'outil de prospection et préparer la première liste, sans envoyer.

| Semaine | Client café | Boîte mail | Prospection |
|---|---|---|---|
| S1 à S3 | RDV, devis, signature | Chauffe | Trouver, noter, relire ; 5 emails/jour max écrits à la main (France) |
| S4 et après | Livraison | Envoi | Envoi auto 10 → 30/jour par boîte |
| S5+ | | | Codeur.com en test si besoin |

## Les trois options

| | A. Boîte neuve, envoi tout de suite | B. Codeur.com | C. Client entrant (café) |
|---|---|---|---|
| Coût | Domaine .fr ≈ 1 € la 1re année + Mail Basic 1 à 2 €/mois (prix d'appel IONOS) | 31,90 € HT / 30 jours sans engagement + 4 % sur projet gagné via Codeur (min. 5 € HT) | 0 € |
| Délai | 1 jour | Tout de suite | Maintenant |
| Risque | **Fort** : une boîte neuve non chauffée finit en spam, et ces prospects sont perdus | **Moyen** : beaucoup de concurrence, petits budgets, l'inverse de nos gros devis | Faible |
| Verdict | Acheter aujourd'hui, pas de volume avant 2-3 semaines de chauffe | Plus tard, un mois de test si rien d'autre | **Priorité n° 1** : devient notre référence |

Chauffe : TrulyInbox gratuit pour 1 boîte (10 emails/jour) ou 29 $/mois pour 3 boîtes. Prix relevés le 20/12/2026.

## Client café : les questions du premier rendez-vous

- **Le stock** : grains, sacs, capsules, consommables ? Combien de lieux ?
- **Aujourd'hui** : Excel, papier, logiciel ? Qu'est-ce qui coince ?
- **Utilisateurs** : combien, sur ordinateur, téléphone, tablette en entrepôt ?
- **Fonctions** : alertes de réappro, codes-barres, commandes fournisseurs, dates de torréfaction, inventaire ?
- **Liens** : caisse, e-commerce, compta, ERP ?
- **Cadre** : pour quand, quel budget, qui décide et signe ?

Pas de prix au premier rendez-vous : « On vous envoie une proposition chiffrée sous 48 heures. » Ibrahim chiffre.

## La boîte d'envoi

Jamais d'emails à froid depuis l'adresse principale : un **domaine secondaire** (ex. le même nom en .fr).

1. Acheter domaine + boîte Mail Basic chez IONOS, une adresse par personne (`amine@`, `youssef@`).
2. SPF, DKIM, DMARC : vérifier dans IONOS *Domaines > DNS*, activer DKIM, ajouter `_dmarc` en TXT : `v=DMARC1; p=none; rua=mailto:amine@VOTRE-DOMAINE`. Demander à Ibrahim si une ligne manque.
3. Lancer la chauffe (TrulyInbox), 2 à 3 semaines, et la laisser tourner après.
4. Tester sur mail-tester.com : viser 9/10 ou plus.
5. Monter doucement : 5/jour à la main pendant la chauffe, puis 10-20/jour avec l'outil, 30-50 maximum par boîte.

## L'IA : sers-t'en pour tout ce qui s'écrit

Comptes rendus, propositions, relances, préparation des rendez-vous : donne tes notes en vrac, l'IA rend un document propre. Ton travail : le contact client et la relecture.

- **Azzedine** (Discord, `@Azzedine …`, ou en privé) : questions sur l'agence, rédaction, envoi des documents. IA locale, gratuite et illimitée.
- **Qwen local** (Assistant-Agence.exe) : tout ce qui contient des infos client.
- **Une IA en ligne (ChatGPT ou équivalent)** : propositions longues, sans infos sensibles du client.

Exemple : « Voici mes notes en vrac d'un appel avec un prospect. Fais-en un compte rendu clair : besoin, contraintes, budget, délai, qui décide, prochaines étapes. Ne rajoute rien qui n'est pas dans mes notes. »

Règles : relire chaque chiffre, nom et date ; ne jamais inventer de références ni de résultats ; infos sensibles d'un client dans le Qwen local seulement.

## Installer l'outil de prospection (Windows)

1. **IA locale** : double-cliquer `Assistant-Agence.exe` (dossier qwen-youssef). Il installe Ollama et le modèle « agence ». Carte AMD : pilote Radeon à jour d'abord.
2. **Prospection.exe** : envoyé par Ibrahim, ou GitHub > Actions > workflow « Prospection » > Artifacts. Le mettre dans `Documents\Prospection`.
3. **Lancer** : double-clic ; si Windows bloque : *Informations complémentaires* > *Exécuter quand même*. La page s'ouvre sur `http://127.0.0.1:8765`. Laisser la fenêtre noire ouverte.
4. **Réglages** : agence, signataire, adresse postale, signature, offre. Boîte IONOS : SMTP `smtp.ionos.fr` 587, IMAP `imap.ionos.fr` 993, identifiant = adresse complète. Puis *Tester l'IA*, *Tester SMTP*, *M'envoyer un test*.
5. **Trouver** : grandes entreprises et ETI de France par département, villes d'Espagne/Italie/Portugal, ou CSV.
6. **Prospects** : *Préparer avec l'IA* (note sur 100, explication, email), relire, *Approuver* ou *Rejeter*. Rien ne part sans approbation.
7. **Envoi** : *Lancer l'envoi*. Rythme réglé, heures de bureau, relances, STOP gérés tout seuls. *Arrêter* coupe tout.

Espagne et Italie : consentement préalable obligatoire même en B2B, l'outil bloque l'envoi sans la case cochée et sa preuve. Portugal : adresses génériques (`info@`, `geral@`) acceptées. Le dossier `donnees` contient le mot de passe de la boîte : ne jamais le partager.

## Sellbird

Sellbird fait la même chose en plus complet : il trouve aussi les décideurs par leur nom, gère les réponses et a un tableau de bord. Tu l'installes avec Ibrahim en partage d'écran : c'est la mission 4 de ta liste. En attendant, commence avec notre outil. Voir [les missions](10-missions-amine.md).

Sources : codeur.com/pages/tarifs-codeur-com, ionos.com/mail, trulyinbox.com/pricing, github.com/ethanplusai/sellbird. Pas un avis juridique.
