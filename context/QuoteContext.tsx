import React, { createContext, useContext, useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { Product } from '../types';

const QUOTES_DIR = `${FileSystem.documentDirectory}quotes/`;

interface QuoteContextType {
  products: Product[];
  addProduct: (product: Product) => void;
  updateProduct: (id: string, updatedProduct: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  lastFieldSelections: Record<string, any>;
  saveFieldSelections: (fields: Record<string, any>) => void;
  saveQuote: (quoteName: string) => Promise<void>;
  loadQuote: (quoteName: string) => Promise<void>;
  getSavedQuotes: () => Promise<string[]>;
  deleteQuote: (quoteName: string) => Promise<void>;
  clearAllProducts: () => void;
}

const QuoteContext = createContext<QuoteContextType | undefined>(undefined);

export const QuoteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [lastFieldSelections, setLastFieldSelections] = useState<Record<string, any>>({});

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

  const saveFieldSelections = (fields: Record<string, any>) => {
    setLastFieldSelections(fields);
  };

  const saveQuote = async (quoteName: string) => {
    try {
      // Asegurar que el directorio existe
      const dirInfo = await FileSystem.getInfoAsync(QUOTES_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(QUOTES_DIR, { intermediates: true });
      }

      const quoteData = {
        name: quoteName,
        date: new Date().toISOString(),
        products: products,
      };

      const filePath = `${QUOTES_DIR}${quoteName}.json`;
      await FileSystem.writeAsStringAsync(filePath, JSON.stringify(quoteData, null, 2));
    } catch (error) {
      console.error('Error guardando cotización:', error);
      throw error;
    }
  };

  const loadQuote = async (quoteName: string) => {
    try {
      const filePath = `${QUOTES_DIR}${quoteName}.json`;
      const fileContent = await FileSystem.readAsStringAsync(filePath);
      const parsed = JSON.parse(fileContent);
      setProducts(parsed.products || []);
    } catch (error) {
      console.error('Error cargando cotización:', error);
      throw error;
    }
  };

  const getSavedQuotes = async (): Promise<string[]> => {
    try {
      const dirInfo = await FileSystem.getInfoAsync(QUOTES_DIR);
      if (!dirInfo.exists) {
        return [];
      }

      const files = await FileSystem.readDirectoryAsync(QUOTES_DIR);
      const quoteFiles = files
        .filter((file) => file.endsWith('.json'))
        .map((file) => file.replace('.json', ''));
      return quoteFiles;
    } catch (error) {
      console.error('Error obteniendo cotizaciones guardadas:', error);
      return [];
    }
  };

  const deleteQuote = async (quoteName: string) => {
    try {
      const filePath = `${QUOTES_DIR}${quoteName}.json`;
      await FileSystem.deleteAsync(filePath, { idempotent: true });
    } catch (error) {
      console.error('Error eliminando cotización:', error);
      throw error;
    }
  };

  const clearAllProducts = () => {
    setProducts([]);
  };

  return (
    <QuoteContext.Provider 
      value={{ 
        products, 
        addProduct, 
        updateProduct, 
        deleteProduct, 
        lastFieldSelections, 
        saveFieldSelections,
        saveQuote,
        loadQuote,
        getSavedQuotes,
        deleteQuote,
        clearAllProducts
      }}
    >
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