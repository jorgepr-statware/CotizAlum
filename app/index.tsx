import { Link } from 'expo-router';
import React, { useState } from 'react';
import { Alert, FlatList, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuote } from '../context/QuoteContext';
import { globalStyles } from '../theme';
import { Product } from '../types';

export default function Index() {
  const { products, deleteProduct, saveQuote, loadQuote, getSavedQuotes, deleteQuote, clearAllProducts } = useQuote();
  const [quoteName, setQuoteName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [savedQuotes, setSavedQuotes] = useState<string[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<string | null>(null);

  const handleSaveQuote = async () => {
    if (!quoteName.trim()) {
      Alert.alert('Error', 'Por favor, ingresa un nombre para la cotización.');
      return;
    }
    
    if (products.length === 0) {
      Alert.alert('Error', 'No hay productos para guardar.');
      return;
    }

    try {
      await saveQuote(quoteName);
      Alert.alert('Éxito', `Cotización "${quoteName}" guardada correctamente.`);
      setQuoteName('');
      setShowSaveDialog(false);
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar la cotización.');
    }
  };

  const handleLoadQuote = async () => {
    try {
      const quotes = await getSavedQuotes();
      setSavedQuotes(quotes);
      setSelectedQuote(null);
      setShowLoadDialog(true);
    } catch (error) {
      Alert.alert('Error', 'No se pudo cargar la lista de cotizaciones.');
    }
  };

  const handleSelectQuoteToLoad = async (quote: string) => {
    Alert.alert(
      'Cargar cotización',
      `¿Deseas cargar la cotización "${quote}"? Los productos actuales serán reemplazados.`,
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Cargar',
          onPress: async () => {
            try {
              await loadQuote(quote);
              setShowLoadDialog(false);
              Alert.alert('Éxito', `Cotización "${quote}" cargada correctamente.`);
            } catch (error) {
              Alert.alert('Error', 'No se pudo cargar la cotización.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteQuote = async (quote: string) => {
    Alert.alert(
      'Eliminar cotización',
      `¿Deseas eliminar la cotización "${quote}"?`,
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Eliminar',
          onPress: async () => {
            try {
              await deleteQuote(quote);
              const updatedQuotes = savedQuotes.filter((q) => q !== quote);
              setSavedQuotes(updatedQuotes);
              setSelectedQuote(null);
              Alert.alert('Éxito', 'Cotización eliminada correctamente.');
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar la cotización.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteSelectedQuote = () => {
    if (!selectedQuote) {
      Alert.alert('Aviso', 'Por favor, selecciona una cotización para eliminar.');
      return;
    }
    handleDeleteQuote(selectedQuote);
  };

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
          <TouchableOpacity style={globalStyles.buttonOrange}>
            <Text style={globalStyles.buttonText}>Editar</Text>
          </TouchableOpacity>
        </Link>
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['left', 'right', 'bottom']}>
      {/* Header con botones */}
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        <TouchableOpacity 
          style={[globalStyles.buttonBlue, { flex: 1 }]}
          onPress={() => setShowSaveDialog(true)}
        >
          <Text style={globalStyles.buttonText}>Guardar</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[globalStyles.buttonGreen, { flex: 1 }]}
          onPress={handleLoadQuote}
        >
          <Text style={globalStyles.buttonText}>Cargar</Text>
        </TouchableOpacity>
      </View>

      {/* Modal para guardar */}
      {showSaveDialog && (
        <View style={{ 
          backgroundColor: 'white', 
          padding: 16, 
          borderRadius: 8, 
          marginBottom: 16,
          borderWidth: 1,
          borderColor: '#ddd'
        }}>
          <Text style={globalStyles.subtitle}>Guardar Cotización</Text>
          <TextInput
            style={globalStyles.input}
            placeholder="Nombre de la cotización"
            value={quoteName}
            onChangeText={setQuoteName}
          />
          <View style={{ flexDirection: 'column', gap: 10, marginTop: 10 }}>
            <TouchableOpacity 
              style={[globalStyles.buttonBlue, { flex: 1 }]}
              onPress={handleSaveQuote}
            >
              <Text style={globalStyles.buttonText}>Guardar</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[globalStyles.buttonRed, { flex: 1 }]}
              onPress={() => {
                setShowSaveDialog(false);
                setQuoteName('');
              }}
            >
              <Text style={globalStyles.buttonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Modal para cargar */}
      {showLoadDialog && (
        <View style={{ 
          backgroundColor: 'white', 
          padding: 16, 
          borderRadius: 8, 
          marginBottom: 16,
          borderWidth: 1,
          borderColor: '#ddd'
        }}>
          <Text style={globalStyles.subtitle}>Cargar Cotización</Text>
          {savedQuotes.length === 0 ? (
            <Text style={globalStyles.body}>No hay cotizaciones guardadas.</Text>
          ) : (
            <View style={{ maxHeight: 200 }}>
              <FlatList
                data={savedQuotes}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => setSelectedQuote(item)}
                    onLongPress={() => handleDeleteQuote(item)}
                    style={{ 
                      paddingVertical: 8, 
                      paddingHorizontal: 8,
                      borderBottomWidth: 1, 
                      borderBottomColor: '#eee',
                      backgroundColor: selectedQuote === item ? '#e3f2fd' : 'transparent'
                    }}
                  >
                    <Text style={[globalStyles.body, { fontWeight: selectedQuote === item ? '600' : '400' }]}>{item}</Text>
                    <Text style={[globalStyles.caption, { marginTop: 2 }]}>Presiona para seleccionar • Mantén presionado para eliminar</Text>
                  </TouchableOpacity>
                )}
                scrollEnabled
              />
            </View>
          )}
          <View style={{ gap: 10, marginTop: 10 }}>
            <TouchableOpacity 
              style={[globalStyles.buttonGreen, selectedQuote ? { opacity: 1 } : { opacity: 0.5 }]}
              onPress={() => {
                if (selectedQuote) {
                  handleSelectQuoteToLoad(selectedQuote);
                }
              }}
              disabled={!selectedQuote}
            >
              <Text style={globalStyles.buttonText}>Cargar Seleccionada</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[globalStyles.buttonRed, selectedQuote ? { opacity: 1 } : { opacity: 0.5 }]}
              onPress={handleDeleteSelectedQuote}
              disabled={!selectedQuote}
            >
              <Text style={globalStyles.buttonText}>Borrar Seleccionada</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[globalStyles.buttonOrange]}
              onPress={() => {
                setShowLoadDialog(false);
                setSelectedQuote(null);
              }}
            >
              <Text style={globalStyles.buttonText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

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
