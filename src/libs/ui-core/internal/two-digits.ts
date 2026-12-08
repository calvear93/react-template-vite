/**
 * A number written with two digits at least: the day and the month of a date,
 * the hour and the minutes of a time.
 *
 * @example
 * ```ts
 * twoDigits(5); // '05'
 * ```
 *
 * @param amount - a whole number, zero or more
 *
 * @returns the number, with a zero before it when it has one digit
 */
export const twoDigits = (amount: number) => String(amount).padStart(2, '0');
