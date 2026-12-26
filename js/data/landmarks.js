import { outline } from './icon-builders.js';

/** I traguardi dell'hangar, dal più leggero al più pesante. Pesi in tonnellate. */
export const LANDMARKS = [
  {
    name: 'Spitfire',
    detail: 'caccia della Seconda guerra mondiale, a vuoto',
    tons: 2.297,
    fact: 'Primo volo nel 1936. Ne furono costruiti più di 20.000.',
    icon: outline(
      '<path d="M3 12h15l3-2v4l-3-2"/><path d="M9 12l-3-6h3l5 6-5 6H6z"/><path d="M3 9v6"/><path d="M20 10v4"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'MB-339 Frecce Tricolori',
    detail: 'a vuoto',
    tons: 3.125,
    fact: 'Le Frecce Tricolori lo usano dal 1982: nove in formazione più il solista.',
    icon: outline(
      '<path d="M2 12h16l4 1-4 1H6z"/><path d="M9 12l2-6h2l1 6M9 14l2 5h2l1-5"/><path d="M4 12L3 8h2l2 4"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Caccia F-16',
    detail: 'a vuoto',
    tons: 8.57,
    fact: 'Primo volo nel 1974. È uno dei caccia più prodotti al mondo.',
    icon: outline(
      '<path d="M2 12h17l3 0"/><path d="M8 12l3-7h2l1 7-1 7h-2z"/><path d="M4 12l-1-3h2l2 3"/><path d="M4 12l-1 3h2l2-3"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'SR-71 Blackbird',
    detail: 'a vuoto',
    tons: 27.2,
    fact: 'Superava Mach 3. Ne furono costruiti solo 32.',
    icon: outline('<path d="M1 12l9-2 8-5h3l-2 7 2 7h-3l-8-5z"/><path d="M12 9h6M12 15h6"/>', {
      width: 1.8,
    }),
  },
  {
    name: 'Boeing 737-800',
    detail: 'a vuoto, pronto al volo',
    tons: 41.48,
    fact: 'Lungo 39,5 metri, è uno degli aerei di linea più diffusi.',
    icon: outline(
      '<path d="M21 11.5c0-1-1-1.5-2-1.5H4L2 7H1l1 5 1 1h16c1 0 2-.5 2-1.5z"/><path d="M9 10l3-5h2l-1 5M9 13l3 5h2l-1-5"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Concorde',
    detail: 'a vuoto, pronto al volo',
    tons: 78.7,
    fact: 'Volava a Mach 2 e portava un centinaio di passeggeri.',
    icon: outline('<path d="M1 12l8-1 10-7h2l-1 8 1 8h-2L9 13z"/><path d="M12 12h8"/>', {
      width: 1.8,
    }),
  },
  {
    name: 'Boeing 747-400',
    detail: 'a vuoto, pronto al volo',
    tons: 180.9,
    fact: 'Il Jumbo: apertura alare di oltre 64 metri.',
    icon: outline(
      '<path d="M22 12c0-1.2-1-2-2.5-2H5L3 6H1.5l1 6 1 1H19.5c1.5 0 2.5-.6 2.5-1z"/><path d="M19 10c-1-1.5-2.5-2-4-2"/><path d="M8 10l3-6h2.5l-1 6M8 13l3 6h2.5l-1-6"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Statua della Libertà',
    detail: 'rame e struttura interna',
    tons: 254,
    fact: 'Inaugurata nel 1886. La struttura interna è di Gustave Eiffel.',
    icon: outline(
      '<path d="M14 2c1 1 1 2 0 3"/><path d="M14 5v4"/><path d="M10 8l1-2 1 1 1-1 1 2"/><circle cx="12" cy="10" r="1.6"/><path d="M14 9l-1 3v5H10l1-5"/><path d="M8 21h8M9 17h6v4H9z"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Airbus A380',
    detail: 'a vuoto, pronto al volo',
    tons: 277,
    fact: 'Il più grande aereo passeggeri: due piani interi, quasi 80 metri di apertura alare.',
    icon: outline(
      '<path d="M22 12.5c0-1.4-1.2-2.5-2.8-2.5H5L3 6H1.5l1 6.5 1 1H19.2c1.6 0 2.8-.4 2.8-1z"/><path d="M18 10c-.5-1.5-2-2-3.5-2H9"/><path d="M8 10l3-6h3l-1 6M8 13.5l3 6h3l-1-6"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Antonov An-225 Mriya',
    detail: 'a vuoto',
    tons: 285,
    fact: 'Unico esemplare, sei motori. Distrutto a Hostomel nel 2022.',
    icon: outline(
      '<path d="M2 12h17"/><path d="M8 12l4-9h2l-1 9 1 9h-2z"/><path d="M19 8v8M17 8h4M17 16h4"/><path d="M11 6v1M10 9v1M10 14v1M11 17v1"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Stazione spaziale (ISS)',
    detail: 'senza veicoli attraccati',
    tons: 419.7,
    fact: 'Lunga 109 metri, è abitata senza interruzioni dal novembre 2000.',
    icon: outline(
      '<path d="M2 12h20"/><path d="M4 5h4v14H4zM16 5h4v14h-4z"/><path d="M6 5v14M18 5v14"/><path d="M10 9h4v6h-4z"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'U-Boot tipo VIIC',
    detail: 'dislocamento in superficie',
    tons: 769,
    fact: 'Lungo 67 metri. Fu il sommergibile tedesco più costruito della guerra.',
    icon: outline(
      '<path d="M1 14c3-2 18-2 22 0-3 3-18 3-22 0z"/><path d="M10 12.5V9h4v3.5"/><path d="M12 9V6"/><path d="M5 12.6v-1.2h2"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Space Shuttle al decollo',
    detail: 'con serbatoio e razzi pieni',
    tons: 2041,
    fact: 'Ha volato dal 1981 al 2011. Alla partenza era quasi tutto carburante.',
    icon: outline(
      '<path d="M12 2c2 2 2 5 2 8v9h-4v-9c0-3 0-6 2-8z"/><path d="M7 8v12M17 8v12"/><path d="M6 20h2M16 20h2"/><path d="M10 13l-1 6M14 13l1 6"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Saturn V',
    detail: 'al decollo, pieno di carburante',
    tons: 2800,
    fact: 'Alto 110 metri: è il razzo che ha portato l’uomo sulla Luna.',
    icon: outline(
      '<path d="M12 1v3"/><path d="M11 4h2l.5 5h-3z"/><path d="M10 9h4v11h-4z"/><path d="M10 13h4"/><path d="M10 18l-2 3h8l-2-3"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Amerigo Vespucci',
    detail: 'dislocamento a pieno carico',
    tons: 4100,
    fact: 'Varata nel 1931 a Castellammare di Stabia, è la nave più anziana in servizio nella Marina.',
    icon: outline(
      '<path d="M2 15h19l-3 5H6z"/><path d="M7 15V4M12 15V2M17 15V5"/><path d="M5 6h4M5 10h4M10 5h4M10 9h4M15 7h4M15 11h4"/><path d="M21 15l2-2"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Torre Eiffel',
    detail: 'solo la struttura in ferro',
    tons: 7300,
    fact: 'Finita nel 1889 per l’Esposizione universale di Parigi.',
    icon: outline(
      '<path d="M12 1v3"/><path d="M11 4h2l1 7h-4z"/><path d="M8 11h8"/><path d="M10 11l-3 6h10l-3-6"/><path d="M6 17h12"/><path d="M7 17l-3 5M17 17l3 5M9.5 22a2.5 2.5 0 015 0"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Torre di Pisa',
    detail: 'peso stimato',
    tons: 14500,
    fact: 'Iniziata nel 1173, finita quasi due secoli dopo.',
    icon: outline(
      '<path d="M9 21L11.5 5h5L16 21z"/><path d="M12 5l.4-2.5h3.6L16 5"/><path d="M10.9 9h5.6M10.3 13h6M9.7 17h6.4"/><path d="M6 21h13"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Portaerei Cavour',
    detail: 'dislocamento a pieno carico',
    tons: 27000,
    fact: 'Lunga 244 metri, con turbine da 120.000 cavalli.',
    icon: outline(
      '<path d="M1 13h22l-3 5H5z"/><path d="M1 13l3-2h4"/><path d="M14 13V9h4v4"/><path d="M16 9V5M14.5 6.5h3"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Titanic',
    detail: 'dislocamento a pieno carico',
    tons: 52310,
    fact: 'Lungo 269 metri, affondò nel viaggio inaugurale dell’aprile 1912.',
    icon: outline(
      '<path d="M2 14h20l-2.5 5h-15z"/><path d="M5 14v-3h14v3"/><path d="M7 11V7h2v4M11 11V7h2v4M15 11V7h2v4"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Portaerei classe Nimitz',
    detail: 'dislocamento a pieno carico',
    tons: 101600,
    fact: 'Lunga circa 333 metri, spinta da due reattori nucleari.',
    icon: outline(
      '<path d="M1 13h22l-3 5H5z"/><path d="M15 13V9h3v4"/><path d="M16.5 9V6"/><path d="M4 11h4M9 11h3"/>',
      { width: 1.8 },
    ),
  },
  {
    name: 'Empire State Building',
    detail: 'peso stimato dell’edificio',
    tons: 331000,
    fact: 'Aperto nel 1931, è stato per circa 40 anni il più alto del mondo.',
    icon: outline(
      '<path d="M12 1v3"/><path d="M10.5 4h3v3h-3z"/><path d="M9 7h6v4H9z"/><path d="M7 11h10v11H7z"/><path d="M10 14v1M14 14v1M10 18v1M14 18v1"/>',
      { width: 1.8 },
    ),
  },
];
