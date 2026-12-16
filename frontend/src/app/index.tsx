import { useRootNavigationState, useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Dimensions, Image, Pressable, StatusBar, StyleSheet, View } from 'react-native';

const { width } = Dimensions.get('window');

export default function EntradaScreen() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

  const irParaCarregamento = useCallback(() => {
    router.replace({
      pathname: '/carregamento',
      params: { destino: 'login' },
    });
  }, [router]);

  useEffect(() => {
    if (!rootNavigationState?.key) return;

    const timer = setTimeout(() => {
      irParaCarregamento();
    }, 2500);

    return () => clearTimeout(timer);
  }, [rootNavigationState?.key, irParaCarregamento]);

  return (
    <Pressable style={styles.container} onPress={irParaCarregamento}>
      <StatusBar barStyle="dark-content" />

      {/* Logo ContAki proporcional ao layout (82% da largura da tela) */}
      <View style={styles.logoWrapper}>
        <Image
          source={require('../../assets/images/logo-contaki.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />
      </View>

      {/* Mascote na parte inferior acima das ondas verdes */}
      <View style={styles.bottomWrapper}>
        <Image
          source={require('../../assets/images/mascote-entrada.png')}
          style={styles.mascoteImage}
          resizeMode="contain"
        />
        <View style={styles.waveContainer}>
          <View style={styles.waveCircleLeft} />
          <View style={styles.waveCircleCenter} />
          <View style={styles.waveCircleRight} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    paddingTop: 50,
  },
  logoImage: {
    width: width * 0.82,
    height: 160,
  },
  bottomWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  mascoteImage: {
    width: 215,
    height: 215,
    marginBottom: -30,
    zIndex: 2,
  },
  waveContainer: {
    width: '100%',
    height: 90,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  waveCircleLeft: {
    width: 175,
    height: 145,
    borderRadius: 88,
    backgroundColor: '#2E7D5C',
    marginRight: -35,
    marginBottom: -55,
  },
  waveCircleCenter: {
    width: 185,
    height: 155,
    borderRadius: 93,
    backgroundColor: '#2E7D5C',
    marginBottom: -55,
    zIndex: 1,
  },
  waveCircleRight: {
    width: 175,
    height: 145,
    borderRadius: 88,
    backgroundColor: '#2E7D5C',
    marginLeft: -35,
    marginBottom: -55,
  },
});
