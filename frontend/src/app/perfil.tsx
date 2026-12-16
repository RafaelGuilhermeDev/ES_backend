import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SafeAreaView, ScrollView, View } from 'react-native';
import { Acao, Campo, Text, ui } from '../components/controles';
import { useFinancas } from '../context/FinancasContext';
import { confirmar, exibirAviso } from '../utils/avisos';
import { dataBR, dataISO } from '../utils/valores';

export default function PerfilScreen() {
  const { perfil, salvarPerfil, excluirConta } = useFinancas();
  const router = useRouter();
  const [nome, setNome] = useState(perfil?.nome || '');
  const [telefone, setTelefone] = useState(perfil?.telefone || '');
  const [data, setData] = useState(dataBR(perfil?.nascimento || ''));
  const [tamanho, setTamanho] = useState(perfil?.tamanho_texto || 'MEDIO');
  const [senha, setSenha] = useState('');
  const [excluir, setExcluir] = useState(false);
  async function salvar() {
    if (
      await salvarPerfil({
        nome,
        telefone,
        nascimento: data ? dataISO(data) : null,
        tamanho_texto: tamanho,
      })
    )
      exibirAviso('Perfil', 'Alterações salvas.');
  }
  return (
    <SafeAreaView style={ui.fundo}>
      <ScrollView contentContainerStyle={ui.pagina} keyboardShouldPersistTaps="handled">
        <View style={ui.linha}>
          <Acao
            titulo="Voltar"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          />
          <Text style={ui.titulo}>Configurações</Text>
        </View>
        <View style={ui.painel}>
          <Text style={ui.titulo}>Perfil</Text>
          <Text>{perfil?.email}</Text>
          <Text>Nome completo</Text>
          <Campo placeholder="Nome completo" value={nome} onChangeText={setNome} />
          <Text>Telefone</Text>
          <Campo
            placeholder="Telefone opcional"
            value={telefone}
            onChangeText={setTelefone}
            keyboardType="phone-pad"
          />
          <Text>Data de nascimento</Text>
          <Campo placeholder="DD/MM/AAAA" value={data} onChangeText={setData} />
          <Text>Tamanho do texto</Text>
          <View style={ui.linha}>
            {(['PEQUENO', 'MEDIO', 'GRANDE'] as const).map((v, i) => (
              <Acao
                key={v}
                titulo={['Pequeno', 'Médio', 'Grande'][i]}
                ativo={tamanho === v}
                onPress={() => setTamanho(v)}
              />
            ))}
          </View>
          <Acao ativo titulo="Salvar perfil" onPress={salvar} />
        </View>
        <Acao titulo="Gerenciar categorias" onPress={() => router.push('/categorias')} />
        {excluir ? (
          <View style={ui.painel}>
            <Text>
              A exclusão apaga seu perfil, categorias, movimentações, planos, metas e cofrinhos de
              forma permanente.
            </Text>
            <Campo
              secureTextEntry
              placeholder="Senha atual"
              value={senha}
              onChangeText={setSenha}
            />
            <Acao
              titulo="Cancelar"
              onPress={() => {
                setExcluir(false);
                setSenha('');
              }}
            />
            <Acao
              perigo
              titulo="Excluir definitivamente"
              onPress={() =>
                confirmar(
                  'Apagar a conta e todos os dados? Esta ação não pode ser desfeita.',
                  async () => {
                    if (await excluirConta(senha)) router.replace('/login');
                  },
                )
              }
            />
          </View>
        ) : (
          <Acao perigo titulo="Excluir minha conta" onPress={() => setExcluir(true)} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
