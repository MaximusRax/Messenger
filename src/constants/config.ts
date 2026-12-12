import { Platform } from "expo";

const HOST = Platform.select({
  ios: "192.168.29.115",
  android: "10.56.140.66",
  default: "localhost",
});

export const API_BASE_URL = `http://${HOST}:3000`;
export const WS_URL = `ws://${HOST}:3000`;
