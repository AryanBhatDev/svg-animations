/**
 * An icon's motion in one sentence, read from the comment that opens its
 * <name>.motion.ts ("// bell: it rings. ..."): the first sentence after
 * "<name>: ", capitalised, or undefined when the file doesn't open that way.
 * scripts/build-icons.mjs indexes these into lib/icons/motion-lines.generated.ts
 * for page descriptions.
 */
export function motionLine(source: string, name: string): string | undefined {
  const lines = source.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`// ${name}: `));
  if (start === -1) return undefined;
  const comment: string[] = [lines[start].slice(`// ${name}: `.length)];
  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith("// ")) break;
    comment.push(line.slice(3));
  }
  const sentence = comment.join(" ").match(/^(.+?[.?!])(?:\s|$)/)?.[1];
  if (!sentence) return undefined;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
