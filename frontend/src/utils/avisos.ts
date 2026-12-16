import { Alert, Platform } from 'react-native';

/** O Alert nativo não exibe mensagens no React Native Web. */
export function exibirAviso(titulo: string, mensagem: string): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(titulo + '\n\n' + mensagem);
    }
    return;
  }
  Alert.alert(titulo, mensagem);
}

export function confirmar(mensagem: string, acao: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(mensagem)) acao();
  } else {
    Alert.alert('Confirmar exclusão', mensagem, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: acao },
    ]);
  }
}
