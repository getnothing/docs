import { Children, isValidElement, type ReactNode } from 'react';

/** A numbered procedure: each `###` heading and what follows it is one step. */
export function Steps({ children }: { children?: ReactNode }) {
  const steps: ReactNode[][] = [];
  for (const child of Children.toArray(children)) {
    if ((isValidElement(child) && child.type === 'h3') || steps.length === 0) steps.push([]);
    steps.at(-1)?.push(child);
  }
  return (
    <ol className="nd-steps">
      {steps.map((step, index) => (
        // oxlint-disable-next-line react/no-array-index-key -- steps have no identity besides their position
        <li key={index}>{step}</li>
      ))}
    </ol>
  );
}
