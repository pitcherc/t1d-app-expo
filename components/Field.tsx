import { TextInput } from "react-native";

const Field = (props: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric';
}) => (
  <TextInput
    value={props.value}
    onChangeText={props.onChangeText}
    placeholder={props.placeholder}
    keyboardType={props.keyboardType}
    style={{
      borderWidth: 1,
      borderColor: '#ddd',
      padding: 12,
      borderRadius: 12,
      marginBottom: 10,
      fontSize: 16,
    }}
  />
);

export default Field;
