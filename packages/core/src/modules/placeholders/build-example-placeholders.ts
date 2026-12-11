import { getRegistry } from '@telixon/core/registry';
import { MetadataPlaceholders } from '@telixon/core/registry/models';
import { formatNumber, FormattingContext, getRegionNationalPrefix, INPUT_MASK_VARIANT } from '@telixon/engine';
import { pickFormatMask } from '../number-resolver/utils/format-masks';

/** A region's example number for one type, in each format a field might use. Each is absent when the region has no such form. */
export interface Placeholders {
  /** National format, without the national (trunk) prefix. */
  readonly national?: string;
  /** National format, with the national (trunk) prefix. */
  readonly nationalWithPrefix?: string;
  /** International format, the digits after `+` and the calling code. */
  readonly international?: string;
}

// Fills a placeholder mask with the example NSN via the engine's formatter.
function fill(mask: string, nsn: string, placeholders: MetadataPlaceholders, nationalPrefix?: string): string {
  const context: FormattingContext = {
    inputMask: mask,
    nationalNumber: nsn,
    digitPlaceholder: placeholders.digitPlaceholder,
    nationalPrefixPlaceholder: placeholders.nationalPrefixPlaceholder,
    ignoredDigitPlaceholder: placeholders.ignoredDigitPlaceholder,
  };
  if (nationalPrefix !== undefined) context.nationalPrefix = nationalPrefix;
  return formatNumber(context).formatted;
}

// Derives example placeholders for a number type on demand from the shipped masks; the caller selects the format positions under the region's calling code.
export function buildExamplePlaceholders(
  exampleNsn: string,
  regionIndex: number,
  callingCodeIndex: number,
  nationalFormatIndex: number,
  internationalFormatIndex: number,
): Placeholders | null {
  const registry = getRegistry();
  const placeholders: { national?: string; nationalWithPrefix?: string; international?: string } = {};
  const length: number = exampleNsn.length;

  if (nationalFormatIndex !== -1) {
    const nationalMask: string | undefined = pickFormatMask(
      callingCodeIndex,
      nationalFormatIndex,
      INPUT_MASK_VARIANT.NATIONAL,
      length,
    );
    if (nationalMask !== undefined) {
      placeholders.national = fill(nationalMask, exampleNsn, registry.placeholders);
    }

    const prefixMask: string | undefined = pickFormatMask(
      callingCodeIndex,
      nationalFormatIndex,
      INPUT_MASK_VARIANT.NATIONAL_WITH_PREFIX,
      length,
    );
    if (prefixMask !== undefined) {
      placeholders.nationalWithPrefix = fill(
        prefixMask,
        exampleNsn,
        registry.placeholders,
        getRegionNationalPrefix(registry.metadata, regionIndex),
      );
    }
  }

  if (internationalFormatIndex !== -1) {
    const mask: string | undefined =
      pickFormatMask(callingCodeIndex, internationalFormatIndex, INPUT_MASK_VARIANT.INTERNATIONAL, length) ??
      pickFormatMask(callingCodeIndex, internationalFormatIndex, INPUT_MASK_VARIANT.NATIONAL, length);
    if (mask !== undefined) placeholders.international = fill(mask, exampleNsn, registry.placeholders);
  }

  return placeholders.national || placeholders.nationalWithPrefix || placeholders.international ? placeholders : null;
}
