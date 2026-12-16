import { dataBR, dataISO, hoje, parseValorDecimal, reais } from '../utils/valores';
import type { TransacaoFinanceira } from '../domain/financeiro';
import { Text, Periodo, Acao, ui } from '../components/controles';
import { confirmar, exibirAviso } from '../utils/avisos';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bell,
  ChevronDown,
  ChevronUp,
  Home,
  PiggyBank,
  Plus,
  Settings,
  Tag,
  Target,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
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
import { useFinancas } from '../context/FinancasContext';

export default function ExtratoScreen() {
  const { estado } = useFinancas();
  const { filtroInicial } = useLocalSearchParams<{ filtroInicial?: string }>();
  return <ExtratoDoMes key={estado.mes + filtroInicial} filtroInicial={filtroInicial} />;
}

function ExtratoDoMes({ filtroInicial }: { filtroInicial?: string }) {
  const router = useRouter();
  const {
    transacoes,
    estado,
    resumo,
    nome,
    categoriasDetalhes: categorias,
    alterar,
    rotulo,
  } = useFinancas();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [editar, setEditar] = useState('');
  const [forma, setForma] = useState('DINHEIRO');
  const [banco, setBanco] = useState('');
  const [data, setData] = useState<string | null>(null);
  const formas: Record<string, string> = {
    DINHEIRO: 'Dinheiro',
    CREDITO_EM_CONTA: 'Crédito em conta',
    PIX: 'Pix',
    TRANSFERENCIA: 'Transferência',
    DEBITO_EM_CONTA: 'Débito em conta',
    CARTAO_CREDITO: 'Cartão de crédito',
  };
  const diaPadrao = hoje().startsWith(estado.mes.slice(0, 7)) ? hoje() : estado.mes;

  const [filtroAtivo, setFiltroAtivo] = useState<string>(filtroInicial || 'total');
  const [menuAberto, setMenuAberto] = useState(false);

  const [descricao, setDescricao] = useState('');
  const [valorInput, setValorInput] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string>('');
  const [novaCategoriaInput, setNovaCategoriaInput] = useState('');
  const [criandoNovaCategoria, setCriandoNovaCategoria] = useState(false);

  function formatarMoeda(valor: number) {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  function limpar() {
    setEditar('');
    setDescricao('');
    setValorInput('');
    setNovaCategoriaInput('');
    setCriandoNovaCategoria(false);
    setCategoriaSelecionada('');
    setForma('DINHEIRO');
    setBanco('');
    setData(null);
  }
  useEffect(() => {
    if (editar) scroll.current?.scrollTo({ y: 0 });
  }, [editar]);
  function editarItem(item: TransacaoFinanceira) {
    limpar();
    setFiltroAtivo(item.tipo);
    setEditar(item.id);
    setDescricao(item.descricao);
    setValorInput(item.valor.toFixed(2).replace('.', ','));
    setCategoriaSelecionada(item.categoria_id);
    setBanco(item.banco);
    setForma(item.forma);
    setData(dataBR(item.dataISO));
  }

  function getTituloFiltro(filtro: string) {
    if (filtro === 'total') return 'Total';
    if (filtro === 'entrada') return 'Entrada';
    if (filtro === 'saida') return 'Saída';
    const cat = categorias.find((c) => c.id === filtro);
    return cat ? rotulo(cat) : 'Categoria';
  }

  async function handleSalvarMovimentacao() {
    if (filtroAtivo !== 'entrada' && filtroAtivo !== 'saida') return;

    const valorNum = parseValorDecimal(valorInput);
    if (isNaN(valorNum) || valorNum <= 0) {
      exibirAviso('Valor inválido', 'Digite um valor maior que zero (ex: 45,90).');
      return;
    }

    const categoria = criandoNovaCategoria
      ? { categoria: novaCategoriaInput.trim() }
      : { categoria_id: categoriaSelecionada };
    if (
      !descricao.trim() ||
      !(criandoNovaCategoria ? novaCategoriaInput.trim() : categoriaSelecionada)
    ) {
      exibirAviso('Dados obrigatórios', 'Informe a descrição e escolha ou crie uma categoria.');
      return;
    }
    const dia = dataISO(data ?? dataBR(diaPadrao));
    const dados = {
      ...categoria,
      tipo: filtroAtivo,
      descricao,
      valor: valorNum.toFixed(2),
      forma,
      banco,
      data: dia,
    };
    if (
      await alterar(
        editar ? '/movimentos/' + editar + '/' : '/movimentos/',
        editar ? 'PUT' : 'POST',
        dados,
        dia.slice(0, 7),
      )
    )
      limpar();
  }

  const transacoesFiltradas = transacoes.filter((item) => {
    if (filtroAtivo === 'total') return true;
    if (filtroAtivo === 'entrada') return item.tipo === 'entrada';
    if (filtroAtivo === 'saida') return item.tipo === 'saida';
    return item.categoria_id === filtroAtivo;
  });

  const datasUnicas = Array.from(new Set(transacoesFiltradas.map((t) => t.data)));

  const podeAdicionar = filtroAtivo === 'entrada' || filtroAtivo === 'saida';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* 1. HEADER PADRÃO */}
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
        ref={scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* 2. TÍTULO E SUBTÍTULO */}
        <Text style={styles.pageTitle}>Extrato</Text>
        <Text style={styles.pageSubtitle}>Aqui você organiza sua renda.</Text>

        <Periodo />
        <View style={ui.painel}>
          <Text style={ui.titulo}>Saldo do mês · {reais(resumo.saldo)}</Text>
          <Text style={{ color: resumo.saldo < 0 ? '#ae2336' : '#155c3d' }}>
            {resumo.saldo < 0 ? 'Negativo' : resumo.saldo > 0 ? 'Positivo' : 'Zerado'} · Acumulado
            até o mês {reais(resumo.saldoAcumulado)}
          </Text>
          <Text>
            Entradas {reais(resumo.entradas)} · Saídas {reais(resumo.saidas)}
          </Text>
        </View>
        {/* 3. SELETOR SUSPENSO COM SETA NA PARTE SUPERIOR ESQUERDA */}
        <View style={styles.dropdownWrapper}>
          <TouchableOpacity style={styles.dropdownPill} onPress={() => setMenuAberto(!menuAberto)}>
            <Text style={styles.dropdownPillText}>{getTituloFiltro(filtroAtivo)}</Text>
            {menuAberto ? (
              <ChevronUp size={24} color="#2E7D5C" />
            ) : (
              <ChevronDown size={24} color="#2E7D5C" />
            )}
          </TouchableOpacity>

          {menuAberto && (
            <View style={styles.dropdownMenu}>
              {[
                { key: 'entrada', label: 'Entrada' },
                { key: 'saida', label: 'Saída' },
                { key: 'total', label: 'Total' },
              ].map((opcao) => (
                <TouchableOpacity
                  key={opcao.key}
                  style={[
                    styles.dropdownItem,
                    filtroAtivo === opcao.key && styles.dropdownItemActive,
                  ]}
                  onPress={() => {
                    limpar();
                    setFiltroAtivo(opcao.key);
                    setMenuAberto(false);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      filtroAtivo === opcao.key && styles.dropdownItemTextActive,
                    ]}
                  >
                    {opcao.label}
                  </Text>
                </TouchableOpacity>
              ))}

              {categorias.length > 0 && (
                <>
                  <View style={styles.dropdownDivider} />
                  <Text style={styles.dropdownCategoryHeader}>Categorias</Text>
                  {categorias.map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.dropdownItem,
                        filtroAtivo === cat.id && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        limpar();
                        setFiltroAtivo(cat.id);
                        setMenuAberto(false);
                      }}
                    >
                      <Tag size={15} color="#2E7D5C" style={{ marginRight: 8 }} />
                      <Text
                        style={[
                          styles.dropdownItemText,
                          filtroAtivo === cat.id && styles.dropdownItemTextActive,
                        ]}
                      >
                        {rotulo(cat)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </>
              )}
            </View>
          )}
        </View>

        {/* 4. FORMULÁRIO DE ADIÇÃO (APARECE APENAS EM 'ENTRADA' OU 'SAÍDA') */}
        {podeAdicionar && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {editar
                ? 'Editar lançamento'
                : filtroAtivo === 'entrada'
                  ? 'Nova Entrada'
                  : 'Nova Saída'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder={
                filtroAtivo === 'entrada'
                  ? 'Descrição (ex: Salário, Freelance)'
                  : 'Descrição (ex: Conta de luz, Mercado)'
              }
              placeholderTextColor="#64748B"
              value={descricao}
              onChangeText={setDescricao}
            />

            <TextInput
              style={styles.input}
              placeholder="Valor (ex: 100,00)"
              placeholderTextColor="#64748B"
              keyboardType="decimal-pad"
              value={valorInput}
              onChangeText={setValorInput}
            />

            <Text style={styles.catLabel}>Categoria</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.catChipsRow}
            >
              {categorias
                .filter((c) => c.tipo === filtroAtivo)
                .map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.catChip,
                      !criandoNovaCategoria &&
                        categoriaSelecionada === cat.id &&
                        styles.catChipSelected,
                    ]}
                    onPress={() => {
                      setCriandoNovaCategoria(false);
                      setCategoriaSelecionada(cat.id);
                    }}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        !criandoNovaCategoria &&
                          categoriaSelecionada === cat.id &&
                          styles.catChipTextSelected,
                      ]}
                    >
                      {rotulo(cat)}
                    </Text>
                  </TouchableOpacity>
                ))}

              <TouchableOpacity
                style={[styles.catChip, criandoNovaCategoria && styles.catChipSelected]}
                onPress={() => {
                  setCriandoNovaCategoria(true);
                  setCategoriaSelecionada('');
                }}
              >
                <Text
                  style={[styles.catChipText, criandoNovaCategoria && styles.catChipTextSelected]}
                >
                  + Nova categoria
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {criandoNovaCategoria && (
              <TextInput
                style={styles.input}
                placeholder="Nome da nova categoria (ex: Água, Alimentação)"
                placeholderTextColor="#64748B"
                value={novaCategoriaInput}
                onChangeText={setNovaCategoriaInput}
              />
            )}

            <View style={{ gap: 10, marginBottom: 14 }}>
              <Acao
                titulo="Gerenciar categorias"
                onPress={() =>
                  router.push({ pathname: '/categorias', params: { tipo: filtroAtivo } })
                }
              />
              <Text>Forma</Text>
              <View style={ui.linha}>
                {Object.entries(formas)
                  .filter(([id]) =>
                    filtroAtivo === 'entrada'
                      ? ['DINHEIRO', 'CREDITO_EM_CONTA'].includes(id)
                      : id !== 'CREDITO_EM_CONTA',
                  )
                  .map(([id, label]) => (
                    <Acao
                      key={id}
                      titulo={label}
                      ativo={forma === id}
                      onPress={() => setForma(id)}
                    />
                  ))}
              </View>
              <TextInput
                style={styles.input}
                placeholder="Banco (opcional)"
                value={banco}
                onChangeText={setBanco}
              />
              <Text>Data (DD/MM/AAAA)</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/AAAA"
                value={data ?? dataBR(diaPadrao)}
                onChangeText={setData}
              />
              {editar !== '' && <Acao titulo="Cancelar edição" onPress={limpar} />}
            </View>
            <TouchableOpacity
              style={[styles.saveBtn, filtroAtivo === 'saida' && styles.saveBtnSaida]}
              onPress={handleSalvarMovimentacao}
            >
              <Plus size={18} color="#FFF" />
              <Text style={styles.saveBtnText}>
                {editar
                  ? 'Salvar alterações'
                  : filtroAtivo === 'entrada'
                    ? 'Adicionar Entrada'
                    : 'Adicionar Saída'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {transacoesFiltradas.length > 0 && (
          <View style={ui.painel}>
            <Text style={ui.titulo}>Por categoria</Text>
            {estado.subtotais
              .filter(
                (t) =>
                  filtroAtivo === 'total' ||
                  filtroAtivo === t.tipo ||
                  filtroAtivo === t.categoria_id,
              )
              .map((t) => (
                <Text key={t.categoria_id}>
                  {getTituloFiltro(t.categoria_id)} · {t.tipo === 'entrada' ? '+' : '−'}{' '}
                  {reais(t.total)}
                </Text>
              ))}
          </View>
        )}
        {/* 5. LISTA DE TRANSAÇÕES */}
        {transacoesFiltradas.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {filtroAtivo === 'total'
                ? 'Nenhuma movimentação registrada ainda. Selecione Entrada ou Saída na seta acima para adicionar.'
                : `Nenhum registro encontrado em "${getTituloFiltro(filtroAtivo)}".`}
            </Text>
          </View>
        ) : (
          datasUnicas.map((dataGrupo) => (
            <View key={dataGrupo} style={styles.dateGroup}>
              <Text style={styles.dateHeader}>{dataGrupo}</Text>

              {transacoesFiltradas
                .filter((t) => t.data === dataGrupo)
                .map((item) => (
                  <View key={item.id} style={styles.transactionBlock}>
                    <View style={styles.transactionRow}>
                      <View style={styles.transactionInfo}>
                        <Text style={styles.transactionDesc}>{item.descricao}</Text>
                        {item.categoria && (
                          <View style={styles.categoryBadge}>
                            <Text style={styles.categoryBadgeText}>
                              {getTituloFiltro(item.categoria_id)}
                            </Text>
                          </View>
                        )}
                      </View>

                      <Text
                        style={[
                          styles.transactionAmount,
                          item.tipo === 'entrada' ? styles.positiveAmount : styles.negativeAmount,
                        ]}
                      >
                        {item.tipo === 'entrada'
                          ? `+ ${formatarMoeda(item.valor)}`
                          : `- ${formatarMoeda(item.valor)}`}
                      </Text>
                    </View>
                    {item.cofrinho ? (
                      <Text>Movimentação vinculada ao cofrinho</Text>
                    ) : (
                      <>
                        <Text>
                          {formas[item.forma]}
                          {item.banco ? ' · ' + item.banco : ''}
                        </Text>
                        <View style={[ui.linha, { marginTop: 8 }]}>
                          <Acao titulo="Editar lançamento" onPress={() => editarItem(item)} />
                          <Acao
                            titulo="Excluir"
                            perigo
                            onPress={() =>
                              confirmar('Excluir ' + item.descricao + '?', async () => {
                                if (
                                  (await alterar('/movimentos/' + item.id + '/', 'DELETE', {
                                    confirmar: true,
                                  })) &&
                                  editar === item.id
                                )
                                  limpar();
                              })
                            }
                          />
                        </View>
                      </>
                    )}
                    <View style={styles.divider} />
                  </View>
                ))}
            </View>
          ))
        )}
      </ScrollView>

      {/* 6. TAB BAR INFERIOR */}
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
    marginBottom: 18,
  },
  dropdownWrapper: {
    alignSelf: 'flex-start',
    marginBottom: 22,
    zIndex: 10,
  },
  dropdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minWidth: 165,
    height: 48,
    borderWidth: 1.2,
    borderColor: '#1E1E1E',
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    gap: 12,
  },
  dropdownPillText: {
    fontSize: 19,
    fontWeight: '600',
    color: '#000000',
  },
  dropdownMenu: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: '#1E1E1E',
    minWidth: 220,
    paddingVertical: 6,
    elevation: 4,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  dropdownItemActive: {
    backgroundColor: '#D7EAE1',
  },
  dropdownItemText: {
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '500',
  },
  dropdownItemTextActive: {
    color: '#1E5C3F',
    fontWeight: 'bold',
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  dropdownCategoryHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    paddingHorizontal: 16,
    paddingVertical: 4,
    textTransform: 'uppercase',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 24,
  },
  formTitle: {
    fontSize: 17,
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
  catLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  catChipsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  catChip: {
    borderWidth: 1,
    borderColor: '#2E7D5C',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  catChipSelected: {
    backgroundColor: '#2E7D5C',
  },
  catChipText: {
    fontSize: 13,
    color: '#2E7D5C',
    fontWeight: '600',
  },
  catChipTextSelected: {
    color: '#FFFFFF',
  },
  saveBtn: {
    backgroundColor: '#2E7D5C',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  saveBtnSaida: {
    backgroundColor: '#A94442',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  emptyBox: {
    paddingVertical: 24,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 15,
    lineHeight: 22,
  },
  dateGroup: {
    marginBottom: 20,
  },
  dateHeader: {
    fontSize: 17,
    fontWeight: '600',
    color: '#4B5563',
    marginBottom: 10,
  },
  transactionBlock: {
    marginBottom: 14,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  transactionInfo: {
    flex: 1,
    paddingRight: 12,
  },
  transactionDesc: {
    fontSize: 17,
    color: '#000000',
    marginBottom: 4,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#D7EAE1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E5C3F',
  },
  transactionAmount: {
    fontSize: 17,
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
