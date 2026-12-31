export const interfaceColors = {
  teal: '#668d8e',
  tealDark: '#3d676d',
  brass: '#cfa852',
  power: '#b9791d',
  locked: '#93682c',
  terracotta: '#dc6b54',
  danger: '#983b26',
} as const;

export function applyInterfaceColors(style: CSSStyleDeclaration) {
  const { teal, tealDark, brass, power, locked, terracotta, danger } = interfaceColors;
  const properties = {
    '--teal': teal,
    '--teal-dark': tealDark,
    '--teal-soft': `${teal}24`,
    '--brass': brass,
    '--power': power,
    '--locked': locked,
    '--terracotta': terracotta,
    '--danger': danger,
  };
  for (const [name, value] of Object.entries(properties)) style.setProperty(name, value);
}
