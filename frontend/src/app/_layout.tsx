import { Stack } from 'expo-router';
import { CofrinhoProvider } from '../context/CofrinhoContext';
import { FinancasProvider, useFinancas } from '../context/FinancasContext';

function Navegacao() {
  const { autenticado } = useFinancas();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="carregamento" />
      <Stack.Screen name="login" />
      <Stack.Screen name="recuperar" />
      <Stack.Protected guard={autenticado}>
        <Stack.Screen name="home" />
        <Stack.Screen name="perfil" />
        <Stack.Screen name="categorias" />
        <Stack.Screen name="cofrinho" />
        <Stack.Screen name="caixinha-detalhe" />
        <Stack.Screen name="extrato" />
        <Stack.Screen name="alvo" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <FinancasProvider>
      <CofrinhoProvider>
        <Navegacao />
      </CofrinhoProvider>
    </FinancasProvider>
  );
}
