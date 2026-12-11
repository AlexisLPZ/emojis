# Emojis 😀

Copier-coller des emojis, sans publicité ni pistage : **https://alexislpz.github.io/emojis/**

- Recherche en **français et en anglais en même temps** (`ours` ou `bear` → 🐻), sans accents ni majuscules requis
- Catégories dans la barre latérale, récents et favoris (gardés dans le navigateur)
- Teint de peau global (👋 👋🏻 👋🏼 👋🏽 👋🏾 👋🏿)
- Un clic copie l'emoji et l'ajoute à la zone de composition, pour copier plusieurs emojis d'un coup
- Interface en français ou en anglais, indépendante de la langue de recherche
- Mode clair / sombre
- Seuls les emojis que votre système sait afficher sont proposés

Raccourcis : `/` pour chercher, `Entrée` copie le premier résultat, `Échap` efface la recherche.

## Développement

```bash
npm install
npm run dev     # http://localhost:5173/emojis/
npm test
npm run build
```

Vite + TypeScript, sans framework. Les noms et mots-clés viennent des annotations
[Unicode CLDR](https://cldr.unicode.org/) via [emojibase-data](https://emojibase.dev) ;
`scripts/build-data.mjs` en tire `src/data/emojis.json` avant chaque `dev`, `build` et `test`.

Pour une nouvelle version d'Unicode : `npm update emojibase-data`.

Chaque push sur `main` est déployé sur GitHub Pages par `.github/workflows/deploy.yml`.

## Licence

MIT. Données emoji : licence Unicode (CLDR) et MIT (Emojibase).
