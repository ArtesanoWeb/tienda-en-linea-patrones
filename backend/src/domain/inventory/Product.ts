/** Producto del catálogo (inmutable). El stock no está aquí: lo lleva Inventory. */
export interface Product {
  readonly id: string;
  readonly name: string;
  readonly price: number;
}
