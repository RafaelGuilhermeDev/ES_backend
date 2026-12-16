import { Text, Periodo } from '../components/controles';
import { useRouter } from 'expo-router';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Home,
  PiggyBank,
  Settings,
  Target,
} from 'lucide-react-native';
import {
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useCofrinho } from '../context/CofrinhoContext';
import { useFinancas } from '../context/FinancasContext';

export default function HomeScreen() {
  const router = useRouter();
  const { estado, resumo, nome, sair, ocupado } = useFinancas();
  const { caixinhas } = useCofrinho();

  function formatarMoeda(valor: number) {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  const totalEntradas = resumo.entradas;
  const totalSaidas = resumo.saidas;

  const totalGuardadoCaixinhas = caixinhas.reduce((acc, item) => acc + item.valorGuardado, 0);

  const saldoAtual = resumo.saldo;

  const resumosMensais: string[] = [];
  if (estado.transacoes.length || resumo.saldoAcumulado || totalGuardadoCaixinhas) {
    if (totalEntradas > 0) {
      resumosMensais.push(`Você recebeu ${formatarMoeda(totalEntradas)} neste mês`);
    }
    if (totalSaidas > 0) {
      resumosMensais.push(`Você gastou ${formatarMoeda(totalSaidas)} neste mês`);
    }
    if (totalGuardadoCaixinhas > 0) {
      resumosMensais.push(`Saldo atual de ${formatarMoeda(totalGuardadoCaixinhas)} nas caixinhas`);
    }
    resumosMensais.push(`Saldo acumulado: ${formatarMoeda(resumo.saldoAcumulado)}`);
    resumosMensais.push(
      `Saldo do mês: ${formatarMoeda(saldoAtual)} (${saldoAtual < 0 ? 'negativo' : saldoAtual > 0 ? 'positivo' : 'zerado'})`,
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* 1. TOPO / HEADER */}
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

        <TouchableOpacity
          style={styles.notificationBtn}
          disabled={ocupado}
          onPress={async () => {
            if (await sair()) router.replace('/login');
          }}
        >
          <Text>Sair</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* 2. BOAS-VINDAS */}
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeTitle}>Olá, {nome || 'Usuário'}!</Text>
          <Text style={styles.welcomeSubtitle}>Quais são as metas de hoje?</Text>
        </View>

        {/* 3. SUA ORGANIZAÇÃO */}
        <View style={styles.greenCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Sua organização</Text>

            <TouchableOpacity
              style={styles.extratoTotalShortcut}
              onPress={() =>
                router.push({
                  pathname: '/extrato',
                  params: { filtroInicial: 'total' },
                })
              }
            >
              <FileText size={14} color="#FFFFFF" />
              <Text style={styles.extratoTotalShortcutText}>Extrato total</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.gridNav}>
            {/* Botão Entradas */}
            <TouchableOpacity
              style={styles.navItem}
              onPress={() =>
                router.push({
                  pathname: '/extrato',
                  params: { filtroInicial: 'entrada' },
                })
              }
            >
              <View style={styles.iconCircle}>
                <ArrowUp size={30} color="#FFF" />
              </View>
              <Text style={styles.navText}>Entradas</Text>
            </TouchableOpacity>

            {/* Botão Saídas */}
            <TouchableOpacity
              style={styles.navItem}
              onPress={() =>
                router.push({
                  pathname: '/extrato',
                  params: { filtroInicial: 'saida' },
                })
              }
            >
              <View style={styles.iconCircle}>
                <ArrowDown size={30} color="#FFF" />
              </View>
              <Text style={styles.navText}>Saídas</Text>
            </TouchableOpacity>

            {/* Botão Objetivos (Conectado a /alvo) */}
            <TouchableOpacity style={styles.navItem} onPress={() => router.push('/alvo')}>
              <View style={styles.iconCircle}>
                <Target size={30} color="#FFF" />
              </View>
              <Text style={styles.navText}>Objetivos</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Periodo />
        {/* 4. RESUMO MENSAL (Dinâmico) */}
        <View style={styles.greenCard}>
          <Text style={styles.cardTitle}>Resumo mensal</Text>

          <View style={styles.summaryWhiteBg}>
            {resumosMensais.length === 0 ? (
              <View style={styles.emptySummaryContainer}>
                <Text style={styles.emptySummaryText}>
                  Nenhuma movimentação registrada ainda.{'\n'}
                  Adicione suas entradas e saídas para acompanhar seu resumo aqui!
                </Text>
              </View>
            ) : (
              resumosMensais.map((mensagem, index) => (
                <View key={index} style={styles.summaryBadge}>
                  <Text style={styles.summaryBadgeText}>{mensagem}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Frase de incentivo */}
        <Text style={styles.incentiveText}>Você está cada vez mais perto dos seus objetivos!</Text>

        {/* 5. ILUSTRAÇÕES DE PERSONAGENS */}
        <View style={styles.illustrationsRow}>
          <Image
            source={{ uri: 'https://i.ibb.co/3s6qC94/coin-char-1.png' }}
            style={styles.illustrationLeft}
            resizeMode="contain"
          />
          <Image
            source={{ uri: 'https://i.ibb.co/LpxZ40c/coin-char-2.png' }}
            style={styles.illustrationRight}
            resizeMode="contain"
          />
        </View>
      </ScrollView>

      {/* 6. TAB BAR / MENU INFERIOR */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={styles.tabItem}>
          <View style={styles.activeTabBackground}>
            <Home size={22} color="#1E5C3F" />
            <Text style={[styles.tabText, styles.activeTabText]}>Início</Text>
          </View>
        </TouchableOpacity>

        {/* Botão Alvo conectado */}
        <TouchableOpacity style={styles.tabItem} onPress={() => router.replace('/alvo')}>
          <Target size={24} color="#5F6368" />
          <Text style={styles.tabText}>Alvo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} onPress={() => router.replace('/cofrinho')}>
          <PiggyBank size={24} color="#5F6368" />
          <Text style={styles.tabText}>Cofrinho</Text>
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
    paddingBottom: 100,
  },
  welcomeContainer: {
    marginBottom: 20,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 18,
    color: '#333333',
    fontWeight: '400',
  },
  greenCard: {
    backgroundColor: '#2E7D5C',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  extratoTotalShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 5,
  },
  extratoTotalShortcutText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  gridNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  navItem: {
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  navText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  summaryWhiteBg: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    minHeight: 140,
    justifyContent: 'center',
    gap: 8,
  },
  emptySummaryContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  emptySummaryText: {
    color: '#64748B',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  summaryBadge: {
    backgroundColor: '#3FB17F',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  summaryBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  incentiveText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#2c2c2c',
    marginVertical: 10,
    fontWeight: '500',
  },
  illustrationsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 10,
    paddingHorizontal: 10,
  },
  illustrationLeft: {
    width: 60,
    height: 60,
  },
  illustrationRight: {
    width: 75,
    height: 75,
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
