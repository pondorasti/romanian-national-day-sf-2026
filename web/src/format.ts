// Numbers follow the viewer's locale (1,845 · 1.845 · 1 845 …).
const numberFormat = new Intl.NumberFormat();
// The UI text is English, so plural word choice uses English rules.
const plural = new Intl.PluralRules("en");

/** Format a number for the viewer's locale. */
export const num = (n: number) => numberFormat.format(n);

/** "1 photo", "1,845 photos": a locale-formatted number with the right English word. */
export const count = (n: number, one: string, other = `${one}s`) =>
  `${num(n)} ${plural.select(n) === "one" ? one : other}`;
