import { isIP } from 'node:net';

/** Expand a valid IPv6 address, including an optional dotted IPv4 tail. */
function ipv6Words(address: string): number[] {
  const expandedTail = address.toLowerCase().replace(/(\d+\.\d+\.\d+\.\d+)$/, tail => {
    const bytes = tail.split('.').map(Number);
    return ((bytes[0] << 8) | bytes[1]).toString(16) + ':' + ((bytes[2] << 8) | bytes[3]).toString(16);
  });
  const [left, right] = expandedTail.split('::');
  const start = left ? left.split(':') : [];
  const end = right ? right.split(':') : [];
  return (right === undefined ? start : [...start, ...Array(8 - start.length - end.length).fill('0'), ...end]).map(word => parseInt(word, 16));
}

export function publicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0)) || (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19)));
  }
  if (isIP(address) !== 6) return false;

  const words = ipv6Words(address);
  // DNS64's well-known /96 prefix and IPv4-mapped IPv6 addresses must be
  // checked against their embedded IPv4 destination, not their prefix alone.
  const nat64 = words[0] === 0x64 && words[1] === 0xff9b && words.slice(2, 6).every(word => word === 0);
  const mapped = words.slice(0, 5).every(word => word === 0) && words[5] === 0xffff;
  if (nat64 || mapped) {
    return publicAddress([words[6] >> 8, words[6] & 255, words[7] >> 8, words[7] & 255].join('.'));
  }

  return /^2[0-9a-f]{3}:/.test(address.toLowerCase()) &&
    !(words[0] === 0x2001 && words[1] === 0xdb8);
}
