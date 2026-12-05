import { useState } from 'react';

export default function App() {
  const [counter, setCounter] = useState(0);

  return (
    <main>
      <h1 className="text-4xl">Hello notepad {counter}</h1>
      <button className="btn" onClick={() => setCounter(counter + 1)}>
        Click me!
      </button>
    </main>
  );
}
