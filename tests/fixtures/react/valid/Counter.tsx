import { useState } from 'react';

interface CounterProps {
  label: string;
  items: string[];
}

export function Counter({ label, items }: CounterProps) {
  const [count, setCount] = useState(0);
  return (
    <section>
      <img src="/logo.svg" alt="Logo" />
      <button type="button" onClick={() => { setCount(count + 1); }}>
        {label}
        :
        {' '}
        {count}
      </button>
      <ul>
        {items.map(item => <li key={item}>{item}</li>)}
      </ul>
    </section>
  );
}
