/** Numbers as French writes them: decimal comma, a space before the percent sign. */
export const decimal = (value, digits = 1) => value.toFixed(digits).replace('.', ',');
export const percent = value => `${Math.round(value)} %`;
