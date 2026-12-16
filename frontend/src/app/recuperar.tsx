import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SafeAreaView, ScrollView, View } from 'react-native';
import { Acao, Campo, Text, ui } from '../components/controles';
import { useFinancas } from '../context/FinancasContext';
import { api } from '../services/api';
import { exibirAviso } from '../utils/avisos';

export default function Recuperar() {
  const router = useRouter();
  const { executar } = useFinancas();
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  function enviar() {
    executar(async () => {
      if (!enviado) {
        const r = await api<{ detail: string }>('/auth/recuperar/', 'POST', { email });
        exibirAviso('Recuperação de senha', r.detail);
        setEnviado(true);
      } else {
        await api('/auth/redefinir/', 'POST', { email, codigo, senha });
        exibirAviso('Senha alterada', 'Entre com a nova senha.');
        router.replace('/login');
      }
    });
  }
  return (
    <SafeAreaView style={ui.fundo}>
      <ScrollView contentContainerStyle={ui.pagina}>
        <View style={ui.painel}>
          <Text style={ui.titulo}>Recuperar acesso</Text>
          <Campo
            placeholder="E-mail"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          {enviado && (
            <>
              <Campo
                placeholder="Código recebido"
                autoCapitalize="none"
                autoCorrect={false}
                value={codigo}
                onChangeText={setCodigo}
              />
              <Campo
                secureTextEntry
                placeholder="Nova senha"
                value={senha}
                onChangeText={setSenha}
              />
            </>
          )}
          <Acao ativo titulo={enviado ? 'Redefinir senha' : 'Solicitar código'} onPress={enviar} />
          <Acao titulo="Voltar" onPress={() => router.replace('/login')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
