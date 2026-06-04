import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DOOR_TYPES, WINDOW_TYPES } from '../config/productTypes';
import { globalStyles } from '../theme';

export default function SelectProduct() {
  const [selectedCategory, setSelectedCategory] = useState<'ventana' | 'puerta' | null>(null);
  const router = useRouter();

  const handleSelectType = (typeId: string) => {
    router.push({
      pathname: '/add-product',
      params: { typeId },
    });
  };

  const productTypes = selectedCategory === 'ventana' ? WINDOW_TYPES : selectedCategory === 'puerta' ? DOOR_TYPES : [];

  return (
    <SafeAreaView style={globalStyles.container} edges={['left', 'right', 'bottom']}>
      {!selectedCategory ? (
        <>
          <Text style={globalStyles.title}>Selecciona tipo de producto</Text>
          <View style={{ marginTop: 20 }}>
            <TouchableOpacity
              style={globalStyles.buttonPrimary}
              onPress={() => setSelectedCategory('ventana')}
            >
              <Text style={globalStyles.buttonText}>Ventanas</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[globalStyles.buttonSecondary, { marginTop: 12 }]}
              onPress={() => setSelectedCategory('puerta')}
            >
              <Text style={globalStyles.buttonText}>Puertas</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <Text style={globalStyles.title}>
            Selecciona tipo de {selectedCategory === 'ventana' ? 'ventana' : 'puerta'}
          </Text>
          <ScrollView style={{ flex: 1, marginTop: 16 }}>
            {productTypes.map((type) => (
              <TouchableOpacity
                key={type.id}
                style={[
                  globalStyles.card,
                  { paddingVertical: 20, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#007AFF' },
                ]}
                onPress={() => handleSelectType(type.id)}
              >
                <Text style={globalStyles.subtitle}>{type.name}</Text>
                <Text style={[globalStyles.caption, { marginTop: 4 }]}>{type.description}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity
            style={[globalStyles.buttonSecondary, { marginTop: 12 }]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={globalStyles.buttonText}>Atrás</Text>
          </TouchableOpacity>
        </>
      )}
    </SafeAreaView>
  );
}