import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuote } from '../../context/QuoteContext';
import { globalStyles } from '../../theme';

export default function EditProduct() {
  const { id } = useLocalSearchParams();
  const { products, updateProduct, deleteProduct } = useQuote();
  const router = useRouter();

  const product = products.find((p) => p.id === id);

  const [width, setWidth] = useState(product?.width.toString() || '');
  const [height, setHeight] = useState(product?.height.toString() || '');
  const [quantity, setQuantity] = useState(product?.quantity || 1);

  useEffect(() => {
    if (product) {
      setWidth(product.width.toString());
      setHeight(product.height.toString());
      setQuantity(product.quantity || 1);
    }
  }, [product]);

  const handleUpdate = () => {
    if (!width || !height) {
      Alert.alert('Error', 'Por favor, completa todos los campos.');
      return;
    }
    updateProduct(id as string, {
      width: parseFloat(width),
      height: parseFloat(height),
      quantity: quantity,
    });
    router.back();
  };

  const handleDelete = () => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Estás seguro de que deseas eliminar este producto?',
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Eliminar',
          onPress: () => {
            deleteProduct(id as string);
            router.back();
          },
          style: 'destructive',
        },
      ]
    );
  };

  if (!product) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['left', 'right', 'bottom']}>
        <Text style={globalStyles.body}>Producto no encontrado.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container} edges={['left', 'right', 'bottom']}>
      <ScrollView>
        <Text style={globalStyles.title}>Editar {product.typeName}</Text>
        <Text style={[globalStyles.subtitle, { marginTop: 16 }]}>Dimensiones</Text>
        <TextInput
          style={globalStyles.input}
          placeholder="Ancho (cm)"
          value={width}
          onChangeText={setWidth}
          keyboardType="numeric"
        />
        <TextInput
          style={globalStyles.input}
          placeholder="Alto (cm)"
          value={height}
          onChangeText={setHeight}
          keyboardType="numeric"
        />
        
        <Text style={[globalStyles.subtitle, { marginTop: 16 }]}>Cantidad</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <TouchableOpacity
            style={[globalStyles.buttonSecondary, { paddingHorizontal: 16 }]}
            onPress={() => setQuantity(Math.max(1, quantity - 1))}
          >
            <Text style={globalStyles.buttonText}>−</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: '600', marginHorizontal: 16, minWidth: 40, textAlign: 'center' }}>
            {quantity}
          </Text>
          <TouchableOpacity
            style={[globalStyles.buttonSecondary, { paddingHorizontal: 16 }]}
            onPress={() => setQuantity(quantity + 1)}
          >
            <Text style={globalStyles.buttonText}>+</Text>
          </TouchableOpacity>
        </View>
        
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 20, marginBottom: 20 }}>
          <TouchableOpacity style={[globalStyles.buttonPrimary, { flex: 1 }]} onPress={handleUpdate}>
            <Text style={globalStyles.buttonText}>Actualizar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[globalStyles.buttonPrimary, { flex: 1, backgroundColor: 'red' }]} onPress={handleDelete}>
            <Text style={globalStyles.buttonText}>Borrar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
