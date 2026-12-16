// expect: n/no-deprecated-api
import { parse } from 'node:url';

export const host = parse('https://example.com').host;
