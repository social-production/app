/** Hears of every sheet that opens, and what it answers is called when that sheet closes
 * (`stores/signInPlace.ts` opens them again after signing in, ADR 0204). */
type Opened = () => () => void;

let heard: Opened = () => () => undefined;

export const watchSheets = (opened: Opened): void => void (heard = opened);
export const sheetOpened: Opened = () => heard();
