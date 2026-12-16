// expect: react/jsx-key, react-hooks/rules-of-hooks
import { useState } from 'react';

export function List({ items, show }: { items: string[]; show: boolean }) {
  if (show) {
    useState(0);
  }
  return <ul>{items.map(item => <li>{item}</li>)}</ul>;
}
