export type Weight = { net_kg?: number; gross_kg?: number };
export type Dimensions = { l?: number; w?: number; h?: number };

export interface PackingListItem {
  line_no?: number;
  sku?: string;
  description?: string;
  hs_code?: string;
  quantity?: number;
  uom?: string;
  weight?: Weight;
  dimensions_cm?: Dimensions;
  packages?: number;
  package_type?: string;
  lot?: string;
  serial_numbers?: string[];
  notes?: string;
}

export interface InvoiceItem {
  line_no?: number;
  sku?: string;
  description?: string;
  quantity?: number;
  uom?: string;
  unit_price?: number;
  currency?: string;
  discount?: { type: "percent" | "amount"; value: number };
  tax_rate_percent?: number;
  tax_amount?: number;
  line_total_excl_tax?: number;
  line_total_incl_tax?: number;
}

export interface DocumentMeta {
  document_type: "packing_list" | "commercial_invoice" | "unknown";
  document_number?: string;
  date?: string; // ISO-8601 YYYY-MM-DD
  seller?: string;
  buyer?: string;
  incoterms?: string;
  po_number?: string;
  currency?: string;
  payment_terms?: string;
}

export interface PackingListDoc {
  document_metadata: DocumentMeta;
  items: PackingListItem[];
  totals?: {
    total_quantity?: number;
    total_packages?: number;
    total_net_weight_kg?: number;
    total_gross_weight_kg?: number;
  };
}

export interface InvoiceDoc {
  document_metadata: DocumentMeta;
  items: InvoiceItem[];
  totals?: {
    subtotal_excl_tax?: number;
    tax_total?: number;
    shipping?: number;
    other_charges?: number;
    grand_total?: number;
    currency?: string;
  };
}

export interface ExtractionResult {
  source_files: string[];
  packing_list?: PackingListDoc | PackingListDoc[];
  invoice?: InvoiceDoc | InvoiceDoc[];
  raw_text_by_file?: Record<string, string[]>; // per page raw text (useful for debugging)
}
