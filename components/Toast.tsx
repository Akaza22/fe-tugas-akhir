// components/Toast.ts
import Toast from 'react-native-root-toast';

export function showToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
  Toast.show(message, {
    duration: Toast.durations.SHORT,
    position: Toast.positions.BOTTOM,
    backgroundColor:
      type === 'success' ? '#4CAF50' :
      type === 'error' ? '#F44336' : '#333',
    textColor: 'white',
    shadow: true,
    animation: true,
    hideOnPress: true,
    delay: 0,
  });
}
