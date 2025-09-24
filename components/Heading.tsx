import { Text } from "react-native";

const Heading = (props: { children: React.ReactNode }) => (
  <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 8 }}>{props.children}</Text>
);

export default Heading;
