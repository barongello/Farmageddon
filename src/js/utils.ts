export function bigIntLog10(n: bigint): number {
  if (n < 0n) {
    return NaN;
  }

  const str: string = n.toString(10);

  return str.length + Math.log10(parseFloat(`0.${str}`));
}

export function bigIntFloatDivision(numerator: bigint, denominator: bigint, precision: number): number {
  const scaleFactor: bigint = 10n ** BigInt(precision);
  const scaledNumerator: bigint = numerator * scaleFactor;
  const integerResult: bigint = scaledNumerator / denominator;

  return Number(integerResult) / Number(scaleFactor);
}

export function decomposeFloat(float: number): { sgn: bigint; exponent: bigint; mantissa: bigint } {
  if (!isFinite(float)) {
    throw new Error('Input must be finite: ' + float);
  }

  const union = new DataView(new ArrayBuffer(8));
  const littleEndian: boolean = true;

  union.setFloat64(0, float, littleEndian);

  const bytes: bigint = union.getBigUint64(0, littleEndian);
  const sgn: bigint = (-1n) ** (bytes >> 63n);
  const biasedExponent: bigint = (bytes & ~(1n << 63n)) >> 52n;

  if (biasedExponent === 0n) {
    throw new Error('Subnormal floats not supported: ' + float);
  }

  const exponent: bigint = biasedExponent - 1023n;
  const mantissa: bigint = bytes & ((1n << 52n) - 1n);

  return { sgn, exponent, mantissa };
}

export function bigIntMultiplicationByFloat(n: bigint, float: number): bigint {
  if (float === 0) {
    return 0n;
  }

  const { sgn, exponent, mantissa } = decomposeFloat(float);
  const numerator: bigint = sgn * 2n ** (exponent + 1023n) * (2n ** 52n + mantissa);
  const denominator: bigint = 2n ** (1023n + 52n);

  return (2n * numerator * n + sgn * denominator) / (2n * denominator - 1n);
}

export function numberToBase26(n: number): string {
  let result: string = '';

  while (n > 25) {
    const i: number = n % 26;

    result = String.fromCharCode('a'.charCodeAt(0) + i) + result;

    n = Math.trunc(n / 26);
  }

  result = String.fromCharCode('a'.charCodeAt(0) + n - (result.length > 0 ? 1 : 0)) + result;

  return result;
}

export function formatBigNumberBase26(n: bigint): string {
  if (n < 1000n) {
    return n.toString();
  }

  const powerOfTen: number = Math.trunc(bigIntLog10(n));
  const thousands: number = Math.trunc(powerOfTen / 3);
  const denominator: bigint = 1000n ** BigInt(thousands);
  const result: number = bigIntFloatDivision(n, denominator, 3);
  const unit: string = numberToBase26(thousands - 1);

  return `${result.toFixed(1).replace('.0', '')}${unit}`;
}

const englishNumberUnits: string[] = ['k', 'm', 'b', 't', 'qa', 'qu', 'sx', 'sp', 'oc', 'no', 'dc'];

export function formatBigNumber(n: bigint): string {
  if (n < 1000n) {
    return n.toString();
  }

  const powerOfTen: number = Math.trunc(bigIntLog10(n));
  const thousands: number = Math.trunc(powerOfTen / 3);
  const denominator: bigint = 1000n ** BigInt(thousands);
  const result: number = bigIntFloatDivision(n, denominator, 3);
  const unit: string = thousands - 1 < englishNumberUnits.length ? englishNumberUnits[thousands - 1] : `e${powerOfTen}`;

  return `${result.toFixed(1).replace('.0', '')}${unit}`;
}
