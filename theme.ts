import { StyleSheet } from 'react-native';

export const colors = {
    primary: '#007AFF',
    secondary: '#FF9500',
    background: '#FFFFFF',
    text: '#000000',
    textSecondary: '#666666',
    border: '#CCCCCC',
};

export const globalStyles = StyleSheet.create({
    // Contenedores comunes
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: colors.background,
    },
    card: {
        backgroundColor: colors.background,
        borderRadius: 8,
        padding: 16,
        marginVertical: 8,
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },

    // Texto
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 16,
    },
    subtitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 12,
    },
    body: {
        fontSize: 16,
        color: colors.text,
        lineHeight: 24,
    },
    caption: {
        fontSize: 14,
        color: colors.textSecondary,
    },

    // Botones
    buttonPrimary: {
        backgroundColor: colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonOrange: {
        backgroundColor: colors.secondary,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonRed: {
        backgroundColor: 'red',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonGreen: {
        backgroundColor: 'green',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonBlue: {
        backgroundColor: 'blue',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonGray: {
        backgroundColor: 'gray',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: colors.background,
        fontSize: 16,
        fontWeight: '600',
    },
    confirmButton: {
        backgroundColor: 'green',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: 'red',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    editButton: {
        backgroundColor: colors.secondary,
        fontSize: 16,
        fontWeight: '600',
    },

    // Inputs
    input: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        marginBottom: 16,
    },

    // Botón flotante
    floatingButton: {
        position: 'absolute',
        bottom: 70,
        right: 30,
        width: 70,
        height: 70,
        borderRadius: 30,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    floatingButtonText: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.background,
    },

    // Espaciados
    marginSmall: { margin: 8 },
    marginMedium: { margin: 16 },
    marginLarge: { margin: 24 },
    paddingSmall: { padding: 8 },
    paddingMedium: { padding: 16 },
    paddingLarge: { padding: 24 },
});