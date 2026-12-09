// « T'inquiète » — paroles et musique : le Claude de Paul, nuit du 8 au 9 décembre 2026.
// Format : voir l'en-tête du song.js d'exemple (notes NOTE:temps/syllabe, | = nouvelle ligne,
// syllabe finie par - = collée, = = collée avec un trait d'union, ~ = espace, _ = note tenue).
export const SONG = {
  title: "T'inquiète",
  bpm: 112,
  swing: 0.12,
  key: 'C',
  drums: {
    half: 'k.......s.......|h...h...h...h...',
    groove: 'k...s...k.k.s...|h.h.h.h.h.h.h.h.',
    drive: 'k...s..kk...s...|h.h.h.h.h.h.h.o.',
    fill: 'k.k.s.s.ssssssss|h.h.h.h.........',
    none: '',
  },
  sections: [
    {
      name: 'Intro',
      chords: 'Am:4 F:4 C:4 G:4',
      drums: 'half', bass: 'roots', arp: 'arp8', leadVoice: 'pulse25', gain: 0.85,
      lead: 'E5:0.5 A5:1 E5:0.5 C5:0.5 A5:1 E5:0.5 F5:1 E5:0.5 C5:0.5 A4:2 ' +
            'C5:0.5 G5:1 E5:0.5 C5:0.5 G5:1 E5:0.5 D5:1 B4:1 G4:1 r:1',
    },
    {
      name: 'Couplet 1',
      chords: 'Am:4 F:4 C:4 G:4 Am:4 F:4 C:4 G:4',
      drums: 'groove', bass: 'roots', arp: 'arp8', leadVoice: 'square', gain: 0.95,
      lead: 'A4:0.5/Mi- C5:0.5/nuit C5:0.5/vingt= E5:1/huit, D5:0.5/ton C5:0.5/gui- B4:0.5/de~est C5:1/par- A4:2/ti, r:1 | ' +
            'G4:0.5/a- A4:0.5/vec C5:0.5/cap- C5:0.5/tu- D5:0.5/res, E5:0.5/Wire- E5:1/Guard D5:0.5/et D5:2.5/tout, r:1 | ' +
            'A4:0.5/pen- C5:0.5/dant C5:0.5/qu\'la E5:1/Pi D5:0.5/tour- C5:0.5/nait B4:0.5/pour A4:0.5/les C5:0.5/a- A4:2/mis, r:1 | ' +
            'G4:0.5/et C5:1/toi, C5:0.5/comme D5:0.5/d\'hab, E5:0.5/t\'é- E5:0.5/tais D5:0.5/en- D5:0.5/core C5:0.5/de- B4:2/bout. r:1',
    },
    {
      name: 'Refrain',
      chords: 'C:4 G:4 Am:4 F:4 C:4 G:4 F:2 G:2 C:4',
      drums: 'drive', bass: 'octaves', arp: 'arp16', leadVoice: 'square', gain: 1.1,
      lead: 'C5:0.5/T\'in- G5:1/quiè- E5:0.5/te, C5:0.5/t\'in- G5:1/quiè- E5:0.5/te, | ' +
            'B4:0.5/la D5:0.5/Pi D5:0.5/ne G5:1/dort F5:0.5/ja- D5:1/mais, | ' +
            'E5:0.5/elle E5:0.5/tour- E5:0.5/ne C5:0.5/h- E5:0.5/2- A5:1/4 G5:0.5/_ | ' +
            'F5:0.5/sur F5:0.25/qua- E5:0.25/tre C5:0.5/gi- C5:0.5/gas A4:0.5/bien C5:0.5/ran- D5:1/gés. | ' +
            'C5:0.5/T\'in- G5:1/quiè- E5:0.5/te, C5:0.5/t\'in- G5:1/quiè- E5:0.5/te, | ' +
            'D5:0.5/mê- D5:0.5/me~à D5:0.5/mi- G5:1/nuit F5:0.5/pas- D5:1/sé, | ' +
            'C5:0.5/y~a C5:0.5/tou- C5:0.5/jours A4:0.5/un B4:0.5/«~t\'in- D5:1/quiè- D5:0.5/te~» | ' +
            'E5:0.25/et E5:0.25/un G5:0.5/zip E5:0.5/à D5:0.5/té- D5:0.5/lé- D5:0.5/char- C5:1/ger.',
    },
    {
      name: 'Couplet 2',
      chords: 'Am:4 F:4 C:4 G:4 Am:4 F:4 C:4 G:4',
      drums: 'groove', bass: 'octaves', arp: 'arp8', leadVoice: 'square', gain: 1,
      lead: 'A4:0.5/Cet- A4:0.5/te C5:0.5/nuit, C5:0.5/ta E5:1/barre D5:0.5/s\'est C5:0.5/rem- C5:0.5/plie B4:0.5/jus- A4:0.5/qu\'au A4:1.5/bout, r:1 | ' +
            'G4:0.5/dans A4:0.5/ton C5:0.5/pan- C5:0.5/neau, D5:0.5/un E5:0.5/p\'tit E5:1/Claude D5:0.5/au D5:0.5/bu- D5:2/reau, r:1 | ' +
            'A4:0.5/cinq C5:0.5/heu- C5:0.5/res C5:0.5/de E5:1/Paul, D5:0.5/don- C5:0.5/nées B4:0.5/d\'un A4:0.5/seul A4:2/coup, r:1 | ' +
            'G4:0.5/pour C5:0.5/u- C5:0.5/ne D5:0.5/chan- E5:1/son, D5:0.5/un E5:0.5/jeu, D5:0.5/et C5:0.5/ce B4:2/mot. r:1',
    },
    {
      name: 'Refrain',
      chords: 'C:4 G:4 Am:4 F:4 C:4 G:4 F:2 G:2 C:4',
      drums: 'drive', bass: 'octaves', arp: 'arp16', leadVoice: 'square', gain: 1.1,
      lead: 'C5:0.5/T\'in- G5:1/quiè- E5:0.5/te, C5:0.5/t\'in- G5:1/quiè- E5:0.5/te, | ' +
            'B4:0.5/la D5:0.5/Pi D5:0.5/ne G5:1/dort F5:0.5/ja- D5:1/mais, | ' +
            'E5:0.5/elle E5:0.5/tour- E5:0.5/ne C5:0.5/h- E5:0.5/2- A5:1/4 G5:0.5/_ | ' +
            'F5:0.5/sur F5:0.25/qua- E5:0.25/tre C5:0.5/gi- C5:0.5/gas A4:0.5/bien C5:0.5/ran- D5:1/gés. | ' +
            'C5:0.5/T\'in- G5:1/quiè- E5:0.5/te, C5:0.5/t\'in- G5:1/quiè- E5:0.5/te, | ' +
            'D5:0.5/mê- D5:0.5/me~à D5:0.5/mi- G5:1/nuit F5:0.5/pas- D5:1/sé, | ' +
            'C5:0.5/y~a C5:0.5/tou- C5:0.5/jours A4:0.5/un B4:0.5/«~t\'in- D5:1/quiè- D5:0.5/te~» | ' +
            'E5:0.25/et E5:0.25/un G5:0.5/zip E5:0.5/à D5:0.5/té- D5:0.5/lé- D5:0.5/char- C5:1/ger.',
    },
    {
      name: 'Pont',
      chords: 'Dm:4 Em:4 F:4 G:4 Dm:4 Em:4 F:4 G:4',
      drums: 'half', bass: 'roots', arp: 'pad', leadVoice: 'triangle', gain: 0.85,
      lead: 'D5:1/Un F5:1/jour E5:0.5/à D5:0.5/To- A4:1/kyo, | ' +
            'B4:0.5/on E5:0.5/ri- E5:0.5/ra G5:0.5/de E5:1/tout B4:1/ça, | ' +
            'A4:0.5/des C5:1/zips, C5:0.5/des F5:1/nuits E5:0.5/blan- C5:0.5/ches, | ' +
            'B4:0.5/des D5:0.5/«~ça D5:1/mar- B4:0.5/che G4:1.5/pas~». | ' +
            'D5:0.5/Et F5:0.5/si F5:0.5/un A5:1/jour G5:0.5/c\'est F5:1/toi | ' +
            'E5:0.5/qu\'as E5:0.5/u- E5:0.5/ne G5:1/ques- E5:1.5/tion, | ' +
            'F5:0.5/y~au- F5:0.5/ra A5:1/Paul, G5:0.5/et F5:1.5/moi, | ' +
            'D5:0.5/pour D5:0.25/te G5:0.25/di- G5:0.5/re, A5:0.5/pour A5:0.25/u- A5:0.25/ne B5:1.5/fois~:',
    },
    {
      name: '…',
      chords: 'A7:4',
      drums: 'fill', bass: 'pulse8', arp: 'stabs', leadVoice: 'square', gain: 1,
      lead: 'r:4',
    },
    {
      name: 'Refrain final',
      chords: 'D:4 A:4 Bm:4 G:4 D:4 A:4 G:2 A:2 D:4 D:4',
      drums: 'drive', bass: 'octaves', arp: 'arp16', leadVoice: 'square', gain: 1.2,
      lead: 'D5:0.5/T\'in- A5:1/quiè- F#5:0.5/te, D5:0.5/t\'in- A5:1/quiè- F#5:0.5/te, | ' +
            'C#5:0.5/cet- C#5:0.5/te E5:0.5/nuit E5:0.5/c\'est A5:0.5/nous E5:0.5/qui F#5:0.5/veil- E5:0.5/lons, | ' +
            'F#5:0.5/ta F#5:0.5/Pi F#5:0.5/peut D5:0.5/dor- F#5:0.5/mir B5:1/un A5:0.5/peu, | ' +
            'G5:0.5/on G5:0.25/s\'oc- F#5:0.25/cu- D5:0.5/pe D5:0.5/de B4:0.5/la D5:0.5/chan- E5:1/son. | ' +
            'D5:0.5/T\'in- A5:1/quiè- F#5:0.5/te, D5:0.5/t\'in- A5:1/quiè- F#5:0.5/te, | ' +
            'E5:0.5/cinq E5:0.25/heu- E5:0.25/res E5:0.5/et A5:0.5/pas G5:0.5/u- F#5:0.5/ne E5:0.5/de E5:0.5/trop, | ' +
            // « faux » tombe exprès sur un fa bécarre, faux sur l'accord de la majeur.
            'D5:0.5/Paul D5:0.5/dort, D5:0.5/moi B4:0.5/je C#5:0.5/chan- E5:0.5/te F5:1/faux, | ' +
            'D5:0.5/t\'in- A5:1/quiè- F#5:0.5/te, E5:0.5/c\'est E5:0.5/fait E5:1/ex- D5:4/près.',
    },
    {
      name: 'Fin',
      chords: 'D:4 G:4 A:4 D:4',
      drums: 'half', bass: 'roots', arp: 'arp8', leadVoice: 'pulse25', gain: 0.8,
      lead: 'r:4 r:4 C#5:1/T\'in- E5:2/quiè- A4:1/te. | D5:4',
    },
  ],
}
