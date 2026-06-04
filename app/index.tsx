import { Link } from 'expo-router';
import React from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuote } from '../context/QuoteContext';
import { globalStyles } from '../theme';
import { Product } from '../types';

export default function Index() {
  const { products, deleteProduct } = useQuote();

  const renderProduct = ({ item }: { item: Product }) => {
    const totalPrice = item.price && item.quantity ? item.price * item.quantity : item.price;
    
    return (
      <View style={globalStyles.card}>
        <Text style={globalStyles.subtitle}>{item.productName}</Text>
        <Text style={[globalStyles.caption, { marginBottom: 8 }]}>{item.category === 'ventana' ? 'Ventana' : 'Puerta'}</Text>
        <Text style={globalStyles.body}>Ancho: {item.width} cm</Text>
        <Text style={globalStyles.body}>Alto: {item.height} cm</Text>
        <Text style={[globalStyles.body, { marginTop: 4 }]}>Cantidad: {item.quantity || 1}</Text>
        {item.price !== undefined && (
          <>
            <Text style={[globalStyles.body, { marginTop: 4 }]}>Precio unitario: ${item.price.toFixed(2)}</Text>
            <Text style={[globalStyles.body, { marginTop: 4, fontWeight: '600', color: '#007AFF' }]}>Precio total: ${totalPrice?.toFixed(2)}</Text>
          </>
        )}
        <Link
          href={`/edit-product/${item.id}`}
          asChild>
          <TouchableOpacity style={globalStyles.buttonSecondary}>
            <Text style={globalStyles.buttonText}>Editar</Text>
          </TouchableOpacity>
        </Link>
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['left', 'right', 'bottom']}>
      <Text style={globalStyles.title}>Cotización de Ventanas y Puertas</Text>
      {products.length === 0 ? (
        <Text style={globalStyles.body}>No hay productos en la cotización.</Text>
      ) : (
        <FlatList
          data={[...products]}
          keyExtractor={(item) => item.id}
          renderItem={renderProduct}
        />
      )}
      <Link href="/select-product" asChild>
        <TouchableOpacity style={globalStyles.floatingButton}>
          <Text style={globalStyles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      </Link>
    </SafeAreaView>
  );
}
