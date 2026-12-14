import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
    Animated,
    Easing,
    StatusBar,
    StyleSheet,
    View,
} from 'react-native';

export default function CarregamentoScreen() {
  const router = useRouter();
  const { destino } = useLocalSearchParams<{ destino: string }>();
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    const timer = setTimeout(() => {
      if (destino === 'home') {
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [destino]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FA" />

      <View style={styles.topLeftShape} />

      {/* Ícone da logo ampliado girando no centro */}
      <Animated.Image
        source={require('../../assets/images/icone-logo.png')}
        style={[styles.spinningLogo, { transform: [{ rotate: spin }] }]}
        resizeMode="contain"
      />

      <View style={styles.bottomRightShape} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  spinningLogo: {
    width: 170,
    height: 170,
  },
  topLeftShape: {
    position: 'absolute',
    top: -60,
    left: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#2E7D5C',
  },
  bottomRightShape: {
    position: 'absolute',
    bottom: -60,
    right: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#2E7D5C',
  },
});