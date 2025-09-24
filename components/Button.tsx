import { Pressable, Text } from "react-native";

const Button = (props: { title: string; onPress: () => void; variant?: 'primary' | 'ghost' | 'danger' }) => (
  <Pressable
    onPress={props.onPress}
    style={{
      backgroundColor:
        props.variant === 'ghost' ? 'transparent' : props.variant === 'danger' ? '#dc2626' : '#2563eb',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 12,
      alignItems: 'center',
      borderWidth: props.variant === 'ghost' ? 1 : 0,
      borderColor: '#ddd',
      marginVertical: 6,
    }}
  >
    <Text style={{ color: props.variant === 'ghost' ? '#111' : '#fff', fontWeight: '700' }}>{props.title}</Text>
  </Pressable>
);

export default Button;
