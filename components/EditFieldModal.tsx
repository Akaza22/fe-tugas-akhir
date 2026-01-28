// components/EditFieldModal.tsx
import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

type Props = {
  visible: boolean;
  title: string;
  placeholder?: string;
  defaultValue?: string;
  isPassword?: boolean;
  onCancel: () => void;
  onSave: (value: string) => void;
};

export default function EditFieldModal({
  visible,
  title,
  placeholder,
  defaultValue = '',
  isPassword = false,
  onCancel,
  onSave
}: Props) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>{title}</Text>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={placeholder}
            style={styles.input}
            secureTextEntry={isPassword}
          />
          <View style={styles.buttons}>
            <TouchableOpacity onPress={onCancel} style={styles.buttonCancel}>
              <Text style={{ color: '#555' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onSave(value)} style={styles.buttonSave}>
              <Text style={{ color: '#fff' }}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)'
  },
  modal: {
    width: '85%', backgroundColor: '#fff', borderRadius: 10, padding: 20
  },
  title: {
    fontSize: 18, fontWeight: '600', marginBottom: 10
  },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, marginBottom: 16
  },
  buttons: {
    flexDirection: 'row', justifyContent: 'flex-end', gap: 10
  },
  buttonCancel: {
    padding: 10
  },
  buttonSave: {
    backgroundColor: '#2563EB', padding: 10, borderRadius: 6
  }
});
