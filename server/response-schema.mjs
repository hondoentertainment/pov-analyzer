import { z } from 'zod';

export const EditorRowSchema = z
  .object({
    line: z.number().int().positive(),
    original: z.string(),
    status: z.enum(['ok', 'issue', 'suggestion']),
    notes: z.string(),
    suggested: z.string().nullable(),
  })
  .strict();

/**
 * @param {unknown[]} mergedLines
 */
export function assertValidEditorRows(mergedLines) {
  z.array(EditorRowSchema).parse(mergedLines);
}
