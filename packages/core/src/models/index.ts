// Region filter: one byte per region index, 1 where the region is admitted.
export type BinaryFilter = Uint8Array;

// Number-type filter: a bit per engine number type id (TYPE_ID_MASK_BY_NUMBER_TYPE), concrete types only. The general description is no filterable type; the resolver keeps it as the structural fallback.
export type NumberTypeFilter = number;
