# Calculatrice d'inflation personnelle

L'inflation officielle décrit le panier moyen des ménages. Ce projet calcule la
vôtre, à partir de vos dépenses et des données ouvertes de l'Insee.

**Site : https://qgiraux.github.io/inflation_calculator/**

## Utilisation

Node 22.18 ou plus récent.

```sh
npm install
npm run donnees   # télécharge l'IPC et met à jour public/data
npm run dev       # ouvre la page en local
npm test
```

## Données

Source : Insee, jeu [DS_IPC_PRINC](https://catalogue-donnees.insee.fr/fr/catalogue/recherche/DS_IPC_PRINC),
Licence Ouverte 2.0. L'API ne demande pas de clé.

- `ipc-recent.json` : l'année en cours et les deux précédentes, pour l'affichage initial
- `ipc-complet.json` : tout l'historique depuis 1996, à charger à la demande

Une GitHub Action les met à jour le 20 du mois, puis redéploie le site. Si un contrôle échoue (poids qui
ne totalisent pas 10 000, écart avec l'indice officiel…), les anciennes données
restent en place.

## Méthode

Chaque année, les parts du panier s'appliquent à l'évolution des prix depuis le
mois de décembre précédent ; les années sont ensuite raccordées en décembre.
C'est la méthode de l'Insee. Avec les poids officiels, le calcul redonne l'indice
publié : c'est le test principal du projet.

## Limites

- L'indice ne couvre ni les remboursements de crédit immobilier, ni les impôts, ni l'épargne.
- Le résultat dépend de la répartition de vos dépenses, pas des prix de vos magasins.
- L'historique suppose que cette répartition est restée la même.
- Un poste récent suit l'indice de sa catégorie parente avant sa création.
