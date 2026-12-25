// Le logo : un mât et une manche à air en trois bandes. Une seule couleur, sur ciel, blanc ou noir.
export const formes = `<path d="M5 6h4.5v38H5zM13 8l9.2 1.6v18.8L13 30zM25.2 10.2l7.8 1.4v14.8l-7.8 1.4zM36 12.1l7 1.3v11.2l-7 1.3z"/>`;
export const logo = (couleur = "currentColor") =>
  `<svg viewBox="0 0 48 48" fill="${couleur}" aria-hidden="true" focusable="false">${formes}</svg>`;
export const icone = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#74c5ff" d="M0 0h48v48H0z"/><g fill="#0a0a0a" transform="translate(6 5.5) scale(.77)">${formes}</g></svg>`;
