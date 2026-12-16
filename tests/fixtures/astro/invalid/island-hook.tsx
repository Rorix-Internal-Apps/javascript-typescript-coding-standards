// expect: react-hooks/rules-of-hooks
import { useState } from 'react';

export function Island({ show }: { show: boolean }) {
  if (show) {
    useState(0);
  }
  return <p>Island</p>;
}
