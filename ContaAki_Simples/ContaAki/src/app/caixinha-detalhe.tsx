import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Home,
  Minus,
  PiggyBank,
  Plus,
  Settings,
  Target,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useCofrinho } from '../context/CofrinhoContext';

export default function CaixinhaDetalheScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { caixinhas, movimentarCaixinha } = useCofrinho();

  const caixinha = caixinhas.find((c) => c.id === id);

  const [valorInput, setValorInput] = useState('');
  const [descricaoInput, setDescricaoInput] = useState('');

  if (!caixinha) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerEmpty}>
          <Text style={styles.emptyHistoryText}>Caixinha não encontrada.</Text>
          <TouchableOpacity onPress={() => router.replace('/cofrinho')}>
            <Text style={styles.backLinkText}>Voltar para o Cofrinho</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const objetivoAtingido = caixinha.valorGuardado >= caixinha.objetivoValor;

  function formatarMoeda(valor: number) {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  function parseValorDecimal(texto: string): number {
    const limpo = texto.trim().replace(/[^\d.,]/g, '');
    if (!limpo) return NaN;

    if (limpo.includes(',') && limpo.includes('.')) {
      return parseFloat(limpo.replace(/\./g, '').replace(',', '.'));
    }

    return parseFloat(limpo.replace(',', '.'));
  }

  function handleChangeValor(texto: string) {
    const apenasValidos = texto.replace(/[^0-9.,]/g, '');
    setValorInput(apenasValidos);
  }

  async function handleMovimentar(tipo: 'entrada' | 'retirada') {
    const valorNumerico = parseValorDecimal(valorInput);

    if (isNaN(valorNumerico) || valorNumerico <= 0) {
      Alert.alert('Valor inválido', 'Digite um valor maior que zero (ex: 55,55).');
      return;
    }

    const valorExato = Math.round(valorNumerico * 100) / 100;

    if (tipo === 'retirada' && valorExato > caixinha!.valorGuardado) {
      Alert.alert(
        'Saldo insuficiente',
        `Você possui apenas ${formatarMoeda(
          caixinha!.valorGuardado
        )} nesta caixinha. O saldo não pode ficar negativo.`
      );
      return;
    }

    const saldoAnterior = caixinha!.valorGuardado;
    const sucesso = await movimentarCaixinha(
      caixinha!.id,
      valorExato,
      tipo,
      descricaoInput
    );

    if (sucesso) {
      setValorInput('');
      setDescricaoInput('');

      if (
        tipo === 'entrada' &&
        saldoAnterior < caixinha!.objetivoValor &&
        saldoAnterior + valorExato >= caixinha!.objetivoValor
      ) {
        Alert.alert('Objetivo concluído!', 'parabens voce atingiu o seu objetivo!!');
      }
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#CBE5D9" />

      {/* 1. HEADER PADRÃO */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Image
            source={require('../../assets/images/perfil_contaki.jpg')}
            style={styles.avatarImage}
          />
          <Text style={styles.userName}>Usuário</Text>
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
        contentContainerStyle={styles.scrollContent}
      >
        {/* Botão Voltar */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.replace('/cofrinho')}
        >
          <ArrowLeft size={20} color="#1E5C3F" />
          <Text style={styles.backBtnText}>Voltar para Cofrinho</Text>
        </TouchableOpacity>

        {/* 2. TÍTULO E SUBTÍTULO */}
        <Text style={styles.pageTitle}>{caixinha.nome}</Text>
        <Text style={styles.pageSubtitle}>
          Meta: {formatarMoeda(caixinha.objetivoValor)}
        </Text>

        {/* MENSAGEM DE PARABÉNS QUANDO O LIMITE É ATINGIDO */}
        {objetivoAtingido && (
          <View style={styles.congratsBanner}>
            <Text style={styles.congratsText}>
              parabens voce atingiu o seu objetivo!!
            </Text>
          </View>
        )}

        {/* 3. PÍLULA COM SALDO GUARDADO */}
        <View style={styles.saldoPill}>
          <Text style={styles.saldoPillLabel}>Guardado: </Text>
          <Text style={styles.saldoPillValue}>
            {formatarMoeda(caixinha.valorGuardado)}
          </Text>
        </View>

        {/* 4. CONTROLE DE ADICIONAR / RETIRAR DINHEIRO */}
        <View style={styles.actionCard}>
          <Text style={styles.actionCardTitle}>Movimentar caixinha</Text>

          <TextInput
            style={styles.input}
            placeholder="Valor (ex: 55,55)"
            placeholderTextColor="#64748B"
            keyboardType="decimal-pad"
            value={valorInput}
            onChangeText={handleChangeValor}
          />

          <TextInput
            style={styles.input}
            placeholder="Descrição opcional (ex: Economia da semana)"
            placeholderTextColor="#64748B"
            value={descricaoInput}
            onChangeText={setDescricaoInput}
          />

          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => handleMovimentar('entrada')}
            >
              <Plus size={18} color="#FFF" />
              <Text style={styles.actionBtnText}>Adicionar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.withdrawBtn,
                caixinha.valorGuardado <= 0 && styles.disabledBtn,
              ]}
              disabled={caixinha.valorGuardado <= 0}
              onPress={() => handleMovimentar('retirada')}
            >
              <Minus size={18} color="#FFF" />
              <Text style={styles.actionBtnText}>Retirar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5. HISTÓRICO DE TRANSAÇÕES */}
        <Text style={styles.historySectionTitle}>Histórico da caixinha</Text>

        {caixinha.transacoes.length === 0 ? (
          <Text style={styles.emptyHistoryText}>
            Nenhuma movimentação ainda. Adicione um valor acima para começar!
          </Text>
        ) : (
          caixinha.transacoes.map((item) => (
            <View key={item.id} style={styles.transactionBlock}>
              <Text style={styles.dateHeader}>{item.data}</Text>
              <View style={styles.transactionRow}>
                <Text style={styles.transactionDesc}>{item.descricao}</Text>
                <Text
                  style={[
                    styles.transactionAmount,
                    item.tipo === 'entrada'
                      ? styles.positiveAmount
                      : styles.negativeAmount,
                  ]}
                >
                  {item.tipo === 'entrada'
                    ? `+ ${formatarMoeda(item.valor)}`
                    : `- ${formatarMoeda(item.valor)}`}
                </Text>
              </View>
              <View style={styles.divider} />
            </View>
          ))
        )}
      </ScrollView>

      {/* 6. TAB BAR INFERIOR */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => router.replace('/home')}
        >
          <Home size={24} color="#5F6368" />
          <Text style={styles.tabText}>Início</Text>
        </TouchableOpacity>

        {/* Botão Alvo conectado */}
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => router.replace('/alvo')}
        >
          <Target size={24} color="#5F6368" />
          <Text style={styles.tabText}>Alvo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => router.replace('/cofrinho')}
        >
          <View style={styles.activeTabBackground}>
            <PiggyBank size={22} color="#1E5C3F" />
            <Text style={[styles.tabText, styles.activeTabText]}>Cofrinho</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem}>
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
  centerEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backLinkText: {
    color: '#2E7D5C',
    marginTop: 12,
    fontWeight: 'bold',
    fontSize: 16,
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
    padding: 20,
    paddingBottom: 110,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  backBtnText: {
    color: '#1E5C3F',
    fontSize: 14,
    fontWeight: '600',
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
    marginBottom: 14,
  },
  congratsBanner: {
    backgroundColor: '#36B37E',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 16,
    alignItems: 'center',
    elevation: 2,
  },
  congratsText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  saldoPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#1E1E1E',
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginBottom: 22,
  },
  saldoPillLabel: {
    fontSize: 17,
    fontWeight: '500',
    color: '#1E1E1E',
  },
  saldoPillValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D5C',
  },
  actionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 24,
  },
  actionCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 12,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: '#2E7D5C',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#000000',
    marginBottom: 10,
    backgroundColor: '#F8F9FA',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  addBtn: {
    flex: 1,
    backgroundColor: '#2E7D5C',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  withdrawBtn: {
    flex: 1,
    backgroundColor: '#A94442',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  disabledBtn: {
    backgroundColor: '#CBD5E1',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  historySectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4B5563',
    marginBottom: 14,
  },
  emptyHistoryText: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 20,
  },
  transactionBlock: {
    marginBottom: 16,
  },
  dateHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4B5563',
    marginBottom: 8,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  transactionDesc: {
    fontSize: 16,
    color: '#000000',
    flex: 1,
    paddingRight: 12,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  positiveAmount: {
    color: '#2E7D5C',
  },
  negativeAmount: {
    color: '#A94442',
  },
  divider: {
    height: 1.2,
    backgroundColor: '#4B5563',
    marginTop: 10,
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