import { MetadataPlaceholders } from '@telixon/core/registry/models';
import { FormattingContext } from '@telixon/engine';

// Assembles the engine formatting context from a display mask and the load-time placeholders.
export function buildFormattingContext(
  mask: string,
  nationalNumber: string,
  placeholders: MetadataPlaceholders,
  nationalPrefix?: string,
): FormattingContext {
  const context: FormattingContext = {
    inputMask: mask,
    nationalNumber,
    digitPlaceholder: placeholders.digitPlaceholder,
    nationalPrefixPlaceholder: placeholders.nationalPrefixPlaceholder,
    ignoredDigitPlaceholder: placeholders.ignoredDigitPlaceholder,
  };
  if (nationalPrefix !== undefined) context.nationalPrefix = nationalPrefix;
  return context;
}
