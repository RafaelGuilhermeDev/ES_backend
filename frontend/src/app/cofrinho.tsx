import { Text } from '../components/controles';
import { useFinancas } from '../context/FinancasContext';
import { parseValorDecimal } from '../utils/valores';
import { exibirAviso } from '../utils/avisos';
import { useRouter } from 'expo-router';
import { Bell, ChevronRight, Home, PiggyBank, Settings, Target } from 'lucide-react-native';
import { useState } from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useCofrinho } from '../context/CofrinhoContext';

export default function CofrinhoScreen() {
  const router = useRouter();
  const { nome } = useFinancas();
  const { caixinhas, adicionarCaixinha } = useCofrinho();

  const [nomeObjetivo, setNomeObjetivo] = useState('');
  const [valorDesejado, setValorDesejado] = useState('');
  const [observacoes, setObservacoes] = useState('');

  function formatarMoeda(valor: number) {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  async function handleCriarCofrinho() {
    if (!nomeObjetivo.trim()) {
      exibirAviso('Atenção', 'Digite o nome do seu objetivo na barra verde.');
      return;
    }

    const numeroLimpo = parseValorDecimal(valorDesejado);

    if (isNaN(numeroLimpo) || numeroLimpo <= 0) {
      exibirAviso('Atenção', 'Informe um valor desejado válido maior que zero.');
      return;
    }

    if (!(await adicionarCaixinha(nomeObjetivo.trim(), numeroLimpo, observacoes.trim()))) return;

    setNomeObjetivo('');
    setValorDesejado('');
    setObservacoes('');
    exibirAviso('Sucesso!', 'Seu cofrinho foi criado com saldo inicial R$ 0,00.');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* 1. TOPO / HEADER PADRÃO */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Image
            source={require('../../assets/images/perfil_contaki.jpg')}
            style={styles.avatarImage}
          />
          <Text style={styles.userName} numberOfLines={1}>
            {nome.split(' ')[0]}
          </Text>
        </View>

        <View style={styles.logoCenterBox}>
          <Image
            source={require('../../assets/images/logo-contaki.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
        </View>

        <TouchableOpacity style={styles.notificationBtn}>
          <Bell size={28} color="#000" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* 2. TÍTULO DA PÁGINA */}
        <View style={styles.titleContainer}>
          <Text style={styles.pageTitle}>Cofrinho</Text>
          <Text style={styles.pageSubtitle}>Aprenda a guardar o seu dinheiro!</Text>
        </View>

        {/* 3. BARRA VERDE CUSTOMIZÁVEL (SEM SETA) */}
        <View style={styles.greenInputBar}>
          <TextInput
            style={styles.greenInputText}
            placeholder="Digite seu objetivo (ex: Bicicleta Nova)"
            placeholderTextColor="rgba(255,255,255,0.75)"
            value={nomeObjetivo}
            onChangeText={setNomeObjetivo}
          />
        </View>

        {/* 4. LINHA: OBJETIVO DESEJADO */}
        <View style={styles.valueRow}>
          <View style={styles.valueBox}>
            <Text style={styles.currencyPrefix}>R$</Text>
            <TextInput
              style={styles.valueInput}
              placeholder="0,00"
              placeholderTextColor="#64748B"
              keyboardType="decimal-pad"
              value={valorDesejado}
              onChangeText={setValorDesejado}
            />
          </View>
          <Text style={styles.valueLabel}>Objetivo desejado</Text>
        </View>

        {/* 5. LINHA: VALOR GUARDADO (COMEÇA EM ZERO) */}
        <View style={styles.valueRow}>
          <View style={[styles.valueBox, styles.readOnlyBox]}>
            <Text style={styles.valueStaticText}>R$ 0,00</Text>
          </View>
          <Text style={styles.valueLabel}>Valor Guardado{'\n'}inicial</Text>
        </View>

        {/* 6. CAIXA DE OBSERVAÇÕES */}
        <View style={styles.obsBox}>
          <Text style={styles.obsLabel}>Observações:</Text>
          <TextInput
            style={styles.obsInput}
            multiline
            placeholder="Escreva anotações sobre essa meta..."
            placeholderTextColor="#94A3B8"
            value={observacoes}
            onChangeText={setObservacoes}
          />
        </View>

        {/* 7. BOTÃO CRIAR COFRINHO */}
        <TouchableOpacity style={styles.createBtn} onPress={handleCriarCofrinho}>
          <Text style={styles.createBtnText}>Criar cofrinho</Text>
        </TouchableOpacity>

        {/* 8. LISTA DE CAIXINHAS CRIADAS */}
        {caixinhas.length > 0 && (
          <View style={styles.caixinhasList}>
            <Text style={styles.sectionLabel}>Suas caixinhas (toque para abrir):</Text>
            {caixinhas.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.caixinhaCard}
                onPress={() =>
                  router.push({
                    pathname: '/caixinha-detalhe',
                    params: { id: item.id },
                  })
                }
              >
                <View>
                  <Text style={styles.caixinhaCardTitle}>{item.nome}</Text>
                  <Text style={styles.caixinhaCardSub}>
                    Guardado: {formatarMoeda(item.valorGuardado)} de{' '}
                    {formatarMoeda(item.objetivoValor)}
                  </Text>
                </View>
                <ChevronRight size={28} color="#FFFFFF" />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* 9. TAB BAR / MENU INFERIOR (COFRINHO ATIVO) */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={styles.tabItem} onPress={() => router.replace('/home')}>
          <Home size={24} color="#5F6368" />
          <Text style={styles.tabText}>Início</Text>
        </TouchableOpacity>

        {/* Botão Alvo conectado */}
        <TouchableOpacity style={styles.tabItem} onPress={() => router.replace('/alvo')}>
          <Target size={24} color="#5F6368" />
          <Text style={styles.tabText}>Alvo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem}>
          <View style={styles.activeTabBackground}>
            <PiggyBank size={22} color="#1E5C3F" />
            <Text style={[styles.tabText, styles.activeTabText]}>Cofrinho</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} onPress={() => router.push('/perfil')}>
          <Settings size={24} color="#5F6368" />
          <Text style={styles.tabText}>Configurações</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    height: 72,
    backgroundColor: '#CBE5D9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  userInfo: {
    maxWidth: '40%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
  },
  userName: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  logoCenterBox: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  headerLogo: {
    width: '100%',
    maxWidth: 185,
    height: 54,
  },
  notificationBtn: {
    padding: 4,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 780,
    alignSelf: 'center',
    padding: 20,
    paddingBottom: 110,
  },
  titleContainer: {
    marginBottom: 18,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 19,
    color: '#1E1E1E',
    lineHeight: 25,
  },
  greenInputBar: {
    backgroundColor: '#2E7D5C',
    borderRadius: 20,
    paddingHorizontal: 20,
    height: 62,
    justifyContent: 'center',
    marginBottom: 18,
    elevation: 2,
  },
  greenInputText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 16,
  },
  valueBox: {
    width: 155,
    height: 56,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: '#1E1E1E',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  readOnlyBox: {
    backgroundColor: '#F1F5F9',
  },
  currencyPrefix: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    marginRight: 4,
  },
  valueInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  valueStaticText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  valueLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000000',
    flex: 1,
  },
  obsBox: {
    borderWidth: 1.2,
    borderColor: '#1E1E1E',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 14,
    minHeight: 120,
    marginTop: 4,
    marginBottom: 18,
  },
  obsLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000000',
    marginBottom: 6,
  },
  obsInput: {
    fontSize: 14,
    color: '#1E293B',
    textAlignVertical: 'top',
    minHeight: 75,
  },
  createBtn: {
    backgroundColor: '#36B37E',
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 36,
    alignSelf: 'center',
    marginBottom: 24,
    elevation: 2,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  caixinhasList: {
    gap: 12,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  caixinhaCard: {
    backgroundColor: '#2E7D5C',
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 2,
  },
  caixinhaCardTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  caixinhaCardSub: {
    color: '#D7EAE1',
    fontSize: 13,
    fontWeight: '500',
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 65,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 10,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabBackground: {
    backgroundColor: '#D7EAE1',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 10,
    color: '#5F6368',
    marginTop: 2,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#1E5C3F',
    fontWeight: 'bold',
  },
});
