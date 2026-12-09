import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { urlImagen } from '../servicios/api.ts';
import type { Clase } from '../tipos.ts';

interface Props {
  clase: Clase;
  abierta: boolean;
  onPress: () => void;
}

export function TarjetaClase({ clase, abierta, onPress }: Props) {
  function tocar() {
    // El toque funciona aunque el emulador no produzca vibración física.
    void Haptics.selectionAsync().catch(() => {});
    onPress();
  }
  return (
    <Pressable
      onPress={tocar}
      accessibilityRole="button"
      accessibilityLabel={`${clase.nombre}, ${clase.categoria}, ${clase.duracionMin} minutos`}
      accessibilityHint="Muestra u oculta la descripción de la clase"
      accessibilityState={{ expanded: abierta }}
      style={({ pressed }) => [estilos.tarjeta, pressed && estilos.apretada]}
    >
      <Image source={{ uri: urlImagen(clase.imagen) }} style={estilos.imagen} accessibilityIgnoresInvertColors />
      <View style={estilos.cuerpo}>
        <Text style={estilos.nombre}>{clase.nombre}</Text>
        <Text style={estilos.minutos}>{clase.categoria} · {clase.duracionMin} min</Text>
        {abierta && <Text style={estilos.descripcion}>{clase.descripcion}</Text>}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, overflow: 'hidden', elevation: 2 },
  apretada: { opacity: 0.75 },
  imagen: { width: 96, height: 96 },
  cuerpo: { flex: 1, padding: 12, gap: 6 },
  nombre: { fontSize: 16, fontWeight: '700', color: '#0f2233' },
  minutos: { color: '#6b7f93', fontSize: 13 },
  descripcion: { color: '#33475b', fontSize: 14, lineHeight: 20 },
});
