/** Angka desimal gaya Indonesia: 7.5 -> "7,5" */
export const f1 = (v: number): string => {
  let r = Math.round(v * 10) / 10;
  if (Object.is(r, -0)) r = 0;
  return r.toFixed(1).replace('.', ',');
};
export const round1 = (v: number) => Math.round(v * 10) / 10;
