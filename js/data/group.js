/** STORMO, il gruppo di cui fanno parte IRON, Tartan e YOLK. Questo file è uguale in tutte le app. */
const wing = (color, tip, right, notch, left) =>
  `<path fill="${color}" d="M${tip}L${right} ${notch} ${left}Z"/><path fill="#000" opacity=".22" d="M${tip}L${right} ${notch}Z"/>`;

/** Il logo: un'ala per app, ognuna nel suo colore. Se si aggiunge un'app si aggiunge un'ala. */
const LOGO = `
  <svg viewBox="60 62 392 344" aria-hidden="true">
    ${wing('#C6F432', '256 71', '336 236', '256 196', '176 236')}
    ${wing('#FF5B2E', '148 233', '228 398', '148 358', '68 398')}
    ${wing('#D3E7F5', '364 233', '444 398', '364 358', '284 398')}
  </svg>`;

export const GROUP_MARK = `<span class="group-mark">${LOGO}STORMO</span>`;
