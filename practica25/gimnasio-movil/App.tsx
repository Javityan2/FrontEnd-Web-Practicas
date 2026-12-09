import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { TarjetaClase } from './src/componentes/TarjetaClase.tsx';
import { useClases } from './src/hooks/useClases.ts';
import { useDistancia } from './src/hooks/useDistancia.ts';

export default function App() {
  const { clases, cargando, error, reintentar } = useClases();
  const distancia = useDistancia();
  const [abierta, setAbierta] = useState<number | null>(null);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={estilos.pantalla}>
        <StatusBar style="dark" />
        <View style={estilos.encabezado}>
          <Text style={estilos.titulo}>Gimnasio Titanes</Text>
          <Text style={estilos.distancia} accessibilityLiveRegion="polite">
            {distancia.tipo === 'buscando' && 'Buscando tu ubicación…'}
            {distancia.tipo === 'sin-permiso' && 'Sin permiso de ubicación'}
            {distancia.tipo === 'error' && distancia.mensaje}
            {distancia.tipo === 'listo' && `Estás a ${distancia.km.toFixed(1)} km del gimnasio`}
          </Text>
          {distancia.tipo === 'listo' && <Text style={estilos.aclaracion}>Distancia en línea recta · ITSON Náinari</Text>}
        </View>
        {cargando && clases.length === 0 ? (
          <View style={estilos.cargando}>
            <ActivityIndicator size="large" color="#1fa8e0" />
            <Text>Cargando clases…</Text>
          </View>
        ) : (
          <FlatList
            data={clases}
            extraData={abierta}
            keyExtractor={(clase) => String(clase.id)}
            contentContainerStyle={estilos.lista}
            refreshing={cargando}
            onRefresh={reintentar}
            ListHeaderComponent={error ? (
              <View style={estilos.error}>
                <Text style={estilos.errorTexto} accessibilityRole="alert">{error}</Text>
                <Pressable accessibilityRole="button" onPress={reintentar} style={estilos.boton}>
                  <Text style={estilos.botonTexto}>Reintentar</Text>
                </Pressable>
              </View>
            ) : undefined}
            ListEmptyComponent={!error ? <Text style={estilos.vacio}>No hay clases disponibles.</Text> : undefined}
            renderItem={({ item }) => (
              <TarjetaClase
                clase={item}
                abierta={abierta === item.id}
                onPress={() => setAbierta((actual) => actual === item.id ? null : item.id)}
              />
            )}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#f4f7fa' },
  encabezado: { backgroundColor: '#0f2233', padding: 16, gap: 4 },
  titulo: { color: '#fff', fontSize: 22, fontWeight: '800' },
  distancia: { color: '#8cc63f', fontSize: 14, fontWeight: '600' },
  aclaracion: { color: '#d3deea', fontSize: 12 },
  lista: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  cargando: { padding: 40, alignItems: 'center', gap: 12 },
  vacio: { padding: 24, color: '#6b7f93', textAlign: 'center' },
  error: { padding: 16, alignItems: 'center', gap: 12 },
  errorTexto: { color: '#a8324a', textAlign: 'center' },
  boton: { backgroundColor: '#1fa8e0', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  botonTexto: { color: '#fff', fontWeight: '700' },
});
