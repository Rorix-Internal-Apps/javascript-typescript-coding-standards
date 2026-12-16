// expect: react-hooks/rules-of-hooks
import { useState } from 'react';

export function Toggle({ enabled }: { enabled: boolean }) {
  if (enabled) {
    const [value] = useState(1);
    return <p>{value}</p>;
  }
  return null;
}
