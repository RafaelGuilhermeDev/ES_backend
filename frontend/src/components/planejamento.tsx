import { useState } from 'react';
import { View } from 'react-native';
import { Acao, Campo, Text, ui } from './controles';
import { useFinancas } from '../context/FinancasContext';
import { confirmar, exibirAviso } from '../utils/avisos';
import { reais, parseValorDecimal } from '../utils/valores';

export function Planejamento() {
  const { estado, alterar } = useFinancas();
  const { mes, planejamento: p, consolidados, limiteDistribuido, resumo } = estado;
  const [editando, setEditando] = useState(false);
  const [renda, setRenda] = useState('');
  const [limite, setLimite] = useState('');
  async function salvar() {
    const valores = [renda, limite].map(parseValorDecimal);
    if (valores.some((v) => !Number.isFinite(v) || v < 0))
      return exibirAviso('Valor inválido', 'Informe dois valores positivos ou iguais a zero.');
    if (
      await alterar('/planejamento/', 'POST', {
        mes,
        renda_estimada: valores[0].toFixed(2),
        limite_geral: valores[1].toFixed(2),
      })
    )
      setEditando(false);
  }
  const excesso = p && Number(resumo.saidas) > Number(p.limite_geral);
  return (
    <View style={ui.painel}>
      <Text style={ui.titulo}>Planejamento mensal</Text>
      {p && (
        <>
          <Text>Renda estimada de {reais(p.renda_estimada)}</Text>
          <Text style={{ color: excesso ? '#ac2639' : '#12603c' }}>
            Gastos de {reais(resumo.saidas)} · Limite de {reais(p.limite_geral)} ·{' '}
            {excesso ? 'Acima do limite' : 'Dentro do limite'}
          </Text>
          <Text>Distribuído em metas · {reais(limiteDistribuido)}</Text>
          {Number(limiteDistribuido) > Number(p.limite_geral) && (
            <Text style={{ color: '#ac2639' }}>A soma das metas supera o limite geral.</Text>
          )}
          {consolidados.map((c) => (
            <Text key={c.categoria_id}>
              {c.categoria} · {reais(c.gasto)} de {reais(c.limite)}
            </Text>
          ))}
        </>
      )}
      {editando ? (
        <>
          <Text>Renda estimada e limite geral de gastos</Text>
          <Campo
            placeholder="Renda estimada"
            value={renda}
            onChangeText={setRenda}
            keyboardType="decimal-pad"
          />
          <Campo
            placeholder="Limite geral de gastos"
            value={limite}
            onChangeText={setLimite}
            keyboardType="decimal-pad"
          />
          <Acao titulo="Salvar planejamento" ativo onPress={salvar} />
          <Acao titulo="Cancelar" onPress={() => setEditando(false)} />
          {p && (
            <Acao
              perigo
              titulo="Excluir planejamento"
              onPress={() =>
                confirmar(
                  'Excluir o plano e todas as metas deste mês? As movimentações serão mantidas.',
                  async () => {
                    if (await alterar('/planejamento/?mes=' + mes, 'DELETE', { confirmar: true }))
                      setEditando(false);
                  },
                )
              }
            />
          )}
        </>
      ) : (
        <Acao
          titulo={p ? 'Editar planejamento' : 'Definir planejamento'}
          onPress={() => {
            setRenda(p?.renda_estimada || '');
            setLimite(p?.limite_geral || '');
            setEditando(true);
          }}
        />
      )}
    </View>
  );
}
