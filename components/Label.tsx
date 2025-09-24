import { Text } from "react-native";

const Label = (props: { text: string }) => (
  <Text style={{ fontSize: 14, opacity: 0.7, marginBottom: 4 }}>{props.text}</Text>
);

export default Label;
