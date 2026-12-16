/** Campos e ações das rotas ligadas ao Django. Reutilizam a paleta do aplicativo. */
import {
  Text as TextoNativo,
  TextProps,
  TextInput,
  TextInputProps,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFinancas } from '../context/FinancasContext';

export function Text({ style, ...props }: TextProps) {
  const { perfil } = useFinancas();
  const escala =
    perfil?.tamanho_texto === 'GRANDE' ? 1.18 : perfil?.tamanho_texto === 'PEQUENO' ? 0.9 : 1;
  const { fontSize = 14, lineHeight } = StyleSheet.flatten(style) || {};
  return (
    <TextoNativo
      {...props}
      style={[
        style,
        { fontSize: fontSize * escala },
        lineHeight ? { lineHeight: lineHeight * escala } : null,
      ]}
    />
  );
}
export function Campo({ placeholder, ...props }: TextInputProps) {
  return (
    <TextInput
      style={ui.campo}
      accessibilityLabel={placeholder}
      placeholderTextColor="#53685e"
      placeholder={placeholder}
      {...props}
    />
  );
}
export function Acao({
  titulo,
  onPress,
  perigo = false,
  ativo = false,
}: {
  titulo: string;
  onPress: () => void;
  perigo?: boolean;
  ativo?: boolean;
}) {
  const { ocupado } = useFinancas();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={ocupado}
      onPress={onPress}
      style={[ui.acao, ativo && ui.ativo, perigo && ui.perigo]}
    >
      <Text
        style={{
          color: perigo ? '#a92532' : ativo ? 'white' : '#14583e',
          fontWeight: '600',
          textAlign: 'center',
        }}
      >
        {titulo}
      </Text>
    </TouchableOpacity>
  );
}
export function Periodo() {
  const {
    estado: { mes },
    selecionarMes,
  } = useFinancas();
  if (!mes) return null;
  const data = new Date(mes + 'T12:00:00');
  function mudar(delta: number) {
    const d = new Date(data.getFullYear(), data.getMonth() + delta, 1);
    selecionarMes(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
  }
  return (
    <View style={[ui.linha, { justifyContent: 'space-between', marginBottom: 12 }]}>
      <Acao titulo="‹" onPress={() => mudar(-1)} />
      <TouchableOpacity accessibilityLabel="Recarregar mês" onPress={() => selecionarMes(mes)}>
        <Text style={ui.titulo}>
          {data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
        </Text>
      </TouchableOpacity>
      <Acao titulo="›" onPress={() => mudar(1)} />
    </View>
  );
}
export const ui = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: '#f8f9fa' },
  pagina: {
    padding: 20,
    paddingBottom: 70,
    gap: 14,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  titulo: { fontWeight: '700', color: '#143f32', fontSize: 17 },
  linha: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  painel: {
    padding: 15,
    gap: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#c6dbd2',
    backgroundColor: 'white',
    marginBottom: 15,
  },
  campo: {
    borderColor: '#2e7d5c',
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: 'white',
    color: '#172920',
    fontSize: 16,
  },
  acao: {
    borderWidth: 1,
    borderColor: '#2e7d5c',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    justifyContent: 'center',
  },
  ativo: { backgroundColor: '#237656' },
  perigo: { borderColor: '#ba4855' },
});
