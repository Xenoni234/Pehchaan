import crypto from 'node:crypto';

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid misreading
const STATE_CODES = { Maharashtra: 'MH', Gujarat: 'GJ', Karnataka: 'KA', Delhi: 'DL', 'Uttar Pradesh': 'UP', Bihar: 'BR' };

// Same format the worker portal uses, e.g. PEH-MH-7K29Q4.
export function newPehchaanId(state) {
  let id = `PEH-${STATE_CODES[state] || 'IN'}-`;
  for (let i = 0; i < 6; i++) id += ID_ALPHABET[crypto.randomInt(ID_ALPHABET.length)];
  return id;
}
