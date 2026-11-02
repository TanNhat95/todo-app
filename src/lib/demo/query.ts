import type { DemoDoc } from "./store";

type ParsedQuery =
  | { type: "equal" | "notEqual" | "contains" | "search"; attribute: string; values: string[] }
  | {
      type: "greaterThan" | "greaterThanEqual" | "lessThan" | "lessThanEqual";
      attribute: string;
      values: string[];
    }
  | { type: "orderDesc" | "orderAsc"; attribute: string }
  | { type: "limit"; value: number }
  | { type: "unknown"; raw: string };

function parseValues(raw: string): string[] {
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed.replace(/'/g, '"'));
      return Array.isArray(parsed) ? parsed.map(String) : [String(parsed)];
    } catch {
      return [trimmed.slice(1, -1)];
    }
  }
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return [trimmed.slice(1, -1)];
  }
  return [trimmed];
}

function parseLegacyQuery(raw: string): ParsedQuery {
  const equal = raw.match(/^equal\("([^"]+)",\s*(.+)\)$/);
  if (equal) {
    return { type: "equal", attribute: equal[1], values: parseValues(equal[2]) };
  }

  const notEqual = raw.match(/^notEqual\("([^"]+)",\s*(.+)\)$/);
  if (notEqual) {
    return { type: "notEqual", attribute: notEqual[1], values: parseValues(notEqual[2]) };
  }

  const contains = raw.match(/^contains\("([^"]+)",\s*(.+)\)$/);
  if (contains) {
    return {
      type: "contains",
      attribute: contains[1],
      values: parseValues(contains[2]),
    };
  }

  const search = raw.match(/^search\("([^"]+)",\s*(.+)\)$/);
  if (search) {
    return { type: "search", attribute: search[1], values: parseValues(search[2]) };
  }

  const gte = raw.match(/^greaterThanEqual\("([^"]+)",\s*(.+)\)$/);
  if (gte) {
    return { type: "greaterThanEqual", attribute: gte[1], values: parseValues(gte[2]) };
  }

  const lte = raw.match(/^lessThanEqual\("([^"]+)",\s*(.+)\)$/);
  if (lte) {
    return { type: "lessThanEqual", attribute: lte[1], values: parseValues(lte[2]) };
  }

  const gt = raw.match(/^greaterThan\("([^"]+)",\s*(.+)\)$/);
  if (gt) {
    return { type: "greaterThan", attribute: gt[1], values: parseValues(gt[2]) };
  }

  const lt = raw.match(/^lessThan\("([^"]+)",\s*(.+)\)$/);
  if (lt) {
    return { type: "lessThan", attribute: lt[1], values: parseValues(lt[2]) };
  }

  const orderDesc = raw.match(/^orderDesc\("([^"]+)"\)$/);
  if (orderDesc) {
    return { type: "orderDesc", attribute: orderDesc[1] };
  }

  const orderAsc = raw.match(/^orderAsc\("([^"]+)"\)$/);
  if (orderAsc) {
    return { type: "orderAsc", attribute: orderAsc[1] };
  }

  const limit = raw.match(/^limit\((\d+)\)$/);
  if (limit) {
    return { type: "limit", value: Number(limit[1]) };
  }

  return { type: "unknown", raw };
}

function parseQuery(raw: string): ParsedQuery {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      const json = JSON.parse(trimmed) as {
        method?: string;
        attribute?: string;
        values?: unknown[];
      };
      const method = json.method;
      const attribute = json.attribute ?? "";
      const values = (json.values ?? []).map(String);

      switch (method) {
        case "equal":
        case "notEqual":
        case "contains":
        case "search":
        case "greaterThan":
        case "greaterThanEqual":
        case "lessThan":
        case "lessThanEqual":
          return { type: method, attribute, values };
        case "orderDesc":
        case "orderAsc":
          return { type: method, attribute };
        case "limit":
          return { type: "limit", value: Number(values[0] ?? 0) };
        default:
          return { type: "unknown", raw };
      }
    } catch {
      return { type: "unknown", raw };
    }
  }

  return parseLegacyQuery(raw);
}

function getValue(doc: DemoDoc, attribute: string): unknown {
  return doc[attribute];
}

function compareStrings(a: string, b: string) {
  return a.localeCompare(b);
}

export function applyQueries(docs: DemoDoc[], queries: string[] = []) {
  let result = [...docs];
  let limit: number | undefined;

  for (const raw of queries) {
    const parsed = parseQuery(raw);

    switch (parsed.type) {
      case "equal": {
        result = result.filter((doc) =>
          parsed.values.includes(String(getValue(doc, parsed.attribute) ?? ""))
        );
        break;
      }
      case "notEqual": {
        result = result.filter(
          (doc) => !parsed.values.includes(String(getValue(doc, parsed.attribute) ?? ""))
        );
        break;
      }
      case "contains": {
        if (parsed.attribute === "$id") {
          result = result.filter((doc) => parsed.values.includes(doc.$id));
        } else {
          result = result.filter((doc) => {
            const value = String(getValue(doc, parsed.attribute) ?? "");
            return parsed.values.some((needle) => value.includes(needle));
          });
        }
        break;
      }
      case "search": {
        const needle = parsed.values[0]?.toLowerCase() ?? "";
        result = result.filter((doc) =>
          String(getValue(doc, parsed.attribute) ?? "")
            .toLowerCase()
            .includes(needle)
        );
        break;
      }
      case "greaterThan": {
        const bound = parsed.values[0] ?? "";
        result = result.filter(
          (doc) => compareStrings(String(getValue(doc, parsed.attribute) ?? ""), bound) > 0
        );
        break;
      }
      case "greaterThanEqual": {
        const bound = parsed.values[0] ?? "";
        result = result.filter(
          (doc) => compareStrings(String(getValue(doc, parsed.attribute) ?? ""), bound) >= 0
        );
        break;
      }
      case "lessThan": {
        const bound = parsed.values[0] ?? "";
        result = result.filter(
          (doc) => compareStrings(String(getValue(doc, parsed.attribute) ?? ""), bound) < 0
        );
        break;
      }
      case "lessThanEqual": {
        const bound = parsed.values[0] ?? "";
        result = result.filter(
          (doc) => compareStrings(String(getValue(doc, parsed.attribute) ?? ""), bound) <= 0
        );
        break;
      }
      case "orderDesc": {
        result.sort((a, b) =>
          compareStrings(
            String(getValue(b, parsed.attribute) ?? ""),
            String(getValue(a, parsed.attribute) ?? "")
          )
        );
        break;
      }
      case "orderAsc": {
        result.sort((a, b) =>
          compareStrings(
            String(getValue(a, parsed.attribute) ?? ""),
            String(getValue(b, parsed.attribute) ?? "")
          )
        );
        break;
      }
      case "limit": {
        limit = parsed.value;
        break;
      }
      default:
        break;
    }
  }

  if (typeof limit === "number") {
    result = result.slice(0, limit);
  }

  return {
    total: result.length,
    documents: result,
  };
}
