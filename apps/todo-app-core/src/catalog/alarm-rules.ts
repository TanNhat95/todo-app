/**
 * Mirror of DCIM alarm rule keys (dcim-ico-nk-core catalog).
 * Used for validation / UI labels; ruleKey is always stored on ingested tasks as sent.
 */
export type AlarmCategory =
  | "thermal"
  | "power"
  | "cooling"
  | "door"
  | "smoke"
  | "fire"
  | "leak";

export interface AlarmRuleDef {
  key: string;
  label: string;
  category: AlarmCategory;
}

export const ALARM_RULES: readonly AlarmRuleDef[] = [
  { key: "temp.high", label: "Quá nhiệt độ", category: "thermal" },
  { key: "humi.high", label: "Quá độ ẩm", category: "thermal" },
  { key: "volt.high", label: "Quá điện áp", category: "power" },
  { key: "return.temp.high", label: "Nhiệt gió hồi cao", category: "thermal" },
  { key: "ups.vin.high", label: "Điện áp vào UPS cao", category: "power" },
  { key: "door.open", label: "Cửa tủ mở", category: "door" },
  { key: "ups.overheat", label: "Quá nhiệt UPS", category: "power" },
  { key: "ac.alarm", label: "Máy lạnh cảnh báo", category: "cooling" },
  { key: "smoke", label: "Khói", category: "smoke" },
  { key: "fire", label: "Cháy", category: "fire" },
  { key: "leak", label: "Rò nước", category: "leak" },
] as const;

const BY_KEY = new Map(ALARM_RULES.map((r) => [r.key, r]));

export function getAlarmRule(key: string): AlarmRuleDef | undefined {
  return BY_KEY.get(key);
}

export function isKnownAlarmRuleKey(key: string): boolean {
  return BY_KEY.has(key);
}
