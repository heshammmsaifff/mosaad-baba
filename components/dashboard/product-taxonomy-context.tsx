"use client";

import { createContext, useContext } from "react";
import type { CategoryRow, SubCategoryRow } from "@/lib/catalog";

/**
 * Categories and sub-categories for the product edit modals.
 *
 * Every row on the products page renders a <ProductFormModal>, and passing the
 * taxonomy as props meant both lists were serialised into the RSC payload once
 * per row. Holding them in context sends them exactly once per page instead.
 */
type Taxonomy = {
  categories: CategoryRow[];
  subcategories: SubCategoryRow[];
  /** How many products are currently flagged as featured, across the whole catalogue. */
  featuredCount: number;
  /** How many products currently carry the "best seller" badge. */
  bestSellerCount: number;
};

const ProductTaxonomyContext = createContext<Taxonomy>({
  categories: [],
  subcategories: [],
  featuredCount: 0,
  bestSellerCount: 0,
});

export function ProductTaxonomyProvider({
  categories,
  subcategories,
  featuredCount,
  bestSellerCount,
  children,
}: Taxonomy & { children: React.ReactNode }) {
  // The object identity only changes when the server sends new lists.
  return (
    <ProductTaxonomyContext.Provider value={{ categories, subcategories, featuredCount, bestSellerCount }}>
      {children}
    </ProductTaxonomyContext.Provider>
  );
}

export function useProductTaxonomy(): Taxonomy {
  return useContext(ProductTaxonomyContext);
}
