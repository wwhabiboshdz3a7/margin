# Quelle IA pour la prospection ?

*23 décembre 2026. Prix et modèles vérifiés en ligne les 21 au 23 décembre.*

## Le choix

**Pour prospecter : une clé OpenRouter avec Qwen4 35B.** Elle marche sur tous les PC, sans rien télécharger, pour environ 2 $ les 1 000 brouillons.

**Pour essayer et bricoler : Inferway.** Son palier gratuit est généreux, mais on évite d'y passer la prospection et les données des clients.

**Pour les documents des clients : l'IA locale.** Rien ne sort du PC.

On garde les deux, car notre outil de prospection passe de l'une à l'autre dans ses réglages.

## Comparaison

| | Clé en ligne (OpenRouter) | IA locale (Ollama) |
|---|---|---|
| Modèle conseillé | `qwen/qwen4-35b-a3b` | `qwen3.5:9b` sur une carte de 12 Go |
| Prix | 0,02 $ par million de tokens lus, 0,15 $ par million écrits, plus 5,5 % de frais à l'achat de crédit | Gratuit, hors électricité |
| PC nécessaire | N'importe lequel | Carte graphique de 10 Go ou plus |
| Données | Elles partent chez un hébergeur | Elles restent sur le PC |
| Limite | Le crédit acheté | La vitesse de la carte |

Le coût par brouillon est une **estimation** : 4 appels par brouillon, 8 000 tokens lus et 1 500 écrits à chaque appel. Cela donne environ 0,0015 $ par brouillon. On corrigera avec la vraie facture.

Les modèles gratuits d'OpenRouter ne suffisent pas : 50 requêtes par jour (1 000 après 10 $ d'achat), et aucun Qwen dans la liste au 22 décembre.

## Inferway ou OpenRouter ?

Les deux donnent une clé compatible OpenAI et proposent Qwen4 35B. Notre outil accepte les deux : il suffit de changer l'adresse et la clé.

| | Inferway | OpenRouter |
|---|---|---|
| Adresse | `https://api.inferway.ai/v1` | `https://openrouter.ai/api/v1` |
| Qwen4 35B, par million de tokens | 0,03 lus, 0,18 écrits (sans doute en dollars, l'unité n'est pas affichée) | 0,02 $ lus, 0,15 $ écrits |
| Gratuit | Jusqu'à 1,5 million de tokens par jour, sur la version « uncensored » de Qwen4 | 50 requêtes par jour, sans Qwen |
| Messages non sollicités | Ses conditions les restreignent | Rien trouvé contre l'email à froid dans ses conditions |
| Hébergement | Serveurs loués chez Vast.ai, gestion aux États-Unis | Plusieurs hébergeurs, qu'on peut filtrer |

**Le point qui bloque Inferway pour la prospection** : ses conditions restreignent les messages non sollicités et le spam. Elles ne nomment pas l'email à froid, mais le compte pourrait être coupé en pleine campagne. Il faut leur poser la question par écrit avant de s'en servir pour ça.

Le palier gratuit suffirait à environ 40 brouillons par jour, avec la même estimation que plus haut. La clé peut être réglée sur « Free tier only », pour ne jamais rien payer.

## Les Qwen possibles en local

| Modèle | Taille | Contexte | Avis |
|---|---|---|---|
| `qwen3.5:9b` | 6,6 Go | 256K | **Par défaut** : récent, et il laisse de la place sur 12 Go |
| `qwen3:14b` | 9,3 Go | 40K | Possible sur 12 Go, à comparer sur de vrais brouillons |
| `qwen2.5:14b-instruct` | 9,0 Go | 128K | Le modèle d'Azzedine. Il marche, mais il a deux ans |
| `qwen3.8:27b` | 18 Go | | Carte de 20 Go ou plus |
| `qwen4` (35B) | 37 Go | 1M | N'existe pas en 14B. Trop gros pour nos PC, donc à utiliser en ligne |
| Versions « uncensored » | 9 Go en 14B | 40K | **Non.** Voir ci-dessous |

**Pourquoi pas de version non censurée ?** Un Qwen normal n'a pas de raison de refuser un mail de prospection, donc on n'y gagne rien. Seule exception : chez Inferway, c'est la version gratuite, donc utile pour des tests. L'auteur d'une des versions les plus connues la décrit lui-même comme expérimentale.

## Ce que chaque outil accepte

| Outil | Clé compatible OpenAI | IA locale |
|---|---|---|
| Notre outil, `apps/prospection` | Oui, depuis cette mise à jour | Oui |
| Sellbird | Pas dans ses réglages, mais possible par un détour | Pas dans ses réglages, mais possible par un détour |
| Azzedine (Discord) | Non | Oui |

Le détour pour Sellbird est expliqué dans le [guide d'installation](../tools/sellbird/README.md). La connexion a été testée avec un faux serveur, pas encore avec un vrai modèle. Les mails de Sellbird ont été réglés avec un modèle plus puissant : compare dix brouillons avant de changer.

## Données personnelles

Avec une clé en ligne, le nom du contact, son entreprise et un extrait de son site partent chez l'hébergeur. Notre outil demande à OpenRouter d'écarter les hébergeurs qui collectent les données. Il faut aussi couper la conservation des données dans les réglages du compte.

## Sources

- [Tarifs et limites d'OpenRouter](https://openrouter.ai/pricing), [prix de Qwen4 35B](https://openrouter.ai/compare/qwen/qwen3.8-27b/qwen/qwen4-35b-a3b), [modèles gratuits](https://openrouter.ai/collections/free-models)
- Inferway : [documentation](https://inferway.ai/docs), [modèles et prix](https://api.inferway.ai/v1/models), [conditions](https://inferway.ai/terms), [données](https://inferway.ai/dpa)
- [Conditions d'OpenRouter](https://openrouter.ai/terms)
- Ollama : [qwen4](https://ollama.com/library/qwen4/tags), [qwen3.5](https://ollama.com/library/qwen3.5/tags), [qwen3](https://ollama.com/library/qwen3/tags), [qwen2.5 14B](https://ollama.com/library/qwen2.5:14b-instruct)
- Versions non censurées : [Qwen3 14B abliterated](https://huggingface.co/mlabonne/Qwen3-14B-abliterated)
