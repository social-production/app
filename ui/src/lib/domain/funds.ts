/** A feed card's fund line (the index's `FundCard`; money in cents, deadline in micros). */
export interface FundLine {
  id: string;
  title: string;
  raised: number;
  total: number;
  currency: string;
  donors: number;
  deadline: number;
  /** `proposed`, `raising`, `buying` or `check_receipt`. */
  stage: string;
  /** The bar's colour: `low`, `mid`, `high` or `full`. */
  band: string;
}
