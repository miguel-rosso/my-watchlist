/** A price alert on an instrument. `price === null` = alert armed with no threshold set yet. */
export interface PriceAlert {
  id: string;
  price: number | null;
}
