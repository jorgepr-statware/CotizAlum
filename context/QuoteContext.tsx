import React, { createContext, useContext, useState } from 'react';
import { Product } from '../types';

interface QuoteContextType {
  products: Product[];
  addProduct: (product: Product) => void;
  updateProduct: (id: string, updatedProduct: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export const QuoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);

  const addProduct = (product: Product) => {
    // Verificar si existe un producto idéntico
    const existingProductIndex = products.findIndex(
      (p) =>
        p.typeId === product.typeId &&
        p.category === product.category &&
        p.width === product.width &&
        p.height === product.height &&
        JSON.stringify(p.customFields) === JSON.stringify(product.customFields)
    );

    if (existingProductIndex !== -1) {
      // Producto existe: incrementar cantidad
      const updatedProducts = [...products];
      updatedProducts[existingProductIndex].quantity = (updatedProducts[existingProductIndex].quantity || 1) + (product.quantity || 1);
      setProducts(updatedProducts);
    } else {
      // Producto nuevo: agregarlo a la lista
      setProducts([...products, product]);
    }
  };

  const updateProduct = (id: string, updatedProduct: Partial<Product>) => {
    setProducts(products.map((p) => (p.id === id ? { ...p, ...updatedProduct } : p)));
  };

  const deleteProduct = (id: string) => {
    setProducts(products.filter((p) => p.id !== id));
  };

  return (
    <QuoteContext.Provider value={{ products, addProduct, updateProduct, deleteProduct }}>
      {children}
    </QuoteContext.Provider>
  );
};

export const useQuote = () => {
  const context = useContext(QuoteContext);
  if (!context) {
    throw new Error('useQuote must be used within QuoteProvider');
  }
  return context;
};