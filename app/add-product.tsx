import { Picker } from '@react-native-picker/picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getProductTypeConfig, InputField, getGlassThicknessOptions } from '../config/productTypes';
import { useQuote } from '../context/QuoteContext';
import { globalStyles } from '../theme';
import { Product } from '../types';

function generateProductName(product: Product): string {
  const { category, typeName, customFields, width, height } = product;
  const categoryName = category === 'ventana' ? 'Ventana' : 'Puerta';

  // Convertir dimensiones de cm a metros
  const widthMeters = (width / 100).toFixed(2);
  const heightMeters = (height / 100).toFixed(2);

  // Obtener tipo y grosor de vidrio si están disponibles
  const glassType = customFields.vidrio ? customFields.vidrio : '';
  const glassThickness = customFields['grosor-vidrio'] ? `${customFields['grosor-vidrio']}mm` : '';

  // Formatear el nombre
  if (glassType && glassThickness) {
    return `${categoryName} ${typeName} Cristal ${glassType} ${glassThickness}, Medidas ${widthMeters}x${heightMeters}`;
  } else {
    return `${categoryName} ${typeName}, Medidas ${widthMeters}x${heightMeters}`;
  }
}

export default function AddProduct() {
  const { typeId } = useLocalSearchParams();
  const router = useRouter();
  const { addProduct, lastFieldSelections, saveFieldSelections } = useQuote();

  const productConfig = getProductTypeConfig(typeId as string);

  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customFields, setCustomFields] = useState<Record<string, any>>({});

  useEffect(() => {
    if (productConfig) {
      // Inicializar campos dinámicos con valores por defecto o últimas selecciones
      const initialFields: Record<string, any> = {};
      productConfig.inputs.forEach((input) => {
        // Prioridad: última selección > defaultValue > undefined
        if (lastFieldSelections[input.id] !== undefined) {
          initialFields[input.id] = lastFieldSelections[input.id];
        } else if (input.defaultValue !== undefined) {
          initialFields[input.id] = input.defaultValue;
        }
      });
      setCustomFields(initialFields);
    }
  }, [productConfig]);

  const handleFieldChange = (fieldId: string, value: any) => {
    // Encontrar la configuración del input para validar min/max
    const inputConfig = productConfig?.inputs.find((input) => input.id === fieldId);
    
    // Si es un campo number, validar min y max
    if (inputConfig?.type === 'number' && value !== '') {
      const numValue = typeof value === 'string' ? parseFloat(value) : value;
      
      if (!isNaN(numValue)) {
        if (inputConfig.min !== undefined && numValue < inputConfig.min) {
          return; // No actualizar si está por debajo del mínimo
        }
        
        if (inputConfig.max !== undefined && numValue > inputConfig.max) {
          return; // No actualizar si está por encima del máximo
        }
      }
    }
    
    setCustomFields((prev) => ({ ...prev, [fieldId]: value }));
  };

  const handleAdd = () => {
    if (!productConfig) {
      Alert.alert('Error', 'Tipo de producto no válido.');
      return;
    }

    if (!width || !height) {
      Alert.alert('Error', 'Por favor, ingresa ancho y alto.');
      return;
    }

    // Validar campos requeridos
    const missingFields = productConfig.inputs
      .filter((input) => input.required && customFields[input.id] === undefined)
      .map((input) => input.label);

    if (missingFields.length > 0) {
      Alert.alert('Error', `Por favor, completa: ${missingFields.join(', ')}`);
      return;
    }

    const newProduct: Product = {
      id: Date.now().toString(),
      productName: `blank`, // Se actualizará después
      typeId: productConfig.id,
      category: productConfig.category,
      typeName: productConfig.name,
      width: parseFloat(width),
      height: parseFloat(height),
      quantity: quantity,
      customFields,
    };

    // Calcular precio si existe función
    if (productConfig.calculatePrice) {
      newProduct.price = productConfig.calculatePrice({
        width: parseFloat(width),
        height: parseFloat(height),
        ...customFields,
      });
    }

    //Set product name
    newProduct.productName = generateProductName(newProduct);
    addProduct(newProduct);
    
    // Guardar las selecciones para la próxima vez
    saveFieldSelections(customFields);

    router.push('/');
  };

  if (!productConfig) {
    return (
      <SafeAreaView style={globalStyles.container} edges={['left', 'right', 'bottom']}>
        <Text style={globalStyles.body}>Tipo de producto no encontrado.</Text>
      </SafeAreaView>
    );
  }

  const renderInputField = (input: InputField) => {
    const inputType = input.type as string;
    switch (inputType) {
      case 'text':
        return (
          <TextInput
            key={input.id}
            style={globalStyles.input}
            placeholder={input.placeholder || input.label}
            value={customFields[input.id] || ''}
            onChangeText={(value) => handleFieldChange(input.id, value)}
          />
        );
      case 'number':
        return (
          <TextInput
            key={input.id}
            style={globalStyles.input}
            placeholder={input.placeholder || input.label}
            value={customFields[input.id]?.toString() || ''}
            onChangeText={(value) => handleFieldChange(input.id, value === '' ? '' : parseFloat(value))}
            keyboardType="numeric"
          />
        );
        
      case 'number-wheel': // Igual que quantity: botones +/− y número en el centro (no edición por teclado)
        return (
          <View key={input.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <TouchableOpacity
              style={[globalStyles.buttonOrange, { paddingHorizontal: 16 }]}
              onPress={() => {
                const currentValue = customFields[input.id] ?? (input.defaultValue ?? 0);
                const candidate = currentValue - 1;
                if (input.min !== undefined && candidate < input.min) return;
                handleFieldChange(input.id, candidate);
              }}
            >
              <Text style={globalStyles.buttonText}>−</Text>
            </TouchableOpacity>

            <Text style={{ fontSize: 18, fontWeight: '600', marginHorizontal: 16, minWidth: 40, textAlign: 'center' }}>
              {customFields[input.id] ?? (input.defaultValue ?? 0)}
            </Text>

            <TouchableOpacity
              style={[globalStyles.buttonOrange, { paddingHorizontal: 16 }]}
              onPress={() => {
                const currentValue = customFields[input.id] ?? (input.defaultValue ?? 0);
                const candidate = currentValue + 1;
                if (input.max !== undefined && candidate > input.max) return;
                handleFieldChange(input.id, candidate);
              }}
            >
              <Text style={globalStyles.buttonText}>+</Text>
            </TouchableOpacity>
          </View>
        );

      case 'select':
        // Para grosor-vidrio, obtener opciones dinámicamente según el tipo de vidrio
        let optionsToRender = input.options || [];
        if (input.id === 'grosor-vidrio' && customFields.vidrio) {
          optionsToRender = getGlassThicknessOptions(customFields.vidrio);
        }

        return (
          <View key={input.id} style={[globalStyles.input, { padding: 0, marginBottom: 16 }]}>
            <Picker
              selectedValue={(customFields[input.id] || '').toString()}
              onValueChange={(value: any) => handleFieldChange(input.id, value)}
              style={{ height: 50 }}
            >
              <Picker.Item label={`Selecciona ${input.label}`} value="" />
              {optionsToRender.map((option) => (
                <Picker.Item key={option.value} label={option.label} value={option.value} />
              ))}
            </Picker>
          </View>
        );
      case 'checkbox':
        return (
          <View key={input.id} style={[globalStyles.input, { padding: 0, marginBottom: 16 }]}>
            <Switch
              value={!!customFields[input.id]}
              onValueChange={(value) => handleFieldChange(input.id, value)}
            />
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['left', 'right', 'bottom']}>
      <ScrollView>
        <Text style={globalStyles.title}>Agregar {productConfig.name}</Text>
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
            style={[globalStyles.buttonOrange, { paddingHorizontal: 16 }]}
            onPress={() => setQuantity(Math.max(1, quantity - 1))}
          >
            <Text style={globalStyles.buttonText}>−</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: '600', marginHorizontal: 16, minWidth: 40, textAlign: 'center' }}>
            {quantity}
          </Text>
          <TouchableOpacity
            style={[globalStyles.buttonOrange, { paddingHorizontal: 16 }]}
            onPress={() => setQuantity(quantity + 1)}
          >
            <Text style={globalStyles.buttonText}>+</Text>
          </TouchableOpacity>
        </View>

        {productConfig.inputs.length > 0 && (
          <>
            <Text style={[globalStyles.subtitle, { marginTop: 16 }]}>Opciones adicionales</Text>
            {productConfig.inputs.map((input) => (
              <View key={input.id}>
                <Text style={[globalStyles.caption, { marginBottom: 4, marginTop: 8 }]}>{input.label}</Text>
                {renderInputField(input)}
              </View>
            ))}
          </>
        )}

        <TouchableOpacity
          style={[globalStyles.buttonPrimary, { marginTop: 20, marginBottom: 20 }]}
          onPress={handleAdd}
        >
          <Text style={globalStyles.buttonText}>Agregar</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}