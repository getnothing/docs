// A site need not depend on @getnothing/docs (ui does not, to avoid a cycle): the import resolves to this package.
import { CodeBlock, Kbd } from '@getnothing/docs';

export default function ApiPage({ name, example }: { name: string; example: string }) {
  return (
    <>
      <p>The {name} component, documented from code.</p>
      <h2 id="props">Props</h2>
      <p>None.</p>
      <h2 id="example">Example</h2>
      <p>
        Press <Kbd>Enter</Kbd>.
      </p>
      <CodeBlock className="shiki" dangerouslySetInnerHTML={{ __html: example }} />
    </>
  );
}
