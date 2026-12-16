import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { SafeAreaView, ScrollView, View } from 'react-native';
import { Acao, Campo, Text, ui } from '../components/controles';
import { useFinancas } from '../context/FinancasContext';
import { confirmar } from '../utils/avisos';
import type { Categoria, Tipo } from '../domain/financeiro';

function Linha({ cat }: { cat: Categoria }) {
  const { alterar, rotulo } = useFinancas();
  const [editar, setEditar] = useState(false);
  const [nome, setNome] = useState(cat.nome);
  const rota = '/categorias/' + cat.id + '/';
  return (
    <View style={ui.painel}>
      <Text style={ui.titulo}>{rotulo(cat)}</Text>
      {editar && <Campo value={nome} onChangeText={setNome} placeholder="Novo nome" />}
      <View style={ui.linha}>
        {editar ? (
          <>
            <Acao
              ativo
              titulo="Salvar"
              onPress={async () => {
                if (await alterar(rota, 'PATCH', { nome })) setEditar(false);
              }}
            />
            <Acao titulo="Cancelar" onPress={() => setEditar(false)} />
          </>
        ) : (
          <>
            <Acao
              titulo="Renomear"
              onPress={() => {
                setNome(cat.nome);
                setEditar(true);
              }}
            />
            <Acao
              perigo
              titulo="Excluir"
              onPress={() =>
                confirmar('Excluir ' + rotulo(cat) + '?', () => alterar(rota, 'DELETE'))
              }
            />
          </>
        )}
      </View>
    </View>
  );
}

export default function CategoriasScreen() {
  const router = useRouter();
  const { tipo: inicial } = useLocalSearchParams<{ tipo?: string }>();
  const { categoriasDetalhes, alterar } = useFinancas();
  const [tipo, setTipo] = useState<Tipo>(inicial === 'entrada' ? 'entrada' : 'saida');
  const [nome, setNome] = useState('');
  const [pai, setPai] = useState<string | null>(null);
  const lista = categoriasDetalhes.filter((c) => c.tipo === tipo);
  async function criar() {
    if (await alterar('/categorias/', 'POST', { nome, tipo, pai })) {
      setNome('');
      setPai(null);
    }
  }
  return (
    <SafeAreaView style={ui.fundo}>
      <ScrollView contentContainerStyle={ui.pagina} keyboardShouldPersistTaps="handled">
        <View style={ui.linha}>
          <Acao
            titulo="Voltar"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          />
          <Text style={ui.titulo}>Categorias</Text>
        </View>
        <View style={ui.linha}>
          {(['entrada', 'saida'] as const).map((t) => (
            <Acao
              key={t}
              titulo={t === 'entrada' ? 'Entradas' : 'Saídas'}
              ativo={tipo === t}
              onPress={() => {
                setTipo(t);
                setPai(null);
              }}
            />
          ))}
        </View>
        <View style={ui.painel}>
          <Campo placeholder="Nome da categoria" value={nome} onChangeText={setNome} />
          {tipo === 'saida' && (
            <>
              <Text>Vincular a uma categoria principal</Text>
              <View style={ui.linha}>
                <Acao titulo="Independente" ativo={!pai} onPress={() => setPai(null)} />
                {lista
                  .filter((c) => !c.pai)
                  .map((c) => (
                    <Acao
                      key={c.id}
                      titulo={c.nome}
                      ativo={pai === c.id}
                      onPress={() => setPai(c.id)}
                    />
                  ))}
              </View>
            </>
          )}
          <Acao
            ativo
            titulo={pai ? 'Adicionar subcategoria' : 'Adicionar categoria'}
            onPress={criar}
          />
        </View>
        {lista.map((c) => (
          <Linha key={c.id} cat={c} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
