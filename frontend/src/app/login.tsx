import { exibirAviso } from '../utils/avisos';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useFinancas } from '../context/FinancasContext';
import {
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function LoginScreen() {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const { entrar, registrar, ocupado } = useFinancas();
  const [cadastro, setCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [confirmacao, setConfirmacao] = useState('');

  async function handleEntrar() {
    if (cadastro) {
      if (await registrar(nome, login, senha, confirmacao)) {
        setCadastro(false);
        setSenha('');
        setConfirmacao('');
        exibirAviso('Conta criada', 'Entre com seu e-mail e senha.');
      }
    } else if (await entrar(login, senha)) {
      router.replace({ pathname: '/carregamento', params: { destino: 'home' } });
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Círculos decorativos no fundo verde escuro */}
      <View style={styles.topLeftCircle} />
      <View style={styles.bottomRightCircle} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.keyboardContainer}
        >
          <View style={styles.whiteCard}>
            <Text style={styles.title}>{cadastro ? 'Crie sua conta' : 'Seja bem-vindo!'}</Text>

            {/* Caixa com borda preta ao redor dos inputs */}
            <View style={styles.innerBox}>
              {cadastro && (
                <TextInput
                  style={styles.input}
                  placeholder="Nome completo"
                  value={nome}
                  onChangeText={setNome}
                />
              )}
              <TextInput
                style={styles.input}
                placeholder="E-mail"
                keyboardType="email-address"
                placeholderTextColor="#333333"
                value={login}
                onChangeText={setLogin}
                autoCapitalize="none"
                autoCorrect={false}
              />

              <TextInput
                style={styles.input}
                placeholder="Senha"
                placeholderTextColor="#333333"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry={!mostrarSenha}
              />

              {cadastro && (
                <TextInput
                  style={styles.input}
                  placeholder="Confirme a senha"
                  secureTextEntry={!mostrarSenha}
                  value={confirmacao}
                  onChangeText={setConfirmacao}
                />
              )}
              {/* Botão Mostrar / Ocultar Senha */}
              <TouchableOpacity
                style={styles.showPasswordBtn}
                onPress={() => setMostrarSenha(!mostrarSenha)}
              >
                <Text style={styles.showPasswordText}>
                  {mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                </Text>
              </TouchableOpacity>

              {/* Botão Entrar */}
              <TouchableOpacity style={styles.enterBtn} onPress={handleEntrar} disabled={ocupado}>
                <Text style={styles.enterBtnText}>
                  {ocupado ? 'Aguarde...' : cadastro ? 'Cadastrar' : 'Entrar'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Rodapé Cadastre-se */}
            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>
                {cadastro ? 'Já tem uma conta?' : 'Não tem uma conta?'}
              </Text>
              <TouchableOpacity onPress={() => setCadastro(!cadastro)} disabled={ocupado}>
                <Text style={styles.registerLink}>{cadastro ? 'Entrar' : 'Cadastre-se'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          {!cadastro && (
            <TouchableOpacity style={{ marginTop: 16 }} onPress={() => router.push('/recuperar')}>
              <Text style={[styles.registerLink, { color: 'white', textAlign: 'center' }]}>
                Esqueci minha senha
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F4C2E', // Verde escuro do fundo
    overflow: 'hidden',
  },
  topLeftCircle: {
    position: 'absolute',
    top: -50,
    left: -60,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#2E7D5C',
  },
  bottomRightCircle: {
    position: 'absolute',
    bottom: -60,
    right: -40,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#2E7D5C',
  },
  keyboardContainer: {
    flexGrow: 1,
    paddingVertical: 22,
    width: '100%',
    maxWidth: 510,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  whiteCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 28,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 24,
  },
  innerBox: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: '#1E1E1E',
    borderRadius: 28,
    paddingVertical: 26,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  input: {
    width: '100%',
    height: 50,
    borderWidth: 1.5,
    borderColor: '#2E7D5C',
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#000000',
    backgroundColor: '#FFFFFF',
    marginBottom: 14,
  },
  showPasswordBtn: {
    alignSelf: 'flex-start',
    marginLeft: 6,
    marginBottom: 20,
  },
  showPasswordText: {
    fontSize: 13,
    color: '#1E5C3F',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  enterBtn: {
    backgroundColor: '#2E7D5C',
    paddingVertical: 12,
    paddingHorizontal: 48,
    borderRadius: 18,
    elevation: 2,
  },
  enterBtnText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  registerContainer: {
    marginTop: 22,
    alignItems: 'center',
  },
  registerText: {
    fontSize: 15,
    color: '#000000',
    marginBottom: 4,
  },
  registerLink: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1E5C3F',
    textDecorationLine: 'underline',
  },
});
