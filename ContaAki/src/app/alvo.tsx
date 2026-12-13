import { useRouter } from 'expo-router';
import {
    Bell,
    ChevronDown,
    ChevronUp,
    Home,
    PiggyBank,
    Plus,
    Settings,
    Target,
    Trash2,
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
import { useFinancas } from '../context/FinancasContext';

export default function AlvoScreen() {
  const router = useRouter();
  const {
    transacoes,
    categorias,
    categoriasDetalhes,
    alvosGastos,
    adicionarAlvoGasto,
    removerAlvoGasto,
  } = useFinancas();

  // Controle do formulário de criação de alvo
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('');
  const [novaCategoriaInput, setNovaCategoriaInput] = useState('');
  const [criandoNovaCategoria, setCriandoNovaCategoria] = useState(true);
  const [limiteInput, setLimiteInput] = useState('');

  // Controla qual alvo está expandido para exibir os gastos da categoria
  const [alvoExpandidoId, setAlvoExpandidoId] = useState<string | null>(null);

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

  function handleChangeLimite(texto: string) {
    setLimiteInput(texto.replace(/[^0-9.,]/g, ''));
  }

  async function handleSalvarAlvo() {
    const categoriaFinal = criandoNovaCategoria
      ? novaCategoriaInput.trim()
      : categoriaSelecionada.trim();

    if (!categoriaFinal) {
      Alert.alert(
        'Categoria obrigatória',
        'Escolha uma categoria existente ou digite o nome da categoria de gastos (ex: Alimentação).'
      );
      return;
    }

    const limiteNum = parseValorDecimal(limiteInput);
    if (isNaN(limiteNum) || limiteNum <= 0) {
      Alert.alert(
        'Limite inválido',
        'Digite um valor limite maior que zero (ex: 400,00).'
      );
      return;
    }

    if (!(await adicionarAlvoGasto(categoriaFinal, limiteNum))) return;

    setNovaCategoriaInput('');
    setCategoriaSelecionada('');
    setLimiteInput('');
    setMostrarFormulario(false);
  }

  // Pontuação baseada em quantos alvos criados estão dentro do limite esperado
  const pontuacao = alvosGastos.reduce((pontos, alvo) => {
    const gastoCategoria = alvo.gasto;
    return gastoCategoria <= alvo.limite ? pontos + 1 : pontos;
  }, 0);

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
        {/* 2. TÍTULO E SUBTÍTULO (BASEADO NO FIGMA) */}
        <Text style={styles.pageTitle}>Meus alvos</Text>
        <Text style={styles.pageSubtitle}>
          Saiba quanto falta para chegar no seu objetivo.
        </Text>

        {/* 3. PONTUAÇÃO */}
        <Text style={styles.scoreText}>Pontuação: {pontuacao}</Text>

        {/* 4. LISTA DE ALVOS DE GASTOS CRIADOS */}
        {alvosGastos.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>
              Você ainda não criou nenhum alvo de gastos.{'\n'}
              Toque em "Criar Alvo" abaixo para definir um limite por categoria!
            </Text>
          </View>
        ) : (
          <View style={styles.targetsList}>
            {alvosGastos.map((alvo) => {
              // Filtra todas as saídas vinculadas a essa categoria
              const mes = new Date().toLocaleDateString('sv-SE').slice(0, 7);
              const ids = [alvo.categoria_id, ...categoriasDetalhes.filter(c => c.pai === alvo.categoria_id).map(c => c.id)];
              const gastosDaCategoria = transacoes.filter(t => t.tipo === 'saida' && ids.includes(t.categoria_id) && t.dataISO.startsWith(mes));
              // Valor oficial calculado pelo servidor, em Decimal.
              const somaGastos = alvo.gasto;

              const estaAbaixoDoLimite = somaGastos <= alvo.limite;
              const expandido = alvoExpandidoId === alvo.id;

              return (
                <View key={alvo.id} style={styles.targetContainer}>
                  {/* Barra verde principal do alvo */}
                  <TouchableOpacity
                    style={styles.targetPill}
                    onPress={() =>
                      setAlvoExpandidoId(expandido ? null : alvo.id)
                    }
                  >
                    <View style={styles.targetPillLeft}>
                      <Text style={styles.targetPillTitle}>
                        Limite: {alvo.categoria}
                      </Text>
                      <Text style={styles.targetPillSub}>
                        Meta máxima: {formatarMoeda(alvo.limite)}
                      </Text>
                    </View>

                    <View style={styles.targetPillRight}>
                      {expandido ? (
                        <ChevronUp size={24} color="#FFFFFF" />
                      ) : (
                        <ChevronDown size={24} color="#FFFFFF" />
                      )}
                    </View>
                  </TouchableOpacity>

                  {/* Área detalhada com a soma dos gastos, status verde/vermelho e lista */}
                  <View style={styles.targetDetailsBox}>
                    <View style={styles.sumRow}>
                      <Text style={styles.sumLabel}>Total gasto:</Text>
                      <Text
                        style={[
                          styles.sumValue,
                          estaAbaixoDoLimite
                            ? styles.sumValueGreen
                            : styles.sumValueRed,
                        ]}
                      >
                        {formatarMoeda(somaGastos)}
                      </Text>
                    </View>

                    {/* Mensagem obrigatória conforme limite */}
                    <View
                      style={[
                        styles.statusBanner,
                        estaAbaixoDoLimite
                          ? styles.statusBannerGreen
                          : styles.statusBannerRed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusMessage,
                          estaAbaixoDoLimite
                            ? styles.statusMessageGreen
                            : styles.statusMessageRed,
                        ]}
                      >
                        {estaAbaixoDoLimite
                          ? 'Parabéns! Você está abaixo do seu limite esperado!'
                          : 'O seu limite está acima do esperado!'}
                      </Text>
                    </View>

                    {/* Lista de gastos da categoria quando expandido */}
                    {expandido && (
                      <View style={styles.expensesSection}>
                        <Text style={styles.expensesHeader}>
                          Gastos registrados em {alvo.categoria}:
                        </Text>

                        {gastosDaCategoria.length === 0 ? (
                          <Text style={styles.noExpensesText}>
                            Nenhum gasto registrado nesta categoria ainda.
                          </Text>
                        ) : (
                          gastosDaCategoria.map((gasto) => (
                            <View key={gasto.id} style={styles.expenseItem}>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.expenseDesc}>
                                  {gasto.descricao}
                                </Text>
                                <Text style={styles.expenseDate}>
                                  {gasto.data}
                                </Text>
                              </View>
                              <Text style={styles.expenseAmount}>
                                - {formatarMoeda(gasto.valor)}
                              </Text>
                            </View>
                          ))
                        )}

                        <TouchableOpacity
                          style={styles.deleteTargetBtn}
                          onPress={() => removerAlvoGasto(alvo.id)}
                        >
                          <Trash2 size={15} color="#A94442" />
                          <Text style={styles.deleteTargetText}>
                            Excluir alvo
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* 5. FORMULÁRIO PARA CRIAR NOVO ALVO */}
        {mostrarFormulario && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Novo alvo de gastos</Text>

            {categorias.length > 0 && (
              <>
                <Text style={styles.fieldLabel}>
                  Escolha uma categoria existente ou crie uma nova:
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.chipsRow}
                >
                  {categorias.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.chip,
                        !criandoNovaCategoria &&
                          categoriaSelecionada === cat &&
                          styles.chipSelected,
                      ]}
                      onPress={() => {
                        setCriandoNovaCategoria(false);
                        setCategoriaSelecionada(cat);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          !criandoNovaCategoria &&
                            categoriaSelecionada === cat &&
                            styles.chipTextSelected,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}

                  <TouchableOpacity
                    style={[
                      styles.chip,
                      criandoNovaCategoria && styles.chipSelected,
                    ]}
                    onPress={() => {
                      setCriandoNovaCategoria(true);
                      setCategoriaSelecionada('');
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        criandoNovaCategoria && styles.chipTextSelected,
                      ]}
                    >
                      + Nova categoria
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </>
            )}

            {criandoNovaCategoria && (
              <TextInput
                style={styles.input}
                placeholder="Nome da categoria (ex: Alimentação, Lazer)"
                placeholderTextColor="#64748B"
                value={novaCategoriaInput}
                onChangeText={setNovaCategoriaInput}
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Limite máximo de gastos (ex: 500,00)"
              placeholderTextColor="#64748B"
              keyboardType="decimal-pad"
              value={limiteInput}
              onChangeText={handleChangeLimite}
            />

            <View style={styles.formButtonsRow}>
              <TouchableOpacity
                style={styles.cancelFormBtn}
                onPress={() => setMostrarFormulario(false)}
              >
                <Text style={styles.cancelFormText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmFormBtn}
                onPress={handleSalvarAlvo}
              >
                <Plus size={18} color="#FFFFFF" />
                <Text style={styles.confirmFormText}>Salvar Alvo</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 6. BOTÕES PRINCIPAIS DO FIGMA */}
        {!mostrarFormulario && (
          <View style={styles.mainButtonsArea}>
            <TouchableOpacity
              style={styles.createTargetBtn}
              onPress={() => setMostrarFormulario(true)}
            >
              <Text style={styles.createTargetBtnText}>Criar Alvo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.createPlanBtn}
              onPress={() =>
                router.push({
                  pathname: '/extrato',
                  params: { filtroInicial: 'saida' },
                })
              }
            >
              <Text style={styles.createPlanBtnText}>Registrar saída</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* 7. TAB BAR / MENU INFERIOR (ALVO ATIVO) */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => router.replace('/home')}
        >
          <Home size={24} color="#5F6368" />
          <Text style={styles.tabText}>Início</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem}>
          <View style={styles.activeTabBackground}>
            <Target size={22} color="#1E5C3F" />
            <Text style={[styles.tabText, styles.activeTabText]}>Alvo</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => router.replace('/cofrinho')}
        >
          <PiggyBank size={24} color="#5F6368" />
          <Text style={styles.tabText}>Cofrinho</Text>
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
    marginBottom: 18,
  },
  scoreText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E1E1E',
    marginBottom: 10,
    marginLeft: 4,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 22,
  },
  emptyCardText: {
    color: '#64748B',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
  targetsList: {
    gap: 16,
    marginBottom: 24,
  },
  targetContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    elevation: 2,
  },
  targetPill: {
    backgroundColor: '#2E7D5C',
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  targetPillLeft: {
    flex: 1,
  },
  targetPillTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
  },
  targetPillSub: {
    color: '#D7EAE1',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  targetPillRight: {
    marginLeft: 12,
  },
  targetDetailsBox: {
    padding: 16,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sumLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  sumValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  sumValueGreen: {
    color: '#2E7D5C',
  },
  sumValueRed: {
    color: '#C92A2A',
  },
  statusBanner: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  statusBannerGreen: {
    backgroundColor: '#D7EAE1',
  },
  statusBannerRed: {
    backgroundColor: '#FFE3E3',
  },
  statusMessage: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  statusMessageGreen: {
    color: '#1E5C3F',
  },
  statusMessageRed: {
    color: '#C92A2A',
  },
  expensesSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  expensesHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  noExpensesText: {
    fontSize: 13,
    color: '#64748B',
    fontStyle: 'italic',
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  expenseDesc: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0F172A',
  },
  expenseDate: {
    fontSize: 11,
    color: '#64748B',
  },
  expenseAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A94442',
  },
  deleteTargetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginTop: 12,
    gap: 4,
  },
  deleteTargetText: {
    color: '#A94442',
    fontSize: 13,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.2,
    borderColor: '#2E7D5C',
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#2E7D5C',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  chipSelected: {
    backgroundColor: '#2E7D5C',
  },
  chipText: {
    fontSize: 13,
    color: '#2E7D5C',
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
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
  formButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelFormBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#64748B',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelFormText: {
    color: '#475569',
    fontWeight: 'bold',
    fontSize: 15,
  },
  confirmFormBtn: {
    flex: 1,
    backgroundColor: '#2E7D5C',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmFormText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  mainButtonsArea: {
    alignItems: 'center',
    gap: 14,
    marginTop: 4,
  },
  createTargetBtn: {
    backgroundColor: '#36B37E',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 42,
    elevation: 2,
  },
  createTargetBtnText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: 'bold',
  },
  createPlanBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#2E7D5C',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 34,
  },
  createPlanBtnText: {
    color: '#2E7D5C',
    fontSize: 18,
    fontWeight: 'bold',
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